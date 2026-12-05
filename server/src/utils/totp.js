'use strict';
// TOTP (RFC 6238) + single-use recovery codes.
const crypto = require('node:crypto');
const { generateSecret, generateURI, verifySync, generateSync } = require('otplib');
const config = require('../config');
const { sha256 } = require('./crypto');

const RECOVERY_CODE_COUNT = 8;

function newSecret(email) {
  const secret = generateSecret();
  const uri = generateURI({ issuer: config.appName, label: email, secret });
  return { secret, uri };
}

/**
 * Verify a 6-digit code. Accepts one 30 s step of clock drift either way and
 * rejects any step at or before `lastStep` so a code can never be replayed.
 * Returns the matched time step, or null.
 */
function verifyCode(secret, code, lastStep) {
  if (!/^\d{6}$/.test(code)) return null;
  try {
    const result = verifySync({
      secret,
      token: code,
      epochTolerance: 30,
      ...(Number.isInteger(lastStep) ? { afterTimeStep: lastStep } : {}),
    });
    return result.valid ? result.timeStep : null;
  } catch {
    return null;
  }
}

/** Recovery codes look like `a1b2c-3d4e5`; only their SHA-256 hashes are stored. */
function newRecoveryCodes() {
  const codes = Array.from({ length: RECOVERY_CODE_COUNT }, () => {
    const hex = crypto.randomBytes(5).toString('hex');
    return `${hex.slice(0, 5)}-${hex.slice(5)}`;
  });
  return { codes, hashes: codes.map(hashRecoveryCode) };
}

const normaliseRecoveryCode = (code) => String(code).toLowerCase().replace(/[^a-f0-9]/g, '');
const hashRecoveryCode = (code) => sha256(normaliseRecoveryCode(code));
const looksLikeRecoveryCode = (code) => normaliseRecoveryCode(code).length === 10;

module.exports = {
  newSecret,
  verifyCode,
  newRecoveryCodes,
  hashRecoveryCode,
  looksLikeRecoveryCode,
  generateCode: (secret) => generateSync({ secret }), // used by tests / tooling
};
