const { describe, it, before, after, beforeEach, afterEach } = require('node:test');
const { expect } = require('expect');
const request = require('supertest');
const h = require('./helpers');
const User = require('../src/models/User');
const Session = require('../src/models/Session');

const app = h.createApp({ rateLimit: false, clientDist: '/nonexistent' });

before(h.connect);
after(h.disconnect);
afterEach(h.clear);

describe('health', () => {
  it('reports status and features', async () => {
    const res = await request(app).get('/api/health').expect(200);
    expect(res.body).toMatchObject({ status: 'ok', db: 'up', features: { passwordReset: false } });
    expect(res.headers['x-powered-by']).toBeUndefined();
    expect(res.headers['content-security-policy']).toContain("default-src 'self'");
  });

  it('returns JSON 404 for unknown API routes', async () => {
    await request(app).get('/api/nope').expect(404, { message: 'Not found' });
  });

  it('rejects malformed JSON', async () => {
    await request(app).post('/api/auth/login').set('Content-Type', 'application/json').send('{bad').expect(400);
  });
});

describe('register', () => {
  it('creates a user with encrypted secret and hashed recovery codes', async () => {
    const res = await h.register(app).expect(201);
    expect(res.body.twoFAUri).toMatch(/^otpauth:\/\/totp\//);
    expect(res.body.recoveryCodes).toHaveLength(8);
    const user = await User.findOne({ email: 'alice@example.com' });
    expect(user.totpSecret).toMatch(/^v1:/);
    expect(user.totpSecret).not.toContain(res.body.secret);
    expect(user.passwordHash).not.toContain(h.PASSWORD);
    expect(user.recoveryCodeHashes).not.toContain(res.body.recoveryCodes[0]);
  });

  it('normalises email case and rejects duplicates', async () => {
    await h.register(app, 'Bob@Example.com').expect(201);
    const res = await h.register(app, 'bob@example.COM').expect(409);
    expect(res.body.message).toMatch(/already exists/);
  });

  const cases = [
    [{ email: 'not-an-email', password: h.PASSWORD }, /valid email/],
    [{ email: 'a@b.com', password: 'short' }, /10–128/],
    [{ email: 'a@b.com', password: 'password123' }, /too common/],
    [{ email: 'carol@b.com', password: 'carol-is-great-1' }, /email name/],
    [{ email: 'a@b.com', password: 'aaaaaaaaaaaa' }, /repetitive/],
    [{ email: { $gt: '' }, password: h.PASSWORD }, /valid email/],
  ];
  cases.forEach(([payload, message], i) => {
    it(`validates input #${i}`, async () => {
      const res = await request(app).post('/api/auth/register').send(payload).expect(400);
      expect(res.body.message).toMatch(message);
    });
  });
});

describe('login', () => {
  beforeEach(() => h.register(app));

  it('issues an access token and httpOnly refresh cookie', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'alice@example.com', password: h.PASSWORD, code: await h.codeFor('alice@example.com') })
      .expect(200);
    expect(res.body.accessToken).toBeTruthy();
    expect(res.body.user).toMatchObject({ email: 'alice@example.com', recoveryCodesRemaining: 8 });
    const cookie = res.headers['set-cookie'][0];
    expect(cookie).toMatch(/^refresh_token=/);
    expect(cookie).toMatch(/HttpOnly/);
    expect(cookie).toMatch(/SameSite=Strict/);
    expect(cookie).toMatch(/Path=\/api\/auth/);
  });

  it('does not reveal whether an email is registered', async () => {
    const code = await h.codeFor('alice@example.com');
    const wrongPw = await request(app).post('/api/auth/login').send({ email: 'alice@example.com', password: 'wrong-password-1', code }).expect(401);
    const unknown = await request(app).post('/api/auth/login').send({ email: 'nobody@example.com', password: h.PASSWORD, code }).expect(401);
    expect(wrongPw.body).toEqual(unknown.body);
    const badCode = await request(app).post('/api/auth/login').send({ email: 'alice@example.com', password: h.PASSWORD, code: '000000' }).expect(401);
    expect(badCode.body.code).toBe('INVALID_CODE');
  });

  it('supports two-step login: password, then code', async () => {
    const step1 = await request(app).post('/api/auth/login').send({ email: 'alice@example.com', password: h.PASSWORD }).expect(200);
    expect(step1.body).toMatchObject({ mfaRequired: true, expiresIn: 300 });
    expect(step1.headers['set-cookie']).toBeUndefined();
    await request(app).post('/api/auth/login/mfa').send({ mfaToken: step1.body.mfaToken, code: '000000' }).expect(401);
    const step2 = await request(app)
      .post('/api/auth/login/mfa')
      .send({ mfaToken: step1.body.mfaToken, code: await h.codeFor('alice@example.com') })
      .expect(200);
    expect(step2.body.accessToken).toBeTruthy();
    expect(step2.headers['set-cookie'][0]).toMatch(/^refresh_token=/);
  });

  it('rejects forged or stale MFA tokens', async () => {
    const jwt = require('jsonwebtoken');
    const code = await h.codeFor('alice@example.com');
    const user = await User.findOne();
    // An access-token-shaped JWT must not be accepted as an MFA token.
    const forged = jwt.sign({ purpose: 'mfa' }, 'some-other-secret-value-0123456789abcdef', { subject: user.id });
    const res = await request(app).post('/api/auth/login/mfa').send({ mfaToken: forged, code }).expect(401);
    expect(res.body.code).toBe('MFA_EXPIRED');
    // Changing the password invalidates in-flight MFA tokens.
    const step1 = await request(app).post('/api/auth/login').send({ email: 'alice@example.com', password: h.PASSWORD });
    await User.updateOne({ _id: user._id }, { passwordChangedAt: new Date(Date.now() + 1000) });
    await request(app).post('/api/auth/login/mfa').send({ mfaToken: step1.body.mfaToken, code }).expect(401);
  });

  it('rejects a replayed TOTP code', async () => {
    const code = await h.codeFor('alice@example.com');
    const body = { email: 'alice@example.com', password: h.PASSWORD, code };
    await request(app).post('/api/auth/login').send(body).expect(200);
    await request(app).post('/api/auth/login').send(body).expect(401);
  });

  it('accepts each recovery code exactly once', async () => {
    await h.clear();
    const { body } = await h.register(app);
    const login = { email: 'alice@example.com', password: h.PASSWORD, code: body.recoveryCodes[0].toUpperCase() };
    const res = await request(app).post('/api/auth/login').send(login).expect(200);
    expect(res.body.usedRecoveryCode).toBe(true);
    expect(res.body.user.recoveryCodesRemaining).toBe(7);
    await request(app).post('/api/auth/login').send(login).expect(401);
  });

  it('locks the account after repeated failures', async () => {
    const body = { email: 'alice@example.com', password: 'wrong-password-1', code: '123456' };
    for (let i = 0; i < 5; i += 1) await request(app).post('/api/auth/login').send(body).expect(401);
    const good = { email: 'alice@example.com', password: h.PASSWORD, code: await h.codeFor('alice@example.com') };
    const res = await request(app).post('/api/auth/login').send(good).expect(423);
    expect(res.body).toMatchObject({ code: 'ACCOUNT_LOCKED' });
    expect(res.body.message).toMatch(/locked for 15 more minutes/);
  });

  it('records successful and failed attempts in activity', async () => {
    await request(app).post('/api/auth/login').send({ email: 'alice@example.com', password: 'nope-nope-nope', code: '123456' });
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'alice@example.com', password: h.PASSWORD, code: await h.codeFor('alice@example.com') });
    const activity = await request(app).get('/api/account/activity').set('Authorization', `Bearer ${res.body.accessToken}`).expect(200);
    expect(activity.body.map((e) => e.success)).toEqual([true, false]);
    expect(activity.body[1].reason).toBe('password');
  });
});

