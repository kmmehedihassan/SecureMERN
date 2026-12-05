import { useEffect, useId, useRef, useState } from 'react';
import { Check, Eye, EyeOff, X } from 'lucide-react';
import { passwordChecks, passwordScore } from '../lib/format';

export function Field({ label, hint, error, children, id, action }) {
  return (
    <div>
      <div className="flex items-baseline justify-between">
        <label htmlFor={id} className="label">{label}</label>
        {action}
      </div>
      {children}
      {hint && !error && <p id={`${id}-hint`} className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">{hint}</p>}
      {error && <p id={`${id}-error`} className="mt-1.5 text-xs text-rose-600 dark:text-rose-400" role="alert">{error}</p>}
    </div>
  );
}

const describedBy = (id, hint, error) => (error ? `${id}-error` : hint ? `${id}-hint` : undefined);

export function TextInput({ label, hint, error, action, ...props }) {
  const id = useId();
  return (
    <Field label={label} hint={hint} error={error} id={id} action={action}>
      <input id={id} className="input" aria-invalid={Boolean(error)} aria-describedby={describedBy(id, hint, error)} {...props} />
    </Field>
  );
}

const STRENGTH = [
  ['Too weak', 'bg-rose-500'], ['Weak', 'bg-rose-500'], ['Fair', 'bg-amber-500'], ['Good', 'bg-lime-500'], ['Strong', 'bg-emerald-500'],
];

export function PasswordInput({ label = 'Password', showStrength = false, hint, error, action, email, ...props }) {
  const id = useId();
  const [visible, setVisible] = useState(false);
  const score = passwordScore(props.value);
  const checks = showStrength ? passwordChecks(props.value, email) : [];
  return (
    <Field label={label} id={id} hint={hint} error={error} action={action}>
      <div className="relative">
        <input
          id={id}
          type={visible ? 'text' : 'password'}
          className="input pr-11"
          aria-invalid={Boolean(error)}
          aria-describedby={describedBy(id, hint, error)}
          {...props}
        />
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          className="absolute inset-y-0 right-1 my-auto flex h-8 w-9 items-center justify-center rounded-md text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
          aria-label={visible ? 'Hide password' : 'Show password'}
          aria-pressed={visible}
        >
          {visible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
        </button>
      </div>
      {showStrength && props.value && (
        <div className="mt-2 space-y-2" aria-live="polite">
          <div className="flex items-center gap-2">
            <div className="flex flex-1 gap-1">
              {[0, 1, 2, 3].map((i) => (
                <span key={i} className={`h-1.5 flex-1 rounded-full transition-colors ${i < score ? STRENGTH[score][1] : 'bg-slate-200 dark:bg-slate-700'}`} />
              ))}
            </div>
            <span className="w-16 text-right text-xs font-medium text-slate-500">{STRENGTH[score][0]}</span>
          </div>
          <ul className="grid gap-1 text-xs sm:grid-cols-2">
            {checks.map(([ok, text]) => (
              <li key={text} className={`flex items-center gap-1.5 ${ok ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-500'}`}>
                {ok ? <Check className="h-3.5 w-3.5" /> : <X className="h-3.5 w-3.5" />}
                {text}
              </li>
            ))}
          </ul>
        </div>
      )}
    </Field>
  );
}

const ALERT_STYLES = {
  error: 'border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-200',
  success: 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-200',
  info: 'border-indigo-200 bg-indigo-50 text-indigo-800 dark:border-indigo-900/60 dark:bg-indigo-950/40 dark:text-indigo-200',
  warning: 'border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200',
};

export function Alert({ kind = 'error', children, icon: Icon }) {
  if (!children) return null;
  return (
    <div role={kind === 'error' ? 'alert' : 'status'} className={`flex gap-2 rounded-lg border px-3 py-2.5 text-sm ${ALERT_STYLES[kind]}`}>
      {Icon && <Icon className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />}
      <div>{children}</div>
    </div>
  );
}

export function Spinner({ className = 'h-4 w-4' }) {
  return (
    <svg className={`animate-spin ${className}`} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="10" stroke="currentColor" strokeOpacity=".25" strokeWidth="4" />
      <path d="M22 12a10 10 0 0 1-10 10" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
    </svg>
  );
}

export function Button({ loading, children, className = 'btn-primary', disabled, ...props }) {
  return (
    <button type="button" className={className} disabled={loading || disabled} aria-busy={loading || undefined} {...props}>
      {loading && <Spinner />}
      {children}
    </button>
  );
}

export function SubmitButton({ className = 'btn-primary w-full', ...props }) {
  return <Button type="submit" className={className} {...props} />;
}

export function Skeleton({ className = 'h-4 w-full' }) {
  return <div className={`animate-pulse rounded-md bg-slate-200/80 dark:bg-slate-800 ${className}`} aria-hidden="true" />;
}

export function Badge({ tone = 'slate', children }) {
  const tones = {
    slate: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
    green: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300',
    red: 'bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300',
    amber: 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300',
    indigo: 'bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300',
  };
  return <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold ${tones[tone]}`}>{children}</span>;
}

/** Accessible confirmation modal built on the native <dialog> element. */
export function ConfirmDialog({ open, title, children, confirmLabel = 'Confirm', danger = false, loading, onConfirm, onClose }) {
  const ref = useRef(null);
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal?.();
    if (!open && dialog.open) dialog.close?.();
  }, [open]);
  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => { if (e.target === ref.current) onClose(); }}
      className="m-auto w-[calc(100%-2rem)] max-w-md rounded-2xl border border-slate-200 bg-white p-0 text-slate-800 shadow-2xl dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
      aria-labelledby="confirm-title"
    >
      {open && (
        <div className="p-6">
          <h2 id="confirm-title" className="text-lg font-semibold text-slate-900 dark:text-white">{title}</h2>
          <div className="mt-2 text-sm text-slate-600 dark:text-slate-400">{children}</div>
          <div className="mt-6 flex justify-end gap-2">
            <Button className="btn-secondary" onClick={onClose}>Cancel</Button>
            <Button className={danger ? 'btn-danger' : 'btn-primary'} loading={loading} onClick={onConfirm} autoFocus>{confirmLabel}</Button>
          </div>
        </div>
      )}
    </dialog>
  );
}

export function AuthCard({ title, subtitle, children, wide = false, footer, icon: Icon }) {
  return (
    <main id="main" className="flex min-h-[calc(100vh-4rem)] items-start justify-center px-4 py-10 sm:items-center">
      <div className={`w-full ${wide ? 'max-w-xl' : 'max-w-md'}`}>
        <div className="card animate-fade-up sm:p-8">
          {Icon && (
            <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950 dark:text-indigo-400">
              <Icon className="h-5 w-5" />
            </div>
          )}
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">{title}</h1>
          {subtitle && <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">{subtitle}</p>}
          <div className="mt-6">{children}</div>
        </div>
        {footer && <div className="mt-6 text-center text-sm text-slate-500">{footer}</div>}
      </div>
    </main>
  );
}
