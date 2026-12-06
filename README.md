<div align="center">

<img src="client/public/favicon.svg" width="64" height="64" alt="SecureMERN logo" />

# SecureMERN

**Authentication done right, on the MERN stack.**

Two-step sign-in with authenticator-app 2FA, recovery codes, breached-password checks, device management,
brute-force protection and a security dashboard. It deploys free on Render with MongoDB Atlas.

[![CI](https://github.com/kmmehedihassan/SecureMERN/actions/workflows/ci.yml/badge.svg)](https://github.com/kmmehedihassan/SecureMERN/actions/workflows/ci.yml)
![Node 22](https://img.shields.io/badge/node-22-339933?logo=node.js&logoColor=white)
![React 19](https://img.shields.io/badge/react-19-61DAFB?logo=react&logoColor=black)
![Express 5](https://img.shields.io/badge/express-5-000000?logo=express)
![MongoDB](https://img.shields.io/badge/mongodb-8-47A248?logo=mongodb&logoColor=white)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue)](LICENSE)

**[🌐 Live demo: securemern.onrender.com](https://securemern.onrender.com)**<br />
<sub>Hosted on Render's free plan. The first visit after a quiet spell can take 30 to 50 seconds while it wakes up.</sub>

[![Deploy to Render](https://render.com/images/deploy-to-render-button.svg)](https://render.com/deploy?repo=https://github.com/kmmehedihassan/SecureMERN)

<img src="docs/screenshots/05-dashboard.png" alt="SecureMERN dashboard showing security score, sign-in activity chart, recent attempts and signed-in devices" width="900" />

</div>

---

## Contents

- [Screenshots](#screenshots)
- [Features](#features)
- [How sign-in works](#how-sign-in-works)
- [Deploy for free](#deploy-for-free-render--mongodb-atlas)
- [Run locally](#run-locally)
- [Tests & quality](#tests--quality)
- [API reference](#api-reference)
- [Project layout](#project-layout)
- [Security notes](#security-notes)
- [License](#license)

## Screenshots

> Every image below is produced by [`scripts/screenshots.js`](scripts/screenshots.js), an end-to-end run of the real app (Express, MongoDB and Chromium). Run `npm run screenshots` to regenerate them.

### Landing page

Visitors see what the app does before signing up. It comes in light and dark themes; use the toggle in the header or follow your system setting.

| Light | Dark |
| :---: | :---: |
| <img src="docs/screenshots/01-home.png" alt="Landing page in light mode with hero, call to action and feature cards" /> | <img src="docs/screenshots/16-home-dark.png" alt="Landing page in dark mode" /> |

### Sign-up wizard

Account details are entered first, with a live strength meter and checklist. Weak, common and breached passwords are rejected. Next you scan a QR code with your authenticator app and confirm the first code. Finally you save your recovery codes; the app won't continue until you confirm you've stored them.

| 1 · Account | 2 · Authenticator | 3 · Recovery codes |
| :---: | :---: | :---: |
| <img src="docs/screenshots/02-register.png" alt="Registration form with password strength meter" /> | <img src="docs/screenshots/03-register-authenticator.png" alt="QR code, setup key and six-box code input" /> | <img src="docs/screenshots/04-register-recovery-codes.png" alt="Recovery codes with download, copy and print buttons" /> |

### Two-step sign-in

Password first, then a 6-digit code typed into six separate boxes. Pasting or the phone's one-time-code autofill fills all six, and the form submits automatically. A recovery code can be used instead. After 5 failed attempts the account locks for 15 minutes.

| 1 · Password | 2 · Authenticator code | Lost your phone? Recovery code |
| :---: | :---: | :---: |
| <img src="docs/screenshots/13-login.png" alt="Sign-in form with email and password" /> | <img src="docs/screenshots/14-login-2fa-error.png" alt="Two-factor step showing an incorrect-code error" /> | <img src="docs/screenshots/17-login-recovery-code.png" alt="Signing in with a single-use recovery code" /> |

| Too many wrong attempts | Forgot password |
| :---: | :---: |
| <img src="docs/screenshots/15-account-locked.png" alt="Account locked for 15 minutes after repeated failures" /> | <img src="docs/screenshots/18-forgot-password.png" alt="Password reset email sent confirmation" /> |

The forgot-password page always gives the same answer, so it never reveals whether an email is registered. The reset link expires after 30 minutes, and a new password still needs your authenticator code to sign in.

### Dashboard

A security score with actionable checks, a 14-day chart of successful and failed sign-ins (hover a bar for details), recent attempts filterable to failures only, and every signed-in device.

| Light | Dark |
| :---: | :---: |
| <img src="docs/screenshots/05-dashboard.png" alt="Dashboard in light mode" /> | <img src="docs/screenshots/06-dashboard-dark.png" alt="Dashboard in dark mode" /> |

<img src="docs/screenshots/07-activity-tooltip.png" alt="Activity chart tooltip showing a day's successful and failed sign-ins" width="900" />

### Security settings

Change your password, move to a new authenticator, regenerate recovery codes, sign out devices or delete the account. Each section is reachable from a sidebar link. Destructive actions ask for confirmation.

| Settings | Switching authenticator | Signing out devices |
| :---: | :---: | :---: |
| <img src="docs/screenshots/08-security.png" alt="Security settings with password checklist" /> | <img src="docs/screenshots/10-rotate-authenticator.png" alt="Linking a new authenticator app" /> | <img src="docs/screenshots/09-sign-out-devices-dialog.png" alt="Confirmation dialog to sign out other devices" /> |

### Mobile

<p>
  <img src="docs/screenshots/11-mobile-dashboard.png" alt="Dashboard on a phone in dark mode" width="280" />
  &nbsp;&nbsp;
  <img src="docs/screenshots/12-mobile-menu.png" alt="Mobile navigation menu" width="280" />
</p>

## Features

### For users

| | |
| --- | --- |
| 🔐 **Two-step sign-in** | Password, then a code from any authenticator app (Google, Microsoft, Authy, 1Password, Bitwarden…). No SMS to intercept. |
| 🔢 **Six-box code input** | Auto-advances as you type, supports Backspace and arrow keys, fills from paste or iOS/Android autofill, and submits automatically. |
| 🛟 **Recovery codes** | Eight single-use codes you can download, copy or print. The dashboard warns when you're running low. |
| 🧭 **Guided setup** | A three-step wizard checks your authenticator works and that you saved your codes before letting you in. |
| 🛡️ **Security score** | Five checks (2FA, recovery codes, password age, device count, failed attempts) with direct links to fix anything flagged. |
| 📈 **Activity timeline** | A 14-day stacked chart and a filterable attempt log showing device and IP. |
| 💻 **Device management** | See where you're signed in, then sign out one device or every other device. Takes effect immediately. |
| 📱 **Safe authenticator switch** | The old authenticator keeps working until the new one is confirmed, so you can't lock yourself out. |
| ✉️ **Email alerts** *(with Brevo or SMTP)* | Sign-in from a new IP, password change, authenticator change, recovery-code use, password reset links. |
| 🌗 **Light / dark / system theme** | Remembered per browser and applied before the first paint, so there's no flash of the wrong theme. |
| ♿ **Accessible** | Skip link, labelled inputs, `aria-live` toasts, keyboard-friendly dialogs and tabs, and reduced-motion support. |

### Under the hood

| Area | Implementation |
| --- | --- |
| Passwords | bcrypt (cost 12). Minimum 10 characters. Common, repetitive and email-containing passwords are rejected. Checked against the [Have I Been Pwned](https://haveibeenpwned.com/API/v3#PwnedPasswords) range API with k-anonymity (only 5 hex characters of a SHA-1 hash are sent; the check is skipped if the API is unreachable). |
| 2FA | RFC 6238 TOTP (otplib) with ±30 s drift. **Replay protection** (a used time step is stored atomically). Secrets **encrypted at rest** with AES-256-GCM using an HKDF-derived key. |
| Recovery codes | 8 × 40-bit random codes, stored as SHA-256 hashes and removed atomically on use. |
| Sessions | 15-minute HS256 access JWT held **in memory only**. Opaque refresh token in an `httpOnly`, `SameSite=Strict`, `Secure` cookie scoped to `/api/auth`. **Rotated on every refresh**, with **reuse detection**: replaying a rotated token revokes the session. Every request checks the session still exists, so revocation is instant. |
| MFA token | Step 1 issues a 5-minute JWT with its own audience. It is tied to the current password and invalidated if the password changes. |
| Brute force | Per-IP limits on auth routes (20 per 15 min) and sensitive actions (10 per 15 min). Account lockout after 5 failures. Constant-time handling of unknown emails. The same error for a wrong password and an unknown email. |
| HTTP | Helmet with a strict CSP (no inline scripts), HSTS, `frame-ancestors 'none'`, gzip compression, 10 KB body limit, `Cache-Control: no-store` on the API, immutable caching of hashed assets. |
| Frontend | React 19 and React Router 7. Each page is loaded on demand (≈93 KB gzipped initial JS). Tailwind CSS 4, Lucide icons, an error boundary, a fetch wrapper that refreshes the token once on 401. |
| Data hygiene | Login history expires after 90 days (TTL index). Sessions expire automatically. Deleting the account erases all user data. |

## How sign-in works

```mermaid
sequenceDiagram
    participant B as Browser
    participant A as API
    participant D as MongoDB
    B->>A: POST /auth/login {email, password}
    A->>D: find user, bcrypt compare, lockout check
    A-->>B: {mfaRequired, mfaToken (5 min)}
    B->>A: POST /auth/login/mfa {mfaToken, code}
    A->>D: verify TOTP / recovery code atomically (no replay)
    A->>D: create Session {sha256(refreshToken)}
    A-->>B: {accessToken (15 min)} + Set-Cookie refresh_token (httpOnly)
    Note over B: access token kept in memory only
    B->>A: POST /auth/refresh (cookie)
    A->>D: rotate token hash, keep previous for reuse detection
    A-->>B: new accessToken + new cookie
```

## Deploy for free (Render + MongoDB Atlas)

Hosting costs **$0** and no credit card is needed. The app runs as **one web service** that serves the API and the React app from the same address (so no CORS setup, and strict same-site cookies work), backed by a free MongoDB database. It takes about 10 minutes.

### Step 1 · Create the free database (MongoDB Atlas)

1. Sign up at <https://www.mongodb.com/cloud/atlas/register> (Google sign-in works).
2. Create a cluster and choose the **Free** (M0) tier, provider **AWS**, region **Singapore (ap-southeast-1)**. The app runs in Render's Singapore region, so keeping them together keeps sign-in fast. Mumbai also works well. Untick **Preload sample dataset**: it fills most of the 512 MB free storage.
3. When asked to **create a database user**, choose a username and click **Autogenerate Secure Password**. Copy the password somewhere safe.
4. Under **Network Access → Add IP Address**, choose **Allow access from anywhere** (`0.0.0.0/0`) and confirm. Render's free tier has no fixed IP address; the database is still protected by your username and password.
5. Click **Connect → Drivers** and copy the connection string. Replace `<db_password>` with your password, and add the database name `securemern` after `.net/`:

   ```
   mongodb+srv://myuser:MyPassword123@cluster0.abcde.mongodb.net/securemern?retryWrites=true&w=majority
   ```

   If your password contains `@`, `:`, `/` or `#`, it must be URL-encoded. Autogenerated passwords don't contain these characters.

### Step 2 · Deploy the app (Render)

1. Click the button:

   [![Deploy to Render](https://render.com/images/deploy-to-render-button.svg)](https://render.com/deploy?repo=https://github.com/kmmehedihassan/SecureMERN)

2. Sign in to Render with GitHub.
3. Give the blueprint a name and paste your connection string into **`MONGO_URI`**. That's the only value you need to enter: `JWT_SECRET` and `ENCRYPTION_KEY` are generated automatically and securely.
4. Click **Deploy Blueprint**. The first build takes 2–4 minutes. When it says **Live**, open the URL shown, something like `https://securemern-xxxx.onrender.com`.
5. Create an account and scan the QR code with your authenticator app. 🎉

Each push to `main` redeploys automatically.

> [!IMPORTANT]
> **Back up `ENCRYPTION_KEY`** (Render → your service → Environment). It encrypts every user's 2FA secret. If it's lost or changed, everyone must set up 2FA again.

> [!NOTE]
> Free Render services **sleep after 15 minutes without visitors**. The next visit wakes them up, which takes about 30–60 seconds. To keep the app awake, a free monitor such as [UptimeRobot](https://uptimerobot.com) can ping `https://<your-app>.onrender.com/api/health` every 5 minutes. The free plan includes 750 instance hours a month, enough for one always-on service.

#### Troubleshooting

| Symptom in Render's **Logs** | Fix |
| --- | --- |
| `Failed to start: ... bad auth` / `authentication failed` | Wrong username or password in `MONGO_URI`. |
| `Failed to start: ... Server selection timed out` | Atlas **Network Access** doesn't allow `0.0.0.0/0` yet (it can take a minute to apply). |
| `JWT_SECRET must be set ...` | The service wasn't created from the blueprint. Add `JWT_SECRET` and `ENCRYPTION_KEY` (any random 32+ character strings) under **Environment**. |

#### Optional: email (password reset and security alerts)

Render's free plan [blocks outbound SMTP ports](https://render.com/changelog/free-web-services-will-no-longer-allow-outbound-traffic-to-smtp-ports), so the app sends mail over [Brevo](https://www.brevo.com)'s HTTPS API instead (free, 300 emails a day, no card or domain needed):

1. Sign up at Brevo. Under **Senders, Domains & Dedicated IPs → Senders**, add and verify the address you'll send from (a Gmail address is fine).
2. Under **SMTP & API → API Keys**, create an API key (starts with `xkeysib-`).
3. In Render → **Environment**, add `BREVO_API_KEY` (the key) and `MAIL_FROM` (the verified address), then save. The service restarts automatically.

The **Forgot password?** link appears once email is configured. On hosts that allow SMTP you can set `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS` and `SMTP_FROM` instead; Brevo wins if both are set.

#### Other free hosts

The [`Dockerfile`](Dockerfile) builds one image serving everything on port 8080, for Koyeb, Fly.io, Google Cloud Run or similar hosts. Set `NODE_ENV=production`, `MONGO_URI`, `JWT_SECRET` and `ENCRYPTION_KEY` there.

## Run locally

Requires **Node 22+** and MongoDB: local, `docker run -p 27017:27017 mongo:8`, or an Atlas URI.

```bash
npm run install:all
```

```bash
cp server/.env.example server/.env
```

```bash
npm run dev:server    # API on http://localhost:5002
```

```bash
npm run dev:client    # UI on http://localhost:5173 (proxies /api to the server)
```

In development, unset secrets are replaced with random values, so sessions reset when the server restarts. Without an email provider, emails (including password-reset links) are printed to the server console.

To try the production build locally, run `npm run build`, then start with `NODE_ENV=production JWT_SECRET=<32+ chars> ENCRYPTION_KEY=<32+ chars> npm start` and open <http://localhost:5002>.

## Tests & quality

```bash
npm test               # server: 39 integration tests; client: 9 component tests
```

```bash
npm run lint
```

```bash
npm run screenshots    # full end-to-end walkthrough in Chromium + regenerates docs/screenshots
```

| Suite | Tooling | Covers |
| --- | --- | --- |
| Server | `node:test`, supertest, mongodb-memory-server | Registration rules, two-step login, MFA-token forgery, TOTP replay, recovery codes, lockout, rate limiting, refresh rotation and reuse detection, session revocation, password change and reset, authenticator rotation, account deletion, AES-GCM tamper detection, breached-password check. About 95 % line coverage. |
| Client | Vitest, Testing Library, jsdom | Routing guards, the two-step sign-in flow (incl. paste-to-submit), recovery-code toggle, registration validation, code-input keyboard behaviour, theme persistence. |
| End-to-end | Playwright, real server, in-memory MongoDB | Sign-up wizard, first code, dashboard with seeded data, revoking devices, authenticator rotation, mobile layout (no horizontal overflow), sign-out, wrong code, lockout. Fails if the page throws any error. |

[GitHub Actions](.github/workflows/ci.yml) runs lint, tests with coverage, the production build and `npm audit` on every push and pull request.

`scripts/cred_stuff.py` simulates a credential-stuffing attack against **your own local instance**, so you can watch rate limiting (429) and lockout (423) kick in.

## API reference

All responses are JSON. Authenticated routes need `Authorization: Bearer <accessToken>`.

| Method & path | Body | Response / notes |
| --- | --- | --- |
| `GET /api/health` | | `{ status, db, features: { passwordReset, emailAlerts } }` |
| `POST /api/auth/register` | `email, password` | `201 { twoFAUri, secret, recoveryCodes[] }` |
| `POST /api/auth/login` | `email, password` | `{ mfaRequired: true, mfaToken, expiresIn }`. Also accepts `code` to finish in one request (handy for scripts). |
| `POST /api/auth/login/mfa` | `mfaToken, code` | `{ accessToken, expiresIn, user, usedRecoveryCode }` + refresh cookie. `code` is a TOTP or recovery code. |
| `POST /api/auth/refresh` | | Rotates the cookie → `{ accessToken, expiresIn, user }` |
| `POST /api/auth/logout` | | Revokes this device's session |
| `POST /api/auth/forgot-password` | `email` | Always 200 |
| `POST /api/auth/reset-password` | `token, password` | Signs out every device |
| `GET /api/account/me` | | Profile |
| `GET /api/account/activity?limit=50` | | Recent sign-in attempts (max 100) |
| `GET /api/account/sessions` | | Signed-in devices (`current: true` marks this one) |
| `DELETE /api/account/sessions/:id` | | Revoke one device |
| `DELETE /api/account/sessions` | | Revoke all other devices → `{ revoked }` |
| `POST /api/account/password` | `currentPassword, newPassword` | Signs out other devices |
| `POST /api/account/2fa/setup` | `password` | Starts authenticator rotation (pending for 10 min) |
| `POST /api/account/2fa/confirm` | `code` | Activates it → new `recoveryCodes[]` |
| `POST /api/account/recovery-codes` | `password` | Regenerates recovery codes |
| `DELETE /api/account` | `password` | Deletes the account and all its data |

Error responses look like `{ message, code?, errors?: [{ field, message }] }`. Stable `code` values: `INVALID_CREDENTIALS`, `INVALID_CODE`, `MFA_EXPIRED`, `ACCOUNT_LOCKED`, `TOKEN_EXPIRED`, `TOKEN_INVALID`, `SESSION_REVOKED`.

## Project layout

```
server/                 Express 5 API (Node 22, CommonJS)
  src/app.js            app factory: security middleware, routes, static client
  src/server.js         DB connection, index sync, graceful shutdown
  src/config.js         validated environment configuration
  src/routes/           auth.js (public) · account.js (authenticated)
  src/models/           User · Session · LoginEvent
  src/utils/            crypto · totp · sessions · pwned · notify · mailer
  tests/                node:test integration tests
client/                 React 19 + React Router 7 + Tailwind CSS 4 (Vite)
  src/pages/            Home · Login · Register · Dashboard · Security · Forgot/ResetPassword
  src/components/       OtpInput · ActivityChart · SecurityChecklist · SessionList · …
  src/lib/              api client · auth context · toasts · theme
scripts/screenshots.js  end-to-end walkthrough + README screenshots
render.yaml             free Render deployment
Dockerfile              portable single-image deployment
```

## Security notes

- An earlier version of this repository committed `server/.env` containing real secrets. Treat those values as compromised and never reuse them. Git history still contains them; rewrite it (for example with `git filter-repo`) if the repository is public.
- Registration returns `409` for an existing email, a small enumeration risk accepted for clearer UX. Sign-in, password reset and response timing don't reveal whether an account exists.
- Like most major providers, step 2 of sign-in only happens after a correct password, so a wrong code tells an attacker the password was right. Lockout and rate limits bound the impact, and the attempt is logged on the dashboard and emailed to the user (if email is configured).
- If you host the client on a different domain from the API, set `CORS_ORIGINS` to that origin and `COOKIE_SAMESITE=none` (HTTPS required). The single-origin default is safer.

## License

[MIT](LICENSE) © 2026 Mehedi
