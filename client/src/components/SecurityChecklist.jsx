import { Link } from 'react-router';
import { CheckCircle2, CircleAlert } from 'lucide-react';

const YEAR = 365 * 86400000;

/** Derives a simple 0–100 security score from account state. */
export function securityItems({ user, sessions = [], failedWeek = 0, now }) {
  return [
    { ok: true, title: 'Two-factor authentication', detail: 'Authenticator app is required at every sign-in.' },
    {
      ok: user.recoveryCodesRemaining >= 3,
      title: 'Recovery codes',
      detail: user.recoveryCodesRemaining >= 3 ? `${user.recoveryCodesRemaining} unused codes available.` : `Only ${user.recoveryCodesRemaining} left. Generate a new set.`,
      to: '/security#recovery',
    },
    {
      ok: now - new Date(user.passwordChangedAt).getTime() < YEAR,
      title: 'Password freshness',
      detail: now - new Date(user.passwordChangedAt).getTime() < YEAR ? 'Changed within the last year.' : 'Over a year old. Consider changing it.',
      to: '/security#password',
    },
    {
      ok: sessions.length <= 3,
      title: 'Signed-in devices',
      detail: sessions.length <= 3 ? `${sessions.length} active device${sessions.length === 1 ? '' : 's'}.` : `${sessions.length} devices. Review and sign out ones you don't use.`,
      to: '/security#devices',
    },
    {
      ok: failedWeek === 0,
      title: 'Failed sign-ins',
      detail: failedWeek === 0 ? 'No failed attempts this week.' : `${failedWeek} failed attempt${failedWeek === 1 ? '' : 's'} in 7 days. If that wasn't you, change your password.`,
      to: '/security#password',
    },
  ];
}

function ScoreRing({ score }) {
  const r = 34;
  const c = 2 * Math.PI * r;
  const color = score >= 80 ? 'text-emerald-500' : score >= 60 ? 'text-amber-500' : 'text-rose-500';
  return (
    <div className="relative h-24 w-24 shrink-0">
      <svg viewBox="0 0 80 80" className="h-24 w-24 -rotate-90" aria-hidden="true">
        <circle cx="40" cy="40" r={r} fill="none" strokeWidth="8" className="stroke-slate-100 dark:stroke-slate-800" />
        <circle cx="40" cy="40" r={r} fill="none" strokeWidth="8" strokeLinecap="round" stroke="currentColor"
          className={`${color} transition-[stroke-dashoffset] duration-700`} strokeDasharray={c} strokeDashoffset={c * (1 - score / 100)} />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-2xl font-bold text-slate-900 dark:text-white">{score}</span>
        <span className="text-[10px] font-medium tracking-wide text-slate-500 uppercase">score</span>
      </div>
    </div>
  );
}

export default function SecurityChecklist({ items }) {
  const score = Math.round((items.filter((i) => i.ok).length / items.length) * 100);
  return (
    <div>
      <div className="flex items-center gap-4">
        <ScoreRing score={score} />
        <div>
          <p className="font-semibold text-slate-900 dark:text-white">
            {score === 100 ? 'Excellent: your account is well protected' : score >= 60 ? 'Good, with a few things to review' : 'Your account needs attention'}
          </p>
          <p className="mt-0.5 text-sm text-slate-500">{items.filter((i) => i.ok).length} of {items.length} checks passed</p>
        </div>
      </div>
      <ul className="mt-5 space-y-3">
        {items.map((item) => (
          <li key={item.title} className="flex gap-3">
            {item.ok
              ? <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-500" aria-label="Passed" />
              : <CircleAlert className="mt-0.5 h-5 w-5 shrink-0 text-amber-500" aria-label="Needs attention" />}
            <div className="text-sm">
              <p className="font-medium text-slate-800 dark:text-slate-200">{item.title}</p>
              <p className="text-slate-500">
                {item.detail}{' '}
                {!item.ok && item.to && <Link to={item.to} className="link">Fix</Link>}
              </p>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
