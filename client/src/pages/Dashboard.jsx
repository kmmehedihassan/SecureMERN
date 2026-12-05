import { useMemo, useState } from 'react';
import { Link } from 'react-router';
import { Activity, CheckCircle2, KeyRound, MonitorSmartphone, RefreshCw, ShieldCheck, XCircle } from 'lucide-react';
import { useAuth } from '../lib/auth';
import { useResource } from '../lib/useResource';
import { usePageTitle } from '../lib/usePageTitle';
import { describeDevice, formatDateTime, timeAgo } from '../lib/format';
import ActivityChart from '../components/ActivityChart';
import SessionList, { SessionListSkeleton } from '../components/SessionList';
import SecurityChecklist, { securityItems } from '../components/SecurityChecklist';
import { Alert, Badge, Skeleton } from '../components/ui';

const REASONS = { password: 'Wrong password', '2fa': 'Wrong 2FA code', locked: 'Blocked: account locked' };

function greeting(hour) {
  return hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
}

function Stat({ icon: Icon, label, value, sub, tone = 'indigo', loading }) {
  const tones = {
    indigo: 'bg-indigo-50 text-indigo-600 dark:bg-indigo-950 dark:text-indigo-400',
    green: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950 dark:text-emerald-400',
    amber: 'bg-amber-50 text-amber-600 dark:bg-amber-950 dark:text-amber-400',
    red: 'bg-rose-50 text-rose-600 dark:bg-rose-950 dark:text-rose-400',
  };
  return (
    <div className="card flex flex-col items-start gap-3 p-4 sm:flex-row sm:gap-4 sm:p-5">
      <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${tones[tone]}`}><Icon className="h-5 w-5" aria-hidden="true" /></span>
      <div className="min-w-0">
        <p className="text-xs font-medium text-slate-500">{label}</p>
        {loading ? <Skeleton className="mt-1.5 h-7 w-10" /> : <p className="text-2xl font-bold text-slate-900 dark:text-white">{value}</p>}
        {sub && <p className="truncate text-xs text-slate-500">{sub}</p>}
      </div>
    </div>
  );
}

function ActivityTable({ events, loading }) {
  const [filter, setFilter] = useState('all');
  const [limit, setLimit] = useState(8);
  const rows = filter === 'failed' ? events.filter((e) => !e.success) : events;

  return (
    <section className="card overflow-hidden p-0" aria-labelledby="attempts-title">
      <div className="flex flex-wrap items-center justify-between gap-3 px-6 pt-5">
        <h2 id="attempts-title" className="font-semibold text-slate-900 dark:text-white">Recent sign-in attempts</h2>
        <div role="tablist" aria-label="Filter attempts" className="flex rounded-lg bg-slate-100 p-0.5 text-xs font-medium dark:bg-slate-800">
          {[['all', 'All'], ['failed', 'Failed only']].map(([value, label]) => (
            <button
              key={value}
              type="button"
              role="tab"
              aria-selected={filter === value}
              onClick={() => { setFilter(value); setLimit(8); }}
              className={`rounded-md px-3 py-1.5 transition ${filter === value ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-950 dark:text-white' : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'}`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>
      <div className="mt-4 overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="border-y border-slate-100 bg-slate-50/80 text-xs text-slate-500 dark:border-slate-800 dark:bg-slate-800/40">
            <tr>
              <th scope="col" className="px-6 py-2.5 font-medium">Result</th>
              <th scope="col" className="px-6 py-2.5 font-medium">When</th>
              <th scope="col" className="px-6 py-2.5 font-medium">Device</th>
              <th scope="col" className="px-6 py-2.5 font-medium">IP address</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {loading && [0, 1, 2].map((i) => (
              <tr key={i}>{[0, 1, 2, 3].map((j) => <td key={j} className="px-6 py-3"><Skeleton className="h-4 w-24" /></td>)}</tr>
            ))}
            {rows.slice(0, limit).map((e, i) => (
              <tr key={`${e.at}-${i}`} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/30">
                <td className="px-6 py-3 whitespace-nowrap">
                  {e.success ? (
                    <span className="inline-flex items-center gap-1.5 font-medium text-emerald-700 dark:text-emerald-400">
                      <CheckCircle2 className="h-4 w-4" />Signed in{e.method === 'recovery' && <Badge tone="amber">recovery code</Badge>}
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 font-medium text-rose-700 dark:text-rose-400"><XCircle className="h-4 w-4" />{REASONS[e.reason] || 'Failed'}</span>
                  )}
                </td>
                <td className="px-6 py-3 whitespace-nowrap text-slate-600 dark:text-slate-300" title={formatDateTime(e.at)}>{timeAgo(e.at)}</td>
                <td className="px-6 py-3 whitespace-nowrap text-slate-600 dark:text-slate-300">{describeDevice(e.userAgent)}</td>
                <td className="px-6 py-3 font-mono text-xs whitespace-nowrap text-slate-500">{e.ip}</td>
              </tr>
            ))}
            {!loading && rows.length === 0 && (
              <tr><td colSpan={4} className="px-6 py-8 text-center text-slate-500">{filter === 'failed' ? 'No failed attempts. Nice!' : 'No activity yet.'}</td></tr>
            )}
          </tbody>
        </table>
      </div>
      {rows.length > limit && (
        <div className="border-t border-slate-100 px-6 py-3 text-center dark:border-slate-800">
          <button type="button" className="text-sm link" onClick={() => setLimit((l) => l + 20)}>Show more ({rows.length - limit} remaining)</button>
        </div>
      )}
    </section>
  );
}

export default function Dashboard() {
  usePageTitle('Dashboard');
  const { user } = useAuth();
  const activity = useResource('/account/activity?limit=100');
  const sessions = useResource('/account/sessions');
  const [now] = useState(() => Date.now());

  const events = useMemo(() => activity.data || [], [activity.data]);
  const failedWeek = events.filter((e) => !e.success && new Date(e.at) > now - 7 * 86400000).length;
  const previous = events.filter((e) => e.success)[1]; // [0] is the current sign-in
  const items = securityItems({ user, sessions: sessions.data || [], failedWeek, now });
  const refreshing = activity.loading || sessions.loading;

  return (
    <main id="main" className="mx-auto max-w-6xl space-y-6 px-4 py-8 animate-fade-up">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-white">{greeting(new Date(now).getHours())} 👋</h1>
          <p className="mt-1 text-sm text-slate-500">
            {previous ? <>Your previous sign-in was <span title={formatDateTime(previous.at)}>{timeAgo(previous.at)}</span> from {describeDevice(previous.userAgent)} ({previous.ip}).</>
              : activity.loading ? ' ' : 'Welcome to your new account.'}
          </p>
        </div>
        <button
          type="button"
          className="btn-secondary"
          onClick={() => { activity.reload(); sessions.reload(); }}
          disabled={refreshing}
        >
          <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />Refresh
        </button>
      </div>

      {user.recoveryCodesRemaining <= 2 && (
        <Alert kind="warning">
          Only {user.recoveryCodesRemaining} recovery code{user.recoveryCodesRemaining === 1 ? '' : 's'} left. <Link to="/security#recovery" className="font-medium underline">Generate a new set</Link> so you don't get locked out.
        </Alert>
      )}

      <section className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4" aria-label="Summary">
        <Stat icon={ShieldCheck} tone="green" label="Two-factor" value="Enabled" sub="Authenticator app" />
        <Stat icon={KeyRound} tone={user.recoveryCodesRemaining <= 2 ? 'amber' : 'indigo'} label="Recovery codes" value={`${user.recoveryCodesRemaining}/8`} sub="unused" />
        <Stat icon={MonitorSmartphone} label="Active devices" value={sessions.data?.length} loading={!sessions.data} sub="signed in" />
        <Stat icon={Activity} tone={failedWeek ? 'red' : 'green'} label="Failed attempts" value={failedWeek} loading={!activity.data} sub="last 7 days" />
      </section>

      <div className="grid gap-6 lg:grid-cols-3">
        <section className="card flex flex-col justify-between lg:col-span-2" aria-labelledby="chart-title">
          <div>
            <h2 id="chart-title" className="font-semibold text-slate-900 dark:text-white">Sign-in activity</h2>
            <p className="mb-5 text-xs text-slate-500">Successful and failed attempts over the last 14 days</p>
          </div>
          {activity.error ? <Alert>{activity.error.message}</Alert> : activity.data ? <ActivityChart events={events} /> : <Skeleton className="h-48 w-full" />}
        </section>
        <section className="card" aria-labelledby="health-title">
          <h2 id="health-title" className="sr-only">Security checklist</h2>
          {sessions.data && activity.data ? <SecurityChecklist items={items} /> : <div className="space-y-3"><Skeleton className="h-24 w-24 rounded-full" /><Skeleton /><Skeleton /><Skeleton /></div>}
        </section>
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2"><ActivityTable events={events} loading={!activity.data && !activity.error} /></div>
        <section className="card" aria-labelledby="devices-title">
          <div className="flex items-center justify-between">
            <h2 id="devices-title" className="font-semibold text-slate-900 dark:text-white">Your devices</h2>
            <Link to="/security#devices" className="text-xs link">Manage</Link>
          </div>
          {sessions.error ? <Alert>{sessions.error.message}</Alert> : sessions.data ? <SessionList sessions={sessions.data} onChange={sessions.reload} /> : <SessionListSkeleton />}
        </section>
      </div>
    </main>
  );
}
