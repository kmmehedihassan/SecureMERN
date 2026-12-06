'use strict';
const nodemailer = require('nodemailer');
const config = require('../config');

const BREVO_URL = 'https://api.brevo.com/v3/smtp/email';

let transport;
function getTransport() {
  if (!config.smtp) return null;
  transport ??= nodemailer.createTransport(config.smtp);
  return transport;
}

const isEmailEnabled = () => Boolean(config.brevo || config.smtp);

async function sendViaBrevo({ to, subject, text, html }) {
  const { apiKey, fromEmail, fromName } = config.brevo;
  const res = await fetch(BREVO_URL, {
    method: 'POST',
    headers: { 'api-key': apiKey, 'content-type': 'application/json', accept: 'application/json' },
    body: JSON.stringify({
      sender: { email: fromEmail, name: fromName },
      to: [{ email: to }],
      subject,
      textContent: text,
      ...(html && { htmlContent: html }),
    }),
    signal: AbortSignal.timeout(10_000),
  });
  if (!res.ok) {
    const detail = (await res.text().catch(() => '')).slice(0, 200);
    throw new Error(`Brevo responded ${res.status}${detail ? `: ${detail}` : ''}`);
  }
}

async function sendMail(message) {
  if (config.brevo) return sendViaBrevo(message);
  const t = getTransport();
  if (!t) {
    if (!config.isTest) console.info(`[mail disabled] To: ${message.to} | ${message.subject}\n${message.text}`);
    return;
  }
  await t.sendMail({ from: config.smtp.from, ...message });
}

module.exports = { sendMail, isEmailEnabled };
