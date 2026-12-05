'use strict';
const nodemailer = require('nodemailer');
const config = require('../config');

let transport;
function getTransport() {
  if (!config.smtp) return null;
  transport ??= nodemailer.createTransport(config.smtp);
  return transport;
}

const isEmailEnabled = () => Boolean(config.smtp);

async function sendMail({ to, subject, text, html }) {
  const t = getTransport();
  if (!t) {
    if (!config.isTest) console.info(`[mail disabled] To: ${to} | ${subject}\n${text}`);
    return;
  }
  await t.sendMail({ from: config.smtp.from, to, subject, text, html });
}

module.exports = { sendMail, isEmailEnabled };
