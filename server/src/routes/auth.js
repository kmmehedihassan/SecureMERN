'use strict';
const express = require('express');
const bcrypt = require('bcryptjs');
const { body } = require('express-validator');
const config = require('../config');
const User = require('../models/User');
const Session = require('../models/Session');
const LoginEvent = require('../models/LoginEvent');
const { validate, rules } = require('../middleware/validate');
const { encrypt, decrypt, sha256, randomToken } = require('../utils/crypto');
const totp = require('../utils/totp');
const { sendMail } = require('../utils/mailer');
const { COOKIE_NAME, startSession, rotateSession, clearRefreshCookie, clientInfo } = require('../utils/sessions');

// Pre-computed hash so unknown e-mails cost the same time as known ones,
// preventing account enumeration through response timing.
const DUMMY_HASH = bcrypt.hashSync('dummy-password-for-timing', config.bcryptRounds);
const INVALID_LOGIN = 'Invalid email, password or authentication code';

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

  // ── Login: email + password + TOTP (or a recovery code) ────────────────────
  router.post('/login', authLimiter, rules.email(), rules.password(), rules.code(), validate, async (req, res) => {
    const { email, password, code } = req.body;
    const user = await User.findOne({ email });
    const record = (success, reason, method) =>
      LoginEvent.create({ user: user._id, success, reason, method, ...clientInfo(req) });

    if (!user) {
      await bcrypt.compare(password, DUMMY_HASH);
      return res.status(401).json({ message: INVALID_LOGIN });
    }
    if (user.isLocked()) {
      await record(false, 'locked');
      const minutes = Math.ceil((user.lockUntil - Date.now()) / 60000);
      return res.status(423).json({ message: `Account temporarily locked. Try again in ${minutes} minute(s).` });
    }

    const passwordOk = await bcrypt.compare(password, user.passwordHash);
    let method = null;
    let update = {};
    if (passwordOk) {
      if (totp.looksLikeRecoveryCode(code)) {
        const hash = totp.hashRecoveryCode(code);
        if (user.recoveryCodeHashes.includes(hash)) {
          method = 'recovery';
          update = { $pull: { recoveryCodeHashes: hash } };
        }
      } else {
        const step = totp.verifyCode(decrypt(user.totpSecret), code, user.totpLastStep);
        if (step !== null) {
          method = 'totp';
          update = { $set: { totpLastStep: step } };
        }
      }
    }

    if (!method) {
      const attempts = user.failedLoginAttempts + 1;
      const lock = attempts >= config.maxFailedLogins;
      await User.updateOne(
        { _id: user._id },
        lock
          ? { $set: { failedLoginAttempts: 0, lockUntil: new Date(Date.now() + config.lockoutMs) } }
          : { $set: { failedLoginAttempts: attempts } },
      );
      await record(false, passwordOk ? '2fa' : 'password');
      return res.status(401).json({ message: INVALID_LOGIN });
    }

    // Atomic update guards against two concurrent logins using the same code.
    const guard = method === 'recovery'
      ? { recoveryCodeHashes: totp.hashRecoveryCode(code) }
      : { $or: [{ totpLastStep: { $exists: false } }, { totpLastStep: { $lt: update.$set.totpLastStep } }] };
    const fresh = await User.findOneAndUpdate(
      { _id: user._id, ...guard },
      { ...update, $set: { ...(update.$set || {}), failedLoginAttempts: 0 }, $unset: { lockUntil: 1 } },
      { new: true },
    );
    if (!fresh) {
      await record(false, '2fa');
      return res.status(401).json({ message: INVALID_LOGIN });
    }

    await record(true, undefined, method);
    const result = await startSession(req, res, fresh);
    return res.json({ ...result, usedRecoveryCode: method === 'recovery' });
  });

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
      return res.json({ message: 'Password updated. Please sign in.' });
    },
  );

  return router;
};
