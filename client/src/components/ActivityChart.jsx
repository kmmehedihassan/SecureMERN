import { useMemo } from 'react';

const DAYS = 14;
const fmt = (d) => d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });

/** Stacked daily bars of successful vs failed sign-ins over the last two weeks. */
export default function ActivityChart({ events }) {
  const days = useMemo(() => {
    const start = new Date();
    start.setHours(0, 0, 0, 0);
    start.setDate(start.getDate() - (DAYS - 1));
    const buckets = Array.from({ length: DAYS }, (_, i) => {
      const date = new Date(start);
      date.setDate(start.getDate() + i);
      return { date, ok: 0, failed: 0 };
    });
    for (const e of events) {
      const idx = Math.floor((new Date(e.at) - start) / 86400000);
      if (idx >= 0 && idx < DAYS) buckets[idx][e.success ? 'ok' : 'failed'] += 1;
    }
    return buckets;
  }, [events]);

  const peak = Math.max(...days.map((d) => d.ok + d.failed));
  const max = Math.max(4, Math.ceil(peak / 4) * 4);
  const totals = days.reduce((t, d) => ({ ok: t.ok + d.ok, failed: t.failed + d.failed }), { ok: 0, failed: 0 });

  return (
    <figure>
      <div className="flex gap-2">
        <div className="flex h-48 flex-col justify-between text-right text-[10px] text-slate-400" aria-hidden="true">
          {[max, max / 2, 0].map((v) => <span key={v} className="leading-none">{v}</span>)}
        </div>
        <div className="relative flex-1">
          <div className="pointer-events-none absolute inset-0 flex flex-col justify-between" aria-hidden="true">
            {[0, 1, 2].map((i) => <div key={i} className="border-t border-dashed border-slate-200 dark:border-slate-800" />)}
          </div>
          <ul className="relative flex h-48 items-end gap-1 sm:gap-1.5" aria-label={`Sign-in attempts, last ${DAYS} days`}>
            {days.map((d) => {
              const total = d.ok + d.failed;
              const label = `${fmt(d.date)}: ${d.ok} successful, ${d.failed} failed`;
              return (
                <li key={d.date.toISOString()} className="group relative flex h-full flex-1 flex-col justify-end" aria-label={label} tabIndex={total ? 0 : -1}>
                  {total > 0 && (
                    <div className="flex flex-col overflow-hidden rounded-t-md transition-opacity group-hover:opacity-80" style={{ height: `${(total / max) * 100}%` }}>
                      {d.failed > 0 && <div className="bg-rose-400 dark:bg-rose-500" style={{ flexGrow: d.failed }} />}
                      {d.ok > 0 && <div className="bg-indigo-500" style={{ flexGrow: d.ok }} />}
                    </div>
                  )}
                  <div role="tooltip" className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-2 hidden -translate-x-1/2 rounded-lg bg-slate-900 px-2.5 py-1.5 text-xs whitespace-nowrap text-white shadow-lg group-hover:block group-focus:block dark:bg-slate-700">
                    <p className="font-semibold">{fmt(d.date)}</p>
                    <p>{d.ok} successful · {d.failed} failed</p>
                  </div>
                </li>
              );
            })}
          </ul>
          <div className="mt-2 flex justify-between text-[11px] text-slate-500">
            <span>{fmt(days[0].date)}</span>
            <span>{fmt(days[7].date)}</span>
            <span>Today</span>
          </div>
        </div>
      </div>
      <figcaption className="mt-4 flex flex-wrap gap-x-5 gap-y-1 text-xs text-slate-600 dark:text-slate-400">
        <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-indigo-500" />Successful <b className="font-semibold text-slate-900 dark:text-white">{totals.ok}</b></span>
        <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-rose-400 dark:bg-rose-500" />Failed <b className="font-semibold text-slate-900 dark:text-white">{totals.failed}</b></span>
      </figcaption>
    </figure>
  );
}
