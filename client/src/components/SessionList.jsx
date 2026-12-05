import { useState } from 'react';
import { Laptop, LogOut, Smartphone, TerminalSquare } from 'lucide-react';
import { api } from '../lib/api';
import { describeDevice, formatDateTime, timeAgo } from '../lib/format';
import { useToast } from '../lib/toast';
import { Badge, Button, ConfirmDialog, Skeleton } from './ui';

function DeviceIcon({ ua = '' }) {
  const Icon = /iPhone|Android|Mobile/.test(ua) ? Smartphone : /Mozilla/.test(ua) ? Laptop : TerminalSquare;
  return (
    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400">
      <Icon className="h-4 w-4" />
    </span>
  );
}

export function SessionListSkeleton() {
  return (
    <div className="space-y-4 py-2">
      {[0, 1].map((i) => (
        <div key={i} className="flex items-center gap-3"><Skeleton className="h-9 w-9" /><div className="flex-1 space-y-2"><Skeleton className="h-3.5 w-1/2" /><Skeleton className="h-3 w-3/4" /></div></div>
      ))}
    </div>
  );
}

export default function SessionList({ sessions, onChange }) {
  const toast = useToast();
  const [busy, setBusy] = useState(null);
  const [confirmAll, setConfirmAll] = useState(false);
  const others = sessions.filter((s) => !s.current).length;

  async function run(key, fn, success) {
    setBusy(key);
    try {
      await fn();
      toast.success(success);
      onChange();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(null);
      setConfirmAll(false);
    }
  }

  return (
    <div>
      <ul className="divide-y divide-slate-100 dark:divide-slate-800">
        {sessions.map((s) => (
          <li key={s.id} className="flex items-center gap-3 py-3">
            <DeviceIcon ua={s.userAgent} />
            <div className="min-w-0 flex-1">
              <p className="flex flex-wrap items-center gap-2 text-sm font-medium text-slate-900 dark:text-slate-100">
                {describeDevice(s.userAgent)}
                {s.current && <Badge tone="green">This device</Badge>}
              </p>
              <p className="truncate text-xs text-slate-500" title={`Signed in ${formatDateTime(s.createdAt)}`}>
                {s.ip} · {s.current ? 'active now' : `active ${timeAgo(s.lastUsedAt)}`}
              </p>
            </div>
            {!s.current && (
              <Button
                className="btn-secondary px-3 py-1.5 text-xs"
                loading={busy === s.id}
                onClick={() => run(s.id, () => api(`/account/sessions/${s.id}`, { method: 'DELETE' }), 'Device signed out')}
                aria-label={`Sign out ${describeDevice(s.userAgent)}`}
              >
                Sign out
              </Button>
            )}
          </li>
        ))}
      </ul>
      {others > 0 && (
        <button type="button" className="btn-secondary mt-3 w-full text-xs" onClick={() => setConfirmAll(true)}>
          <LogOut className="h-3.5 w-3.5" />Sign out all other devices
        </button>
      )}
      <ConfirmDialog
        open={confirmAll}
        title={`Sign out ${others} other device${others === 1 ? '' : 's'}?`}
        confirmLabel="Sign them out"
        danger
        loading={busy === 'all'}
        onClose={() => setConfirmAll(false)}
        onConfirm={() => run('all', () => api('/account/sessions', { method: 'DELETE' }), `Signed out ${others} device${others === 1 ? '' : 's'}`)}
      >
        They will need your password and an authenticator code to sign in again. This device stays signed in.
      </ConfirmDialog>
    </div>
  );
}
