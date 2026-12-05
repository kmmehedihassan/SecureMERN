/**
 * End-to-end walkthrough that also produces the README screenshots.
 *
 *   npm run build                      # builds client/dist
 *   npm ci --prefix server             # dev deps (mongodb-memory-server)
 *   node scripts/screenshots.js        # needs Playwright + Chromium installed
 *
 * Starts the real server against an in-memory MongoDB, drives Chromium through
 * sign-up → 2FA → dashboard → security settings, asserting along the way, and
 * writes PNGs to docs/screenshots/.
 */
const path = require('node:path');
const fs = require('node:fs');
const { createRequire } = require('node:module');

const ROOT = path.join(__dirname, '..');
const OUT = path.join(ROOT, 'docs', 'screenshots');
const serverRequire = createRequire(path.join(ROOT, 'server', 'package.json'));
const { chromium } = require('playwright');

const EMAIL = 'ada@example.com';
const PASSWORD = 'violet-Harbor-lantern-42';
const PORT = 5199;
const BASE = `http://localhost:${PORT}`;

const UAS = {
  mac: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 14_5) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Safari/605.1.15',
  iphone: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1',
  windows: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36 Edg/131.0.0.0',
  bot: 'python-requests/2.32.3',
};

function assert(cond, msg) {
  if (!cond) throw new Error(`Assertion failed: ${msg}`);
}

async function startServer() {
  const { MongoMemoryServer } = serverRequire('mongodb-memory-server');
  const mongo = await MongoMemoryServer.create();
  Object.assign(process.env, {
    NODE_ENV: 'production',
    MONGO_URI: mongo.getUri('securemern'),
    JWT_SECRET: 'screenshot-jwt-secret-0123456789abcdef0123',
    ENCRYPTION_KEY: 'screenshot-enc-secret-0123456789abcdef0123',
    PWNED_CHECK: 'false',
    TRUST_PROXY: '0',
  });
  const mongoose = serverRequire('mongoose');
  await mongoose.connect(process.env.MONGO_URI);
  const { createApp } = require(path.join(ROOT, 'server/src/app'));
  const server = await new Promise((resolve) => { const s = createApp().listen(PORT, () => resolve(s)); });
  return { mongo, mongoose, server };
}

/** Realistic history so the dashboard has something to show. */
async function seed(mongoose) {
  const User = require(path.join(ROOT, 'server/src/models/User'));
  const LoginEvent = require(path.join(ROOT, 'server/src/models/LoginEvent'));
  const Session = require(path.join(ROOT, 'server/src/models/Session'));
  const user = await User.findOne({ email: EMAIL });
  const day = 86400000;
  const events = [];
  const pattern = [2, 1, 0, 3, 1, 2, 0, 1, 2, 1, 0, 2, 1]; // successes per day, oldest first
  pattern.forEach((n, i) => {
    const daysAgo = 13 - i;
    for (let k = 0; k < n; k += 1) {
      events.push({ success: true, method: 'totp', ip: k % 2 ? '198.51.100.24' : '203.0.113.7', userAgent: k % 2 ? UAS.iphone : UAS.mac, at: new Date(Date.now() - daysAgo * day - (k + 2) * 3600000) });
    }
  });
  const failures = [[9, 'password', UAS.bot, '192.0.2.81'], [9, 'password', UAS.bot, '192.0.2.81'], [5, '2fa', UAS.windows, '192.0.2.144'], [2, 'password', UAS.bot, '192.0.2.81']];
  for (const [daysAgo, reason, ua, ip] of failures) events.push({ success: false, reason, ip, userAgent: ua, at: new Date(Date.now() - daysAgo * day - 5 * 3600000) });
  await LoginEvent.insertMany(events.map((e) => ({ ...e, user: user._id })));
  const crypto = require('node:crypto');
  await Session.insertMany([
    { ua: UAS.iphone, ip: '198.51.100.24', ago: 0.2 },
    { ua: UAS.mac, ip: '203.0.113.7', ago: 26 },
  ].map(({ ua, ip, ago }) => ({
    user: user._id, tokenHash: crypto.randomBytes(32).toString('hex'), ip, userAgent: ua,
    createdAt: new Date(Date.now() - 3 * day), lastUsedAt: new Date(Date.now() - ago * 3600000), expiresAt: new Date(Date.now() + 5 * day),
  })));
  void mongoose;
}

