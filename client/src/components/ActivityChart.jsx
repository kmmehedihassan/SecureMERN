import { useMemo } from 'react';

const DAYS = 14;

/** Stacked daily bars of successful vs failed sign-ins over the last two weeks. */
export default function ActivityChart({ events }) {
  const days = useMemo(() => {
    const start = new Date();
    start.setHours(0, 0, 0, 0);
    start.setDate(start.getDate() - (DAYS - 1));
    const buckets = Array.from({ length: DAYS }, (_, i) => {
      const d = new Date(start);
      d.setDate(start.getDate() + i);
      return { date: d, ok: 0, failed: 0 };
    });
    for (const e of events) {
      const idx = Math.floor((new Date(e.at) - start) / 86400000);
      if (idx >= 0 && idx < DAYS) buckets[idx][e.success ? 'ok' : 'failed'] += 1;
    }
    return buckets;
  }, [events]);

  const max = Math.max(1, ...days.map((d) => d.ok + d.failed));
  const total = days.reduce((n, d) => n + d.ok + d.failed, 0);

  return (
    <figure>
      <div className="flex h-36 items-end gap-1.5" role="img" aria-label={`Sign-in attempts over the last ${DAYS} days: ${total} total`}>
        {days.map((d) => {
          const label = d.date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
          return (
            <div key={label} className="group relative flex h-full flex-1 flex-col justify-end" title={`${label}: ${d.ok} successful, ${d.failed} failed`}>
              <div className="flex flex-col justify-end overflow-hidden rounded-t" style={{ height: `${((d.ok + d.failed) / max) * 100}%` }}>
                {d.failed > 0 && <div className="bg-rose-400 dark:bg-rose-500" style={{ flexGrow: d.failed }} />}
                {d.ok > 0 && <div className="bg-indigo-500" style={{ flexGrow: d.ok }} />}
              </div>
              {d.ok + d.failed === 0 && <div className="h-0.5 rounded bg-slate-200 dark:bg-slate-800" />}
            </div>
          );
        })}
      </div>
      <div className="mt-2 flex justify-between text-[11px] text-slate-500">
        <span>{days[0].date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}</span>
        <span>Today</span>
      </div>
      <figcaption className="mt-3 flex gap-4 text-xs text-slate-600 dark:text-slate-400">
        <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-indigo-500" />Successful</span>
        <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-rose-400 dark:bg-rose-500" />Failed</span>
      </figcaption>
    </figure>
  );
}