describe('sessions', () => {
  it('rotates refresh tokens and detects reuse', async () => {
    const { agent } = await h.signIn(app);
    const first = await agent.post('/api/auth/refresh').expect(200);
    const oldCookie = first.request.cookies; // cookie the agent sent
    expect(first.body.accessToken).toBeTruthy();
    // The agent now holds the rotated token; replaying the old one revokes the session.
    await request(app).post('/api/auth/refresh').set('Cookie', oldCookie).expect(401);
    await agent.post('/api/auth/refresh').expect(401);
    expect(await Session.countDocuments()).toBe(0);
  });

  it('rejects requests without a valid token', async () => {
    await request(app).get('/api/account/me').expect(401);
    await request(app).get('/api/account/me').set('Authorization', 'Bearer garbage').expect(401);
    await request(app).post('/api/auth/refresh').expect(401);
  });

  it('logout revokes the session and access token immediately', async () => {
    const { agent, token } = await h.signIn(app);
    await agent.get('/api/account/me').set('Authorization', `Bearer ${token}`).expect(200);
    await agent.post('/api/auth/logout').expect(204);
    await agent.get('/api/account/me').set('Authorization', `Bearer ${token}`).expect(401);
    await agent.post('/api/auth/refresh').expect(401);
  });

  it('lists devices and can sign out others', async () => {
    const a = await h.signIn(app);
    const b = request.agent(app);
    const loginB = await b
      .post('/api/auth/login')
      .send({ email: 'alice@example.com', password: h.PASSWORD, code: await h.codeFor('alice@example.com', 1) })
      .expect(200);
    const auth = { Authorization: `Bearer ${a.token}` };
    const list = await request(app).get('/api/account/sessions').set(auth).expect(200);
    expect(list.body).toHaveLength(2);
    expect(list.body.filter((s) => s.current)).toHaveLength(1);

    await request(app).delete('/api/account/sessions').set(auth).expect(200, { revoked: 1 });
    await request(app).get('/api/account/me').set('Authorization', `Bearer ${loginB.body.accessToken}`).expect(401);
    await request(app).get('/api/account/me').set(auth).expect(200);
  });

  it('revokes a single session by id', async () => {
    const { token } = await h.signIn(app);
    const auth = { Authorization: `Bearer ${token}` };
    const [s] = (await request(app).get('/api/account/sessions').set(auth)).body;
    await request(app).delete('/api/account/sessions/not-an-id').set(auth).expect(404);
    await request(app).delete(`/api/account/sessions/${s.id}`).set(auth).expect(204);
    await request(app).get('/api/account/me').set(auth).expect(401);
  });
});
