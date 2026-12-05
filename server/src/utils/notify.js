'use strict';
// Security notification emails (sent only when SMTP is configured).
const config = require('../config');
const { sendMail, isEmailEnabled } = require('./mailer');

const TEMPLATES = {
  newDevice: ({ ip, userAgent }) => ({
    subject: 'New sign-in to your account',
    text: `We noticed a sign-in from a device we haven't seen before.\n\nIP address: ${ip}\nDevice: ${userAgent || 'unknown'}\n\n` +
      `If this was you, no action is needed. If not, change your password and sign out other devices at ${config.appUrl}/security`,
  }),
  passwordChanged: () => ({
    subject: 'Your password was changed',
    text: `Your ${config.appName} password was just changed. If you didn't do this, reset your password immediately at ${config.appUrl}/forgot-password`,
  }),
  authenticatorChanged: () => ({
    subject: 'Your authenticator app was changed',
    text: `A new authenticator app was linked to your ${config.appName} account. If you didn't do this, contact support and reset your password.`,
  }),
  recoveryCodeUsed: ({ remaining }) => ({
    subject: 'A recovery code was used to sign in',
    text: `A recovery code was just used to sign in to your account. You have ${remaining} left. Generate new codes at ${config.appUrl}/security`,
  }),
};

/** Fire-and-forget: never blocks or fails the request. */
function notify(user, type, data = {}) {
  if (!isEmailEnabled()) return;
  const { subject, text } = TEMPLATES[type](data);
  sendMail({ to: user.email, subject: `${config.appName}: ${subject}`, text }).catch((err) =>
    console.error(`Failed to send ${type} email:`, err.message),
  );
}

module.exports = { notify };
