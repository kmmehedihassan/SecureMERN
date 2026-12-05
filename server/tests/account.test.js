const { describe, it, before, after, afterEach } = require('node:test');
const { expect } = require('expect');
const request = require('supertest');
const h = require('./helpers');
const User = require('../src/models/User');
const { decrypt, sha256 } = require('../src/utils/crypto');
const { generateSync } = require('otplib');

const app = h.createApp({ rateLimit: false, clientDist: '/nonexistent' });

before(h.connect);
after(h.disconnect);
afterEach(h.clear);

describe('account', () => {
  it('returns the profile without secrets', async () => {
    const { token } = await h.signIn(app);
    const res = await request(app).get('/api/account/me').set('Authorization', `Bearer ${token}`).expect(200);
    expect(Object.keys(res.body).sort()).toEqual(['createdAt', 'email', 'id', 'passwordChangedAt', 'recoveryCodesRemaining']);
  });

  it('changes password and signs out other devices', async () => {
    const { token } = await h.signIn(app);
    const auth = { Authorization: `Bearer ${token}` };
    await request(app).post('/api/account/password').set(auth)
      .send({ currentPassword: 'wrong', newPassword: 'A-brand-new-pass-77' }).expect(403);
    await request(app).post('/api/account/password').set(auth)
      .send({ currentPassword: h.PASSWORD, newPassword: h.PASSWORD }).expect(400);
    const res = await request(app).post('/api/account/password').set(auth)
      .send({ currentPassword: h.PASSWORD, newPassword: 'A-brand-new-pass-77' }).expect(200);
    expect(res.body.revokedSessions).toBe(0);
    await request(app).post('/api/auth/login')
      .send({ email: 'alice@example.com', password: 'A-brand-new-pass-77', code: await h.codeFor('alice@example.com', 1) })
      .expect(200);
  });

  it('rotates the authenticator only after confirming a code', async () => {
    const { token } = await h.signIn(app);
    const auth = { Authorization: `Bearer ${token}` };
    const before = (await User.findOne()).totpSecret;

    await request(app).post('/api/account/2fa/confirm').set(auth).send({ code: '123456' }).expect(400);
    await request(app).post('/api/account/2fa/setup').set(auth).send({ password: 'wrong' }).expect(403);
    const setup = await request(app).post('/api/account/2fa/setup').set(auth).send({ password: h.PASSWORD }).expect(200);
    expect((await User.findOne()).totpSecret).toBe(before); // not swapped yet

    await request(app).post('/api/account/2fa/confirm').set(auth).send({ code: '000000' }).expect(400);
    const confirm = await request(app).post('/api/account/2fa/confirm').set(auth)
      .send({ code: generateSync({ secret: setup.body.secret }) }).expect(200);
    expect(confirm.body.recoveryCodes).toHaveLength(8);
    expect(decrypt((await User.findOne()).totpSecret)).toBe(setup.body.secret);
  });

  it('regenerates recovery codes', async () => {
    const { token, recoveryCodes } = await h.signIn(app);
    const res = await request(app).post('/api/account/recovery-codes')
      .set('Authorization', `Bearer ${token}`).send({ password: h.PASSWORD }).expect(200);
    expect(res.body.recoveryCodes).toHaveLength(8);
    expect(res.body.recoveryCodes).not.toContain(recoveryCodes[0]);
  });

  it('deletes the account and all its data', async () => {
    const { token } = await h.signIn(app);
    const auth = { Authorization: `Bearer ${token}` };
    await request(app).delete('/api/account').set(auth).send({ password: 'wrong' }).expect(403);
    await request(app).delete('/api/account').set(auth).send({ password: h.PASSWORD }).expect(204);
    expect(await User.countDocuments()).toBe(0);
    await request(app).get('/api/account/me').set(auth).expect(401);
  });
});

describe('password reset', () => {
  it('responds identically for unknown emails', async () => {
    const res = await request(app).post('/api/auth/forgot-password').send({ email: 'ghost@example.com' }).expect(200);
    expect(res.body.message).toMatch(/If that email is registered/);
  });

  it('resets with a valid token once and revokes sessions', async () => {
    const { agent } = await h.signIn(app);
    await request(app).post('/api/auth/forgot-password').send({ email: 'alice@example.com' }).expect(200);
    const user = await User.findOne();
    expect(user.resetTokenHash).toBeTruthy();

    // We cannot read the emailed token, so plant a known one.
    const token = 'known-reset-token-value-123456';
    await User.updateOne({ _id: user._id }, { resetTokenHash: sha256(token) });

    await request(app).post('/api/auth/reset-password').send({ token: 'x'.repeat(30), password: 'Another-good-pass-1' }).expect(400);
    await request(app).post('/api/auth/reset-password').send({ token, password: 'Another-good-pass-1' }).expect(200);
    await request(app).post('/api/auth/reset-password').send({ token, password: 'Another-good-pass-2' }).expect(400);
    await agent.post('/api/auth/refresh').expect(401);
  });
});

describe('rate limiting', () => {
  it('limits repeated login attempts per IP', async () => {
    const limited = h.createApp({ rateLimit: true, clientDist: '/nonexistent' });
    const body = { email: 'x@example.com', password: 'whatever-1234', code: '123456' };
    let last;
    for (let i = 0; i < 21; i += 1) last = await request(limited).post('/api/auth/login').send(body);
    expect(last.status).toBe(429);
    expect(last.body.message).toMatch(/Too many attempts/);
  });
});
