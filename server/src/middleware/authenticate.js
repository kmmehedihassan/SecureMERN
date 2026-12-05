'use strict';
const jwt = require('jsonwebtoken');
const config = require('../config');
const Session = require('../models/Session');

const JWT_OPTS = { issuer: config.appName, audience: 'securemern-api' };

function signAccessToken(userId, sessionId) {
  return jwt.sign({ sid: sessionId.toString() }, config.jwtSecret, {
    ...JWT_OPTS,
    subject: userId.toString(),
    expiresIn: config.accessTokenTtlSec,
    algorithm: 'HS256',
  });
}

// Requires `Authorization: Bearer <jwt>` whose session has not been revoked.
async function authenticate(req, res, next) {
  const header = req.get('authorization') || '';
  const [scheme, token] = header.split(' ');
  if (scheme !== 'Bearer' || !token) return res.status(401).json({ message: 'Authentication required' });

  let payload;
  try {
    payload = jwt.verify(token, config.jwtSecret, { ...JWT_OPTS, algorithms: ['HS256'] });
  } catch (err) {
    const expired = err.name === 'TokenExpiredError';
    return res.status(401).json({ message: expired ? 'Token expired' : 'Invalid token', code: expired ? 'TOKEN_EXPIRED' : 'TOKEN_INVALID' });
  }

  // Checking the session makes revocation (logout, "sign out everywhere") immediate.
  const exists = await Session.exists({ _id: payload.sid, user: payload.sub, expiresAt: { $gt: new Date() } });
  if (!exists) return res.status(401).json({ message: 'Session revoked', code: 'SESSION_REVOKED' });

  req.userId = payload.sub;
  req.sessionId = payload.sid;
  return next();
}

module.exports = { authenticate, signAccessToken };
