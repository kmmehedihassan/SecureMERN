'use strict';
const config = require('../config');
const Session = require('../models/Session');
const { signAccessToken } = require('../middleware/authenticate');
const { sha256, randomToken } = require('./crypto');

const COOKIE_NAME = 'refresh_token';
const cookieOptions = () => ({
  httpOnly: true,
  secure: config.isProd,
  sameSite: process.env.COOKIE_SAMESITE || 'strict',
  path: '/api/auth',
});

function clientInfo(req) {
  return { ip: req.ip, userAgent: String(req.get('user-agent') || '').slice(0, 300) };
}

function issueTokens(res, user, session, refreshToken) {
  res.cookie(COOKIE_NAME, refreshToken, { ...cookieOptions(), maxAge: config.refreshTokenTtlMs });
  return {
    accessToken: signAccessToken(user._id, session._id),
    expiresIn: config.accessTokenTtlSec,
    user: user.toPublic(),
  };
}

/** Create a new device session and return the auth response body. */
async function startSession(req, res, user) {
  const refreshToken = randomToken();
  const session = await Session.create({
    user: user._id,
    tokenHash: sha256(refreshToken),
    expiresAt: new Date(Date.now() + config.refreshTokenTtlMs),
    ...clientInfo(req),
  });
  return issueTokens(res, user, session, refreshToken);
}

/**
 * Rotate the refresh token. Returns null when invalid. If a token that was
 * already rotated is presented again (likely stolen), the session is revoked.
 */
async function rotateSession(req, res, presentedToken, loadUser) {
  const hash = sha256(presentedToken);
  const refreshToken = randomToken();
  const session = await Session.findOneAndUpdate(
    { tokenHash: hash, expiresAt: { $gt: new Date() } },
    {
      $set: {
        tokenHash: sha256(refreshToken),
        previousTokenHash: hash,
        lastUsedAt: new Date(),
        expiresAt: new Date(Date.now() + config.refreshTokenTtlMs),
        ...clientInfo(req),
      },
    },
    { returnDocument: 'after' },
  );
  if (!session) {
    await Session.deleteOne({ previousTokenHash: hash }); // reuse detected → revoke
    return null;
  }
  const user = await loadUser(session.user);
  if (!user) {
    await session.deleteOne();
    return null;
  }
  return issueTokens(res, user, session, refreshToken);
}

function clearRefreshCookie(res) {
  res.clearCookie(COOKIE_NAME, cookieOptions());
}

module.exports = { COOKIE_NAME, startSession, rotateSession, clearRefreshCookie, clientInfo };
