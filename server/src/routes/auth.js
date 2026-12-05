'use strict';
const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { body } = require('express-validator');
const config = require('../config');
const User = require('../models/User');
const Session = require('../models/Session');
const LoginEvent = require('../models/LoginEvent');
const { validate, rules } = require('../middleware/validate');
const { encrypt, decrypt, sha256, randomToken } = require('../utils/crypto');
const totp = require('../utils/totp');
const { sendMail } = require('../utils/mailer');
const { notify } = require('../utils/notify');
const { COOKIE_NAME, startSession, rotateSession, clearRefreshCookie, clientInfo } = require('../utils/sessions');

// Pre-computed hash so unknown e-mails cost the same time as known ones,
// preventing account enumeration through response timing.
const DUMMY_HASH = bcrypt.hashSync('dummy-password-for-timing', config.bcryptRounds);
const INVALID_LOGIN = 'Incorrect email or password.';
const MFA_JWT = { issuer: config.appName, audience: 'securemern-mfa' };

module.exports = function authRouter({ authLimiter }) {
  const router = express.Router();

  // ── Register ────────────────────────────────────────────────────────────────
  router.post('/register', authLimiter, rules.email(), rules.newPassword(), validate, async (req, res) => {
    const { email, password } = req.body;
    if (await User.exists({ email })) {
      return res.status(409).json({ message: 'An account with this email already exists' });
    }
    const { secret, uri } = totp.newSecret(email);
    const recovery = totp.newRecoveryCodes();
    try {
      await User.create({
        email,
        passwordHash: await bcrypt.hash(password, config.bcryptRounds),
        totpSecret: encrypt(secret),
        recoveryCodeHashes: recovery.hashes,
      });
    } catch (err) {
      if (err.code === 11000) return res.status(409).json({ message: 'An account with this email already exists' });
      throw err;
    }
    // The secret and recovery codes are shown exactly once.
    return res.status(201).json({ message: 'Account created', twoFAUri: uri, secret, recoveryCodes: recovery.codes });
  });

  // ── Login ──────────────────────────────────────────────────────────────────
  // Step 1: POST /login {email, password}        → { mfaRequired, mfaToken }
  // Step 2: POST /login/mfa {mfaToken, code}     → { accessToken, user } + cookie
  // API clients may also send {email, password, code} in one request.

  const record = (req, user, success, reason, method) =>
    LoginEvent.create({ user: user._id, success, reason, method, ...clientInfo(req) });

  async function registerFailure(req, user, reason) {
    const attempts = user.failedLoginAttempts + 1;
    const lock = attempts >= config.maxFailedLogins;
    await User.updateOne(
      { _id: user._id },
      lock
        ? { $set: { failedLoginAttempts: 0, lockUntil: new Date(Date.now() + config.lockoutMs) } }
        : { $set: { failedLoginAttempts: attempts } },
    );
    await record(req, user, false, reason);
  }

  function lockedResponse(res, user) {
    const minutes = Math.ceil((user.lockUntil - Date.now()) / 60000);
    return res.status(423).json({
      message: `Too many failed attempts. Your account is locked for ${minutes} more minute${minutes === 1 ? '' : 's'}.`,
      code: 'ACCOUNT_LOCKED',
      retryAfter: minutes * 60,
    });
  }

  /** Verify the second factor, then open a session. */
  async function completeLogin(req, res, user, code) {
    let method = null;
    let update;
    let guard;
    if (totp.looksLikeRecoveryCode(code)) {
      const hash = totp.hashRecoveryCode(code);
      if (user.recoveryCodeHashes.includes(hash)) {
        method = 'recovery';
        update = { $pull: { recoveryCodeHashes: hash }, $set: { failedLoginAttempts: 0 } };
        guard = { recoveryCodeHashes: hash };
      }
    } else {
      const step = totp.verifyCode(decrypt(user.totpSecret), code, user.totpLastStep);
      if (step !== null) {
        method = 'totp';
        update = { $set: { totpLastStep: step, failedLoginAttempts: 0 } };
        guard = { $or: [{ totpLastStep: { $exists: false } }, { totpLastStep: { $lt: step } }] };
      }
    }

    // Atomic update guards against two concurrent logins using the same code.
    const fresh = method
      && (await User.findOneAndUpdate({ _id: user._id, ...guard }, { ...update, $unset: { lockUntil: 1 } }, { returnDocument: 'after' }));
    if (!fresh) {
      await registerFailure(req, user, '2fa');
      return res.status(401).json({ message: 'That code is incorrect or has already been used.', code: 'INVALID_CODE' });
    }

    const { ip } = clientInfo(req);
    const knownDevice = await LoginEvent.exists({ user: user._id, success: true, ip });
    await record(req, fresh, true, undefined, method);
    if (!knownDevice) notify(fresh, 'newDevice', clientInfo(req));
    if (method === 'recovery') notify(fresh, 'recoveryCodeUsed', { remaining: fresh.recoveryCodeHashes.length });

    const result = await startSession(req, res, fresh);
    return res.json({ ...result, usedRecoveryCode: method === 'recovery' });
  }

  router.post(
    '/login',
    authLimiter,
    rules.email(),
    rules.password(),
    body('code').optional().isString().trim().isLength({ max: 20 }),
    validate,
    async (req, res) => {
      const { email, password, code } = req.body;
      const user = await User.findOne({ email });
      if (!user) {
        await bcrypt.compare(password, DUMMY_HASH);
        return res.status(401).json({ message: INVALID_LOGIN, code: 'INVALID_CREDENTIALS' });
      }
      if (user.isLocked()) {
        await record(req, user, false, 'locked');
        return lockedResponse(res, user);
      }
      if (!(await bcrypt.compare(password, user.passwordHash))) {
        await registerFailure(req, user, 'password');
        return res.status(401).json({ message: INVALID_LOGIN, code: 'INVALID_CREDENTIALS' });
      }
      if (code) return completeLogin(req, res, user, code);

      const mfaToken = jwt.sign({ purpose: 'mfa', pwd: user.passwordChangedAt.getTime() }, config.jwtSecret, {
        ...MFA_JWT,
        subject: user._id.toString(),
        expiresIn: config.mfaTokenTtlSec,
        algorithm: 'HS256',
      });
      return res.json({ mfaRequired: true, mfaToken, expiresIn: config.mfaTokenTtlSec });
    },
  );

  router.post(
    '/login/mfa',
    authLimiter,
    body('mfaToken').isString().isLength({ min: 20, max: 1000 }).withMessage('Sign-in session expired'),
    rules.code(),
    validate,
    async (req, res) => {
      let payload;
      try {
        payload = jwt.verify(req.body.mfaToken, config.jwtSecret, { ...MFA_JWT, algorithms: ['HS256'] });
      } catch {
        payload = null;
      }
      const user = payload?.purpose === 'mfa' && (await User.findById(payload.sub));
      if (!user || user.passwordChangedAt.getTime() !== payload.pwd) {
        return res.status(401).json({ message: 'Your sign-in session expired. Please enter your password again.', code: 'MFA_EXPIRED' });
      }
      if (user.isLocked()) {
        await record(req, user, false, 'locked');
        return lockedResponse(res, user);
      }
      return completeLogin(req, res, user, req.body.code);
    },
  );

  // ── Refresh (rotating, reuse-detecting) ─────────────────────────────────────
  router.post('/refresh', async (req, res) => {
    const token = req.cookies?.[COOKIE_NAME];
    if (!token || typeof token !== 'string') return res.status(401).json({ message: 'No session' });
    const result = await rotateSession(req, res, token, (id) => User.findById(id));
    if (!result) {
      clearRefreshCookie(res);
      return res.status(401).json({ message: 'Session expired' });
    }
    return res.json(result);
  });

  // ── Logout (revokes this device's session) ─────────────────────────────────
  router.post('/logout', async (req, res) => {
    const token = req.cookies?.[COOKIE_NAME];
    if (typeof token === 'string') await Session.deleteOne({ tokenHash: sha256(token) });
    clearRefreshCookie(res);
    return res.sendStatus(204);
  });

  // ── Forgot password (always 200 to avoid revealing which emails exist) ─────
  router.post('/forgot-password', authLimiter, rules.email(), validate, async (req, res) => {
    const user = await User.findOne({ email: req.body.email });
    if (user) {
      const token = randomToken();
      user.resetTokenHash = sha256(token);
      user.resetTokenExpires = new Date(Date.now() + config.resetTokenTtlMs);
      await user.save();
      const link = `${config.appUrl}/reset-password?token=${encodeURIComponent(token)}`;
      try {
        await sendMail({
          to: user.email,
          subject: `${config.appName}: reset your password`,
          text: `Someone (hopefully you) asked to reset your ${config.appName} password.\n\n` +
            `Open this link within 30 minutes to choose a new one:\n${link}\n\n` +
            'If you did not ask for this, you can ignore this email. Your two-factor code is still required to sign in.',
        });
      } catch (err) {
        console.error('Failed to send reset email:', err.message);
      }
    }
    return res.json({ message: 'If that email is registered, a reset link is on its way.' });
  });

  // ── Reset password with emailed token ──────────────────────────────────────
  router.post(
    '/reset-password',
    authLimiter,
    body('token').isString().isLength({ min: 20, max: 200 }).withMessage('Invalid or expired reset link'),
    rules.newPassword(),
    validate,
    async (req, res) => {
      const user = await User.findOne({
        resetTokenHash: sha256(req.body.token),
        resetTokenExpires: { $gt: new Date() },
      });
      if (!user) return res.status(400).json({ message: 'Invalid or expired reset link' });

      user.passwordHash = await bcrypt.hash(req.body.password, config.bcryptRounds);
      user.passwordChangedAt = new Date();
      user.resetTokenHash = undefined;
      user.resetTokenExpires = undefined;
      user.failedLoginAttempts = 0;
      user.lockUntil = undefined;
      await user.save();
      await Session.deleteMany({ user: user._id }); // sign out everywhere
      notify(user, 'passwordChanged');
      return res.json({ message: 'Password updated. Please sign in.' });
    },
  );

  return router;
};
