# SecureMERN

A MERN (MongoDB · Express · React · Node) authentication app that shows how to do login security properly: password + authenticator-app two-factor authentication, single-use recovery codes, rotating refresh sessions, device management and a sign-in activity dashboard.

The whole thing deploys as **one free web service** (Render) backed by a **free MongoDB Atlas cluster**.

## Features

| Area | What you get |
| --- | --- |
| Sign-up | Email + password (10–128 chars, common/repetitive passwords rejected), live strength meter, TOTP QR code, 8 recovery codes, first code verified before entering the app |
| Sign-in | Password **and** 6-digit TOTP (or a recovery code). One generic error for every failure, so attackers can't tell which factor was wrong |
| Brute-force defence | Per-IP rate limits on auth routes, account lockout after 5 failures (15 min), constant-time response for unknown emails, TOTP replay protection |
| Sessions | 15-minute access JWT kept in memory only. Opaque refresh token in an `httpOnly`, `SameSite=Strict` cookie scoped to `/api/auth`. Rotated on every use, stolen-token reuse detected, revocation takes effect immediately |
| Dashboard | 14-day success/failure chart, recent attempts with device/IP, list of signed-in devices with "revoke" / "sign out everywhere" |
| Security settings | Change password (signs out other devices), move to a new authenticator (two-step, so you can't lock yourself out), regenerate recovery codes, delete account and all data |
| Password reset | Emailed one-time link (hashed, 30 min). Turns on automatically when SMTP is configured |
| Data at rest | bcrypt (cost 12) passwords, TOTP secrets encrypted with AES-256-GCM, refresh/reset tokens and recovery codes stored only as SHA-256 hashes, login history auto-expires after 90 days |
| HTTP hardening | Helmet with a strict CSP, HSTS, `frame-ancestors 'none'`, 10 KB body limit, `Cache-Control: no-store` on the API, `x-powered-by` removed |

## Deploy for free (Render + MongoDB Atlas)

The two services below have permanent free tiers; neither requires a credit card at the time of writing.

### 1. Create the database (MongoDB Atlas M0)

1. Sign up at <https://www.mongodb.com/cloud/atlas/register> and create a **free M0** cluster.
2. **Database Access** → add a database user with a strong password.
3. **Network Access** → add `0.0.0.0/0`. Render's free tier has no static outbound IPs, so this is required. Access is still protected by the user/password.
4. **Connect → Drivers** → copy the connection string and add a database name, for example
   `mongodb+srv://USER:PASS@cluster0.xxxxx.mongodb.net/securemern?retryWrites=true&w=majority`

### 2. Deploy the app (Render free web service)

1. Push this repository to GitHub.
2. In Render, choose **New → Blueprint**, then pick the repository. Render reads [`render.yaml`](render.yaml).
3. Paste your Atlas URI into `MONGO_URI`. `JWT_SECRET` and `ENCRYPTION_KEY` are generated for you. Leave the SMTP fields empty unless you want password-reset emails.
4. Click **Apply**. The first build takes about 2 minutes. Your app is then live at `https://securemern-xxxx.onrender.com`.

> **Back up `ENCRYPTION_KEY`** (Render → Environment). If it changes, stored 2FA secrets can't be decrypted and every user would need to re-enrol.
>
> Free Render services sleep after 15 minutes without traffic, so the first request afterwards takes about 30–50 s.

**Optional password-reset email:** set `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS` and `SMTP_FROM`. Any SMTP provider works, for example Brevo's free plan (300 emails a day) or a Gmail app password. The "Forgot password?" link appears only when SMTP is configured.

**Other hosts:** the included [`Dockerfile`](Dockerfile) builds one image that serves both the API and the UI on port 8080. Use it on any container host (Koyeb, Fly.io, Railway, Cloud Run). Set the same environment variables there.

## Run locally

Requires Node 22+ and a MongoDB instance: local, Docker (`docker run -p 27017:27017 mongo:8`) or an Atlas URI.

```bash
npm run install:all
```

```bash
cp server/.env.example server/.env   # then edit MONGO_URI if needed
```

```bash
npm run dev:server    # API on http://localhost:5002
```

```bash
npm run dev:client    # UI on http://localhost:5173 (proxies /api to the server)
```

In development, unset secrets are replaced with random values, so sessions reset when the server restarts. With no SMTP configured, password-reset links are printed to the server console.

To test the production build locally, run `npm run build && NODE_ENV=production JWT_SECRET=... ENCRYPTION_KEY=... npm start` and open <http://localhost:5002>.

## Tests & quality

```bash
npm test     # server: 34 integration tests on an in-memory MongoDB; client: Vitest + Testing Library
```

```bash
npm run lint
```

GitHub Actions ([`.github/workflows/ci.yml`](.github/workflows/ci.yml)) runs lint, tests with coverage, the production build and `npm audit` on every push and pull request.

`scripts/cred_stuff.py` simulates a credential-stuffing attack against **your own local instance**, so you can watch the rate limiter (429) and account lockout (423) take effect.

## API

All responses are JSON. Authenticated routes need `Authorization: Bearer <accessToken>`.

| Method & path | Body | Notes |
| --- | --- | --- |
| `GET /api/health` | | `{ status, db, features: { passwordReset } }` |
| `POST /api/auth/register` | `email, password` | `201 { twoFAUri, secret, recoveryCodes[] }` |
| `POST /api/auth/login` | `email, password, code` | `code` = TOTP or recovery code → `{ accessToken, expiresIn, user }` + refresh cookie |
| `POST /api/auth/refresh` | | Rotates the refresh cookie → `{ accessToken, expiresIn, user }` |
| `POST /api/auth/logout` | | Revokes this device's session |
| `POST /api/auth/forgot-password` | `email` | Always 200 |
| `POST /api/auth/reset-password` | `token, password` | Signs out every device |
| `GET /api/account/me` | | Profile |
| `GET /api/account/activity?limit=50` | | Recent sign-in attempts |
| `GET /api/account/sessions` | | Signed-in devices (`current: true` marks this one) |
| `DELETE /api/account/sessions/:id` | | Revoke one device |
| `DELETE /api/account/sessions` | | Revoke all other devices |
| `POST /api/account/password` | `currentPassword, newPassword` | |
| `POST /api/account/2fa/setup` | `password` | Starts authenticator rotation (pending for 10 min) |
| `POST /api/account/2fa/confirm` | `code` | Activates the new authenticator → new recovery codes |
| `POST /api/account/recovery-codes` | `password` | Regenerates recovery codes |
| `DELETE /api/account` | `password` | Deletes the account and all its data |

## Project layout

```
server/            Express 5 API (CommonJS, Node 22)
  src/app.js       app factory: security middleware, routes, static client
  src/server.js    DB connection, graceful shutdown
  src/config.js    validated environment configuration
  src/routes/      auth.js (public), account.js (authenticated)
  src/models/      User, Session, LoginEvent
  src/utils/       crypto (AES-GCM, hashing), totp, sessions, mailer
  tests/           node:test + supertest + mongodb-memory-server
client/            React 19 + React Router 7 + Tailwind CSS 4, built with Vite
  src/lib/         api client (in-memory token, auto-refresh), auth context
  src/pages/       Login, Register, Dashboard, Security, Forgot/ResetPassword
render.yaml        free Render deployment
Dockerfile         portable single-image deployment
```

## Security notes

- An earlier version of this repository committed `server/.env` containing a JWT secret, a refresh secret and an encryption key. Treat those values as compromised and never reuse them; anyone deploying should generate fresh secrets. Git history still contains them, so consider rewriting history (for example with `git filter-repo`) if the repository is public.
- Registration returns `409` for an email that already exists. This trades a small enumeration risk for clear UX; login, forgot-password and timing do not reveal whether an account exists.
- If you host the client on a different domain from the API, set `CORS_ORIGINS` to that origin and `COOKIE_SAMESITE=none` (requires HTTPS). The single-origin setup is safer and is the default.
