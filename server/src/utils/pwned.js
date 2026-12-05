'use strict';
// Breached-password check using the Have I Been Pwned "range" API with
// k-anonymity: only the first 5 hex chars of the SHA-1 hash leave the server.
// Fails open (returns false) on network errors so sign-up never breaks.
const crypto = require('node:crypto');
const config = require('../config');

async function isPwnedPassword(password) {
  if (!config.pwnedCheck) return false;
  const hash = crypto.createHash('sha1').update(password).digest('hex').toUpperCase();
  const prefix = hash.slice(0, 5);
  const suffix = hash.slice(5);
  try {
    const res = await fetch(`https://api.pwnedpasswords.com/range/${prefix}`, {
      headers: { 'Add-Padding': 'true', 'User-Agent': 'SecureMERN-password-check' },
      signal: AbortSignal.timeout(2500),
    });
    if (!res.ok) return false;
    const body = await res.text();
    return body.split('\n').some((line) => {
      const [s, count] = line.trim().split(':');
      return s === suffix && Number(count) > 0;
    });
  } catch {
    return false;
  }
}

module.exports = { isPwnedPassword };
