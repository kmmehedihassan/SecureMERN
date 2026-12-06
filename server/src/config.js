'use strict';
// Centralised, validated configuration. Fails fast in production when a
// required secret is missing instead of silently running insecurely.
const crypto = require('node:crypto');

const env = process.env;
const NODE_ENV = env.NODE_ENV || 'development';
const isProd = NODE_ENV === 'production';
const isTest = NODE_ENV === 'test';

function secret(name) {
  const value = env[name];
  if (value && value.length >= 32) return value;
  if (isProd) {
    throw new Error(`${name} must be set to a random string of at least 32 characters`);
  }
  if (value) console.warn(`[config] ${name} is shorter than 32 characters`);
  // Development / test only: ephemeral random secret (sessions reset on restart).
  return value || crypto.randomBytes(32).toString('hex');
}

function list(value) {
  return (value || '').split(',').map((s) => s.trim()).filter(Boolean);
}

const config = {
  env: NODE_ENV,
  isProd,
  isTest,
  port: Number(env.PORT) || 5002,
  mongoUri: env.MONGO_URI || 'mongodb://127.0.0.1:27017/securemern',
  appName: env.APP_NAME || 'SecureMERN',
  // Public URL of the web app, used in password-reset e-mails.
  appUrl: (env.APP_URL || env.RENDER_EXTERNAL_URL || 'http://localhost:5173').replace(/\/$/, ''),
  // Extra origins allowed to call the API cross-origin (the bundled client is same-origin).
  corsOrigins: list(env.CORS_ORIGINS),
  jwtSecret: secret('JWT_SECRET'),
  encryptionSecret: secret('ENCRYPTION_KEY'),
  accessTokenTtlSec: 15 * 60,
  refreshTokenTtlMs: 7 * 24 * 60 * 60 * 1000,
  resetTokenTtlMs: 30 * 60 * 1000,
  bcryptRounds: isTest ? 4 : 12,
  maxFailedLogins: 5,
  lockoutMs: 15 * 60 * 1000,
  mfaTokenTtlSec: 5 * 60,
  pwnedCheck: env.PWNED_CHECK ? env.PWNED_CHECK === 'true' : !isTest,
  rateLimit: env.RATE_LIMIT_ENABLED ? env.RATE_LIMIT_ENABLED === 'true' : !isTest,
  // Email over Brevo's HTTPS API (free 300/day). Preferred on hosts such as
  // Render's free plan that block outbound SMTP ports.
  brevo: env.BREVO_API_KEY
    ? {
        apiKey: env.BREVO_API_KEY,
        fromEmail: env.MAIL_FROM,
        fromName: env.MAIL_FROM_NAME || env.APP_NAME || 'SecureMERN',
      }
    : null,
  smtp: env.SMTP_HOST
    ? {
        host: env.SMTP_HOST,
        port: Number(env.SMTP_PORT) || 587,
        secure: env.SMTP_SECURE === 'true',
        auth: env.SMTP_USER ? { user: env.SMTP_USER, pass: env.SMTP_PASS } : undefined,
        from: env.SMTP_FROM || env.SMTP_USER,
      }
    : null,
};

if (config.brevo && !config.brevo.fromEmail) {
  throw new Error('MAIL_FROM must be set to a Brevo-verified sender address when BREVO_API_KEY is set');
}

module.exports = config;
