import { Check } from 'lucide-react';

export default function Stepper({ steps, current }) {
  return (
    <ol className="mb-8 flex items-center gap-2" aria-label="Progress">
      {steps.map((label, i) => {
        const done = i < current;
        const active = i === current;
        return (
          <li key={label} className="flex flex-1 items-center gap-2" aria-current={active ? 'step' : undefined}>
            <span
              className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold transition ${
                done ? 'bg-indigo-600 text-white' : active ? 'bg-indigo-100 text-indigo-700 ring-2 ring-indigo-600 dark:bg-indigo-950 dark:text-indigo-300'
                  : 'bg-slate-100 text-slate-400 dark:bg-slate-800'}`}
            >
              {done ? <Check className="h-4 w-4" /> : i + 1}
            </span>
            <span className={`hidden text-xs font-medium sm:inline ${active ? 'text-slate-900 dark:text-white' : 'text-slate-500'}`}>{label}</span>
            {i < steps.length - 1 && <span className={`h-px flex-1 ${done ? 'bg-indigo-600' : 'bg-slate-200 dark:bg-slate-700'}`} />}
          </li>
        );
      })}
    </ol>
  );
}
