'use strict';
const express = require('express');
const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const config = require('../config');
const User = require('../models/User');
const Session = require('../models/Session');
const LoginEvent = require('../models/LoginEvent');
const { authenticate } = require('../middleware/authenticate');
const { validate, rules } = require('../middleware/validate');
const { encrypt, decrypt } = require('../utils/crypto');
const totp = require('../utils/totp');
const { clearRefreshCookie } = require('../utils/sessions');
const { HttpError } = require('../utils/httpError');
const { notify } = require('../utils/notify');

const PENDING_TOTP_TTL_MS = 10 * 60 * 1000;

module.exports = function accountRouter({ sensitiveLimiter }) {
  const router = express.Router();
  router.use(authenticate);

  async function loadUser(req) {
    const user = await User.findById(req.userId);
    if (!user) throw new HttpError(401, 'Account no longer exists');
    return user;
  }

  async function requirePassword(user, password) {
    if (!(await bcrypt.compare(password, user.passwordHash))) throw new HttpError(403, 'Incorrect password');
  }

  router.get('/me', async (req, res) => {
    res.json((await loadUser(req)).toPublic());
  });

  // Recent sign-in attempts (successful and failed) for this account.
  router.get('/activity', async (req, res) => {
    const limit = Math.min(Number.parseInt(req.query.limit, 10) || 50, 100);
    const events = await LoginEvent.find({ user: req.userId }).sort({ at: -1 }).limit(limit).lean();
    res.json(events.map(({ at, success, reason, method, ip, userAgent }) => ({ at, success, reason, method, ip, userAgent })));
  });

  // ── Sessions / devices ─────────────────────────────────────────────────────
  router.get('/sessions', async (req, res) => {
    const sessions = await Session.find({ user: req.userId, expiresAt: { $gt: new Date() } })
      .sort({ lastUsedAt: -1 })
      .lean();
    res.json(
      sessions.map((s) => ({
        id: s._id.toString(),
        ip: s.ip,
        userAgent: s.userAgent,
        createdAt: s.createdAt,
        lastUsedAt: s.lastUsedAt,
        current: s._id.toString() === req.sessionId,
      })),
    );
  });

  router.delete('/sessions/:id', async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ message: 'Session not found' });
    const { deletedCount } = await Session.deleteOne({ _id: req.params.id, user: req.userId });
    if (!deletedCount) return res.status(404).json({ message: 'Session not found' });
    if (req.params.id === req.sessionId) clearRefreshCookie(res);
    return res.sendStatus(204);
  });

  // Sign out every other device.
  router.delete('/sessions', async (req, res) => {
    const { deletedCount } = await Session.deleteMany({ user: req.userId, _id: { $ne: req.sessionId } });
    res.json({ revoked: deletedCount });
  });

  // ── Password change ────────────────────────────────────────────────────────
  router.post(
    '/password',
    sensitiveLimiter,
    rules.password('currentPassword'),
    rules.newPassword('newPassword'),
    validate,
    async (req, res) => {
      const user = await loadUser(req);
      await requirePassword(user, req.body.currentPassword);
      if (await bcrypt.compare(req.body.newPassword, user.passwordHash)) {
        return res.status(400).json({ message: 'New password must be different' });
      }
      user.passwordHash = await bcrypt.hash(req.body.newPassword, config.bcryptRounds);
      user.passwordChangedAt = new Date();
      await user.save();
      const { deletedCount } = await Session.deleteMany({ user: user._id, _id: { $ne: req.sessionId } });
      notify(user, 'passwordChanged');
      res.json({ message: 'Password changed', revokedSessions: deletedCount });
    },
  );

  // ── Authenticator rotation (two steps so a typo can never lock you out) ────
  router.post('/2fa/setup', sensitiveLimiter, rules.password(), validate, async (req, res) => {
    const user = await loadUser(req);
    await requirePassword(user, req.body.password);
    const { secret, uri } = totp.newSecret(user.email);
    user.pendingTotpSecret = encrypt(secret);
    user.pendingTotpExpires = new Date(Date.now() + PENDING_TOTP_TTL_MS);
    await user.save();
    res.json({ twoFAUri: uri, secret, expiresAt: user.pendingTotpExpires });
  });

  router.post('/2fa/confirm', sensitiveLimiter, rules.code(), validate, async (req, res) => {
    const user = await loadUser(req);
    if (!user.pendingTotpSecret || !(user.pendingTotpExpires > Date.now())) {
      return res.status(400).json({ message: 'No authenticator setup in progress. Start again.' });
    }
    const secret = decrypt(user.pendingTotpSecret);
    const step = totp.verifyCode(secret, req.body.code);
    if (step === null) return res.status(400).json({ message: 'That code did not match. Check your device clock and try again.' });

    const recovery = totp.newRecoveryCodes();
    user.totpSecret = user.pendingTotpSecret;
    user.totpLastStep = step;
    user.pendingTotpSecret = undefined;
    user.pendingTotpExpires = undefined;
    user.recoveryCodeHashes = recovery.hashes;
    await user.save();
    notify(user, 'authenticatorChanged');
    res.json({ message: 'Authenticator updated', recoveryCodes: recovery.codes, user: user.toPublic() });
  });

  router.post('/recovery-codes', sensitiveLimiter, rules.password(), validate, async (req, res) => {
    const user = await loadUser(req);
    await requirePassword(user, req.body.password);
    const recovery = totp.newRecoveryCodes();
    user.recoveryCodeHashes = recovery.hashes;
    await user.save();
    res.json({ recoveryCodes: recovery.codes, user: user.toPublic() });
  });

  // ── Delete account (GDPR-style erase) ──────────────────────────────────────
  router.delete('/', sensitiveLimiter, rules.password(), validate, async (req, res) => {
    const user = await loadUser(req);
    await requirePassword(user, req.body.password);
    await Promise.all([
      Session.deleteMany({ user: user._id }),
      LoginEvent.deleteMany({ user: user._id }),
      user.deleteOne(),
    ]);
    clearRefreshCookie(res);
    res.sendStatus(204);
  });

  return router;
};
