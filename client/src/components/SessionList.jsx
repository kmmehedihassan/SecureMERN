import { useState } from 'react';
import { api } from '../lib/api';
import { describeDevice, timeAgo } from '../lib/format';
import { Alert } from './ui';

export default function SessionList({ sessions, onChange }) {
  const [busy, setBusy] = useState(null);
  const [error, setError] = useState('');
  const others = sessions.filter((s) => !s.current).length;

  async function run(key, fn) {
    setBusy(key);
    setError('');
    try { await fn(); await onChange(); } catch (err) { setError(err.message); } finally { setBusy(null); }
  }

  return (
    <div>
      <Alert>{error}</Alert>
      <ul className="divide-y divide-slate-100 dark:divide-slate-800">
        {sessions.map((s) => (
          <li key={s.id} className="flex items-center justify-between gap-3 py-3">
            <div className="min-w-0">
              <p className="truncate text-sm font-medium text-slate-900 dark:text-slate-100">
                {describeDevice(s.userAgent)}
                {s.current && <span className="ml-2 rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">This device</span>}
              </p>
              <p className="text-xs text-slate-500">{s.ip} · active {timeAgo(s.lastUsedAt)} · signed in {timeAgo(s.createdAt)}</p>
            </div>
            {!s.current && (
              <button
                type="button"
                className="btn-secondary py-1 text-xs"
                disabled={busy === s.id}
                onClick={() => run(s.id, () => api(`/account/sessions/${s.id}`, { method: 'DELETE' }))}
              >
                Revoke
              </button>
            )}
          </li>
        ))}
      </ul>
      {others > 0 && (
        <button
          type="button"
          className="btn-secondary mt-3 text-xs"
          disabled={busy === 'all'}
          onClick={() => run('all', () => api('/account/sessions', { method: 'DELETE' }))}
        >
          Sign out {others} other device{others > 1 ? 's' : ''}
        </button>
      )}
    </div>
  );
}
