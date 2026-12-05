import { useState } from 'react';
import { Link, useLocation } from 'react-router';
import { useAuth } from '../lib/auth';
import { useResource } from '../lib/useResource';
import { describeDevice, formatDateTime, timeAgo } from '../lib/format';
import ActivityChart from '../components/ActivityChart';
import SessionList from '../components/SessionList';
import { Alert, Spinner } from '../components/ui';

const REASONS = { password: 'Wrong password', '2fa': 'Wrong 2FA code', locked: 'Account locked' };

function Stat({ label, value, tone = 'default', children }) {
  const tones = { default: 'text-slate-900 dark:text-white', good: 'text-emerald-600 dark:text-emerald-400', warn: 'text-amber-600 dark:text-amber-400', bad: 'text-rose-600 dark:text-rose-400' };
  return (
    <div className="card p-5">
      <p className="text-xs font-medium tracking-wide text-slate-500 uppercase">{label}</p>
      <p className={`mt-1 text-2xl font-bold ${tones[tone]}`}>{value}</p>
      {children && <div className="mt-1 text-xs text-slate-500">{children}</div>}
    </div>
  );
}

export default function Dashboard() {
  const { user } = useAuth();
  const location = useLocation();
  const activity = useResource('/account/activity?limit=100');
  const sessions = useResource('/account/sessions');

  const events = activity.data || [];
  const [weekAgo] = useState(() => Date.now() - 7 * 86400000);
  const failedWeek = events.filter((e) => !e.success && new Date(e.at) > weekAgo).length;
  const lastSuccess = events.filter((e) => e.success)[1]; // [0] is the current sign-in
  const codesLeft = user.recoveryCodesRemaining;

  return (
    <main className="mx-auto max-w-5xl space-y-6 px-4 py-8 animate-fade-up">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">Security overview</h1>
        <p className="text-sm text-slate-500">Signed in as {user.email}. Member since {new Date(user.createdAt).toLocaleDateString()}.</p>
      </div>

      {location.state?.notice && <Alert kind="success">{location.state.notice}</Alert>}
      {codesLeft <= 2 && (
        <Alert kind="warning">
          Only {codesLeft} recovery code{codesLeft === 1 ? '' : 's'} left. <Link to="/security" className="underline">Generate new ones</Link>.
        </Alert>
      )}

      <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat label="Two-factor" value="On" tone="good">Authenticator app (TOTP)</Stat>
        <Stat label="Recovery codes" value={codesLeft} tone={codesLeft <= 2 ? 'warn' : 'default'}>of 8 remaining</Stat>
        <Stat label="Active devices" value={sessions.data?.length ?? '–'} />
        <Stat label="Failed attempts" value={activity.loading ? '–' : failedWeek} tone={failedWeek ? 'bad' : 'good'}>last 7 days</Stat>
      </section>

      <div className="grid items-start gap-6 lg:grid-cols-5">
        <section className="card lg:col-span-3">
          <h2 className="font-semibold text-slate-900 dark:text-white">Sign-in activity</h2>
          <p className="mb-4 text-xs text-slate-500">
            {lastSuccess ? `Previous sign-in ${timeAgo(lastSuccess.at)} from ${lastSuccess.ip}` : 'This is your first sign-in.'}
          </p>
          {activity.loading ? <Spinner /> : <ActivityChart events={events} />}
        </section>

        <section className="card lg:col-span-2">
          <h2 className="mb-2 font-semibold text-slate-900 dark:text-white">Signed-in devices</h2>
          {sessions.loading && !sessions.data ? <Spinner /> : sessions.error
            ? <Alert>{sessions.error.message}</Alert>
            : <SessionList sessions={sessions.data} onChange={sessions.reload} />}
        </section>
      </div>

      <section className="card overflow-hidden p-0">
        <h2 className="px-6 pt-5 font-semibold text-slate-900 dark:text-white">Recent attempts</h2>
        {activity.error && <div className="px-6 pt-3"><Alert>{activity.error.message}</Alert></div>}
        <div className="mt-3 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs text-slate-500 uppercase dark:bg-slate-800/50">
              <tr><th className="px-6 py-2 font-medium">When</th><th className="px-6 py-2 font-medium">Result</th><th className="px-6 py-2 font-medium">Device</th><th className="px-6 py-2 font-medium">IP</th></tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {events.slice(0, 10).map((e, i) => (
                <tr key={`${e.at}-${i}`}>
                  <td className="px-6 py-2.5 whitespace-nowrap" title={formatDateTime(e.at)}>{timeAgo(e.at)}</td>
                  <td className="px-6 py-2.5 whitespace-nowrap">
                    {e.success
                      ? <span className="text-emerald-600 dark:text-emerald-400">Success{e.method === 'recovery' ? ' (recovery code)' : ''}</span>
                      : <span className="text-rose-600 dark:text-rose-400">{REASONS[e.reason] || 'Failed'}</span>}
                  </td>
                  <td className="px-6 py-2.5 whitespace-nowrap text-slate-500">{describeDevice(e.userAgent)}</td>
                  <td className="px-6 py-2.5 font-mono text-xs text-slate-500">{e.ip}</td>
                </tr>
              ))}
              {!activity.loading && events.length === 0 && (
                <tr><td colSpan={4} className="px-6 py-4 text-slate-500">No activity yet.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  );
}
