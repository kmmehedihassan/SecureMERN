const { describe, it, afterEach } = require('node:test');
const { expect } = require('expect');

const MAILER = require.resolve('../src/utils/mailer');
const CONFIG = require.resolve('../src/config');

function loadMailer(env) {
  const saved = {};
  for (const [k, v] of Object.entries(env)) { saved[k] = process.env[k]; process.env[k] = v; }
  delete require.cache[MAILER]; delete require.cache[CONFIG];
  try { return require(MAILER); } finally {
    for (const [k, v] of Object.entries(saved)) { if (v === undefined) delete process.env[k]; else process.env[k] = v; }
    delete require.cache[CONFIG];
  }
}

describe('mailer (Brevo HTTP API)', () => {
  const realFetch = global.fetch;
  afterEach(() => { global.fetch = realFetch; delete require.cache[MAILER]; });

  it('is disabled without a provider', () => {
    const { isEmailEnabled } = loadMailer({});
    expect(isEmailEnabled()).toBe(false);
  });

  it('posts the message to Brevo with the API key header', async () => {
    const { sendMail, isEmailEnabled } = loadMailer({ BREVO_API_KEY: 'xkeysib-test', MAIL_FROM: 'me@example.com' });
    expect(isEmailEnabled()).toBe(true);
    let call;
    global.fetch = async (url, init) => { call = { url, init }; return new Response('{"messageId":"1"}', { status: 201 }); };
    await sendMail({ to: 'user@example.com', subject: 'Hi', text: 'Body' });
    expect(call.url).toBe('https://api.brevo.com/v3/smtp/email');
    expect(call.init.headers['api-key']).toBe('xkeysib-test');
    const body = JSON.parse(call.init.body);
    expect(body).toMatchObject({ sender: { email: 'me@example.com' }, to: [{ email: 'user@example.com' }], subject: 'Hi', textContent: 'Body' });
  });

  it('throws with the status when Brevo rejects the message', async () => {
    const { sendMail } = loadMailer({ BREVO_API_KEY: 'xkeysib-test', MAIL_FROM: 'me@example.com' });
    global.fetch = async () => new Response('{"message":"sender not valid"}', { status: 400 });
    await expect(sendMail({ to: 'a@b.co', subject: 's', text: 't' })).rejects.toThrow(/Brevo responded 400/);
  });

  it('refuses to start without a sender address', () => {
    expect(() => loadMailer({ BREVO_API_KEY: 'xkeysib-test', MAIL_FROM: '' })).toThrow(/MAIL_FROM/);
  });
});