async function main() {
  assert(fs.existsSync(path.join(ROOT, 'client/dist/index.html')), 'run `npm run build` first');
  fs.mkdirSync(OUT, { recursive: true });
  const { mongo, mongoose, server } = await startServer();
  const { generateSync } = serverRequire('otplib');
  const browser = await chromium.launch();
  const errors = [];
  const shot = async (page, name, opts = {}) => {
    await page.waitForTimeout(450); // let fade-in animations finish
    await page.screenshot({ path: path.join(OUT, `${name}.png`), ...opts });
    console.log(`  ✓ ${name}.png`);
  };
  const newContext = (opts = {}) => browser.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2, colorScheme: 'light', ...opts });
  const watch = (page) => page.on('pageerror', (e) => errors.push(e.message));

  try {
    // ── Landing ────────────────────────────────────────────────────────────
    let ctx = await newContext();
    let page = await ctx.newPage();
    watch(page);
    await page.goto(BASE);
    await page.getByRole('heading', { name: /Authentication done right/ }).waitFor();
    await shot(page, '01-home');
    await page.emulateMedia({ colorScheme: 'dark' });
    await shot(page, '16-home-dark');
    await page.emulateMedia({ colorScheme: 'light' });

    // ── Registration wizard ────────────────────────────────────────────────
    await page.getByRole('link', { name: /Create a free account/ }).click();
    await page.getByLabel('Email').fill(EMAIL);
    await page.getByLabel('Password', { exact: true }).fill(PASSWORD);
    await page.getByLabel('Confirm password').fill(PASSWORD);
    await shot(page, '02-register');
    await page.getByRole('button', { name: /Continue/ }).click();
    await page.getByRole('heading', { name: 'Link your authenticator app' }).waitFor();
    const secret = (await page.getByLabel('Setup key', { exact: true }).innerText()).replace(/\s/g, '');
    await page.getByLabel('Digit 1 of 6').pressSequentially(generateSync({ secret }).slice(0, 3));
    await shot(page, '03-register-authenticator');
    await page.getByLabel('Digit 4 of 6').pressSequentially(generateSync({ secret }).slice(3));
    await page.getByRole('heading', { name: 'Save your recovery codes' }).waitFor();
    await shot(page, '04-register-recovery-codes');
    await page.getByLabel(/I've saved my recovery codes/).check();
    await page.getByRole('button', { name: /Go to my dashboard/ }).click();
    await page.getByRole('heading', { name: /Good (morning|afternoon|evening)/ }).waitFor();
    console.log('  ✓ registration + first 2FA verification');

    // ── Dashboard (seeded) ─────────────────────────────────────────────────
    await seed(mongoose);
    await page.reload();
    await page.getByText('Sign-in activity').waitFor();
    await page.getByText(/checks passed/).waitFor();
    assert(await page.getByText('Your devices').isVisible(), 'devices card');
    await shot(page, '05-dashboard', { fullPage: true });

    await page.emulateMedia({ colorScheme: 'dark' });
    await shot(page, '06-dashboard-dark', { fullPage: true });
    await page.emulateMedia({ colorScheme: 'light' });

    // Hover tooltip on the chart
    await page.getByRole('listitem', { name: /3 successful/ }).first().hover();
    await shot(page, '07-activity-tooltip', { clip: { x: 0, y: 200, width: 1280, height: 520 } });

    // ── Security settings ──────────────────────────────────────────────────
    await page.getByRole('link', { name: 'Security', exact: true }).click();
    await page.getByRole('heading', { name: 'Security settings' }).waitFor();
    await page.getByLabel('New password', { exact: true }).fill('short');
    await shot(page, '08-security');

    await page.getByRole('link', { name: 'Devices' }).click();
    await page.getByRole('button', { name: 'Sign out all other devices' }).click();
    await page.getByRole('dialog').waitFor();
    await shot(page, '09-sign-out-devices-dialog');
    await page.getByRole('button', { name: 'Sign them out' }).click();
    await page.getByText('Signed out 2 devices').waitFor();
    console.log('  ✓ revoke other sessions');

    await page.getByRole('link', { name: 'Authenticator app' }).click();
    await page.getByLabel('Confirm your password to continue').fill(PASSWORD);
    await page.getByRole('button', { name: 'Link a new authenticator' }).click();
    await page.getByText('Code from the new authenticator').waitFor();
    await page.locator('#authenticator').scrollIntoViewIfNeeded();
    await shot(page, '10-rotate-authenticator');

    // ── Mobile (reuse the same session, sequentially) ──────────────────────
    const state = await ctx.storageState();
    await ctx.close();
    ctx = await browser.newContext({ storageState: state, viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, colorScheme: 'dark', isMobile: true, hasTouch: true });
    page = await ctx.newPage();
    watch(page);
    await page.goto(`${BASE}/dashboard`);
    await page.getByText(/checks passed/).waitFor();
    assert(!(await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)), 'no horizontal overflow on mobile');
    await shot(page, '11-mobile-dashboard');
    await page.getByRole('button', { name: 'Open menu' }).click();
    await shot(page, '12-mobile-menu');
    await page.getByRole('button', { name: 'Sign out' }).click();
    await page.getByRole('heading', { name: 'Welcome back' }).waitFor();
    await ctx.close();
    console.log('  ✓ mobile + sign out');

    // ── Two-step sign-in ───────────────────────────────────────────────────
    ctx = await newContext();
    page = await ctx.newPage();
    watch(page);
    await page.goto(`${BASE}/login`);
    await page.getByLabel('Email').fill(EMAIL);
    await page.getByLabel('Password', { exact: true }).fill(PASSWORD);
    await shot(page, '13-login');
    await page.getByRole('button', { name: 'Continue' }).click();
    await page.getByRole('heading', { name: 'Two-factor authentication' }).waitFor();
    await page.getByRole('button', { name: /Use a recovery code/ }).click();
    await page.getByLabel('Recovery code').fill('a1b2c-');
    await shot(page, '17-login-recovery-code');
    await page.getByRole('button', { name: /Use your authenticator app instead/ }).click();
    await page.getByLabel('Digit 1 of 6').pressSequentially('000000');
    await page.getByText('That code is incorrect').waitFor();
    await shot(page, '14-login-2fa-error');

    // Lockout after repeated failures
    for (let i = 0; i < 5; i += 1) {
      const response = page.waitForResponse('**/api/auth/login/mfa');
      await page.getByLabel('Digit 1 of 6').pressSequentially('000000');
      await response;
    }
    await page.getByText(/locked for 15 more minutes/).waitFor();
    await shot(page, '15-account-locked');
    console.log('  ✓ account lockout');

    // Password reset request (page is reachable even without SMTP configured)
    await page.goto(`${BASE}/forgot-password`);
    await page.getByLabel('Email').fill(EMAIL);
    await page.getByRole('button', { name: 'Send reset link' }).click();
    await page.getByRole('heading', { name: 'Check your inbox' }).waitFor();
    await shot(page, '18-forgot-password');
    console.log('  ✓ forgot password');
    await ctx.close();

    assert(errors.length === 0, `no page errors (got: ${errors.join('; ')})`);
    console.log(`\nAll checks passed. Screenshots in ${path.relative(process.cwd(), OUT)}/`);
  } finally {
    await browser.close();
    server.close();
    await mongoose.disconnect();
    await mongo.stop();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
