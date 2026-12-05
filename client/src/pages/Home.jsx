import { Link } from 'react-router';
import {
  Activity, ArrowRight, Fingerprint, KeyRound, LifeBuoy, Lock, MonitorSmartphone, RefreshCw, ShieldCheck, Smartphone, UserPlus,
} from 'lucide-react';
import { usePageTitle } from '../lib/usePageTitle';

const FEATURES = [
  [Smartphone, 'Authenticator-app 2FA', 'Time-based one-time codes from any authenticator app. No SMS to intercept, and codes can never be replayed.'],
  [LifeBuoy, 'Recovery codes', 'Eight single-use backup codes so a lost phone never means a lost account.'],
  [MonitorSmartphone, 'Device management', 'See every signed-in device and sign any of them out instantly.'],
  [Activity, 'Sign-in activity', 'A 14-day timeline of successful and failed attempts, with device and IP.'],
  [Fingerprint, 'Breached-password check', 'New passwords are checked against known breaches using k-anonymity, so your password never leaves the server.'],
  [RefreshCw, 'Rotating sessions', 'Short-lived tokens held in memory, with refresh tokens that rotate and detect theft.'],
];

const STEPS = [
  [UserPlus, 'Create an account', 'Choose a strong password. Weak and breached ones are rejected.'],
  [KeyRound, 'Link your authenticator', 'Scan a QR code and save your recovery codes.'],
  [ShieldCheck, 'Sign in securely', 'Password plus a 6-digit code, every time.'],
];

export default function Home() {
  usePageTitle();
  return (
    <main id="main">
      <section className="relative overflow-hidden">
        <div className="pointer-events-none absolute inset-x-0 -top-40 -z-10 flex justify-center blur-3xl" aria-hidden="true">
          <div className="aspect-[1.6] w-[60rem] bg-gradient-to-tr from-indigo-300 via-violet-300 to-sky-200 opacity-40 dark:from-indigo-900 dark:via-violet-900 dark:to-sky-900" style={{ clipPath: 'polygon(25% 0, 100% 20%, 80% 100%, 0 70%)' }} />
        </div>
        <div className="mx-auto max-w-4xl px-4 pt-20 pb-16 text-center sm:pt-28">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-200 bg-white/70 px-3 py-1 text-xs font-medium text-indigo-700 dark:border-indigo-900 dark:bg-indigo-950/50 dark:text-indigo-300">
            <Lock className="h-3.5 w-3.5" /> Open source · MongoDB · Express · React · Node
          </span>
          <h1 className="mt-6 text-4xl font-extrabold tracking-tight text-balance text-slate-900 sm:text-6xl dark:text-white">
            Authentication done <span className="bg-gradient-to-r from-indigo-600 to-violet-600 bg-clip-text text-transparent dark:from-indigo-400 dark:to-violet-400">right</span>
          </h1>
          <p className="mx-auto mt-5 max-w-2xl text-lg text-pretty text-slate-600 dark:text-slate-400">
            SecureMERN shows how to protect accounts with two-factor authentication, recovery codes, device management and
            brute-force defences, all in a clean, accessible interface.
          </p>
          <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
            <Link to="/register" className="btn-primary px-6 py-3 text-base">Create a free account <ArrowRight className="h-4 w-4" /></Link>
            <Link to="/login" className="btn-secondary px-6 py-3 text-base">Sign in</Link>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 pb-20" aria-labelledby="features">
        <h2 id="features" className="sr-only">Features</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map(([Icon, title, text]) => (
            <div key={title} className="card transition hover:-translate-y-0.5 hover:shadow-md">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950 dark:text-indigo-400">
                <Icon className="h-5 w-5" aria-hidden="true" />
              </div>
              <h3 className="mt-4 font-semibold text-slate-900 dark:text-white">{title}</h3>
              <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">{text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="border-y border-slate-200 bg-white py-16 dark:border-slate-800 dark:bg-slate-900/50" aria-labelledby="how">
        <div className="mx-auto max-w-5xl px-4">
          <h2 id="how" className="text-center text-2xl font-bold tracking-tight text-slate-900 dark:text-white">Up and running in a minute</h2>
          <ol className="mt-10 grid gap-8 sm:grid-cols-3">
            {STEPS.map(([Icon, title, text], i) => (
              <li key={title} className="text-center">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-gradient-to-br from-indigo-500 to-violet-500 text-white shadow-lg shadow-indigo-500/20">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </div>
                <p className="mt-4 text-xs font-semibold tracking-wide text-indigo-600 uppercase dark:text-indigo-400">Step {i + 1}</p>
                <h3 className="mt-1 font-semibold text-slate-900 dark:text-white">{title}</h3>
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">{text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="mx-auto max-w-3xl px-4 py-20 text-center">
        <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">Ready to see it in action?</h2>
        <p className="mt-2 text-slate-600 dark:text-slate-400">It's free. All you need is an authenticator app on your phone.</p>
        <Link to="/register" className="btn-primary mt-6 px-6 py-3 text-base">Get started <ArrowRight className="h-4 w-4" /></Link>
      </section>
    </main>
  );
}
