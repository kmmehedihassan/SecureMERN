'use strict';
// Field-level encryption (AES-256-GCM, authenticated) and token helpers.
const crypto = require('node:crypto');
const config = require('../config');

// Derive a dedicated 256-bit key from the configured secret so any
// high-entropy string (e.g. a platform-generated value) can be used.
const KEY = Buffer.from(
  crypto.hkdfSync('sha256', config.encryptionSecret, 'securemern', 'field-encryption-v1', 32),
);
const VERSION = 'v1';

function encrypt(plaintext) {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', KEY, iv);
  const data = Buffer.concat([cipher.update(String(plaintext), 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return [VERSION, iv.toString('base64'), tag.toString('base64'), data.toString('base64')].join(':');
}

function decrypt(payload) {
  const [version, iv, tag, data] = String(payload).split(':');
  if (version !== VERSION || !iv || !tag || !data) throw new Error('Malformed ciphertext');
  const decipher = crypto.createDecipheriv('aes-256-gcm', KEY, Buffer.from(iv, 'base64'));
  decipher.setAuthTag(Buffer.from(tag, 'base64'));
  return Buffer.concat([decipher.update(Buffer.from(data, 'base64')), decipher.final()]).toString('utf8');
}

const sha256 = (value) => crypto.createHash('sha256').update(String(value)).digest('hex');
const randomToken = (bytes = 32) => crypto.randomBytes(bytes).toString('base64url');

module.exports = { encrypt, decrypt, sha256, randomToken };
