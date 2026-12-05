import { useId, useState } from 'react';
import { passwordScore } from '../lib/format';

export function Field({ label, hint, error, children, id }) {
  return (
    <div>
      <label htmlFor={id} className="label">{label}</label>
      {children}
      {hint && !error && <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{hint}</p>}
      {error && <p className="mt-1 text-xs text-rose-600 dark:text-rose-400" role="alert">{error}</p>}
    </div>
  );
}

export function TextInput({ label, hint, error, ...props }) {
  const id = useId();
  return (
    <Field label={label} hint={hint} error={error} id={id}>
      <input id={id} className="input" aria-invalid={Boolean(error)} {...props} />
    </Field>
  );
}

export function PasswordInput({ label = 'Password', showStrength = false, hint, error, ...props }) {
  const id = useId();
  const [visible, setVisible] = useState(false);
  const score = passwordScore(props.value);
  const labels = ['Too weak', 'Weak', 'Fair', 'Good', 'Strong'];
  const colors = ['bg-rose-500', 'bg-rose-500', 'bg-amber-500', 'bg-lime-500', 'bg-emerald-500'];
  return (
    <Field label={label} id={id} hint={hint} error={error}>
      <div className="relative">
        <input id={id} type={visible ? 'text' : 'password'} className="input pr-16" aria-invalid={Boolean(error)} {...props} />
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          className="absolute inset-y-0 right-2 my-auto h-7 rounded px-2 text-xs font-medium text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
          aria-label={visible ? 'Hide password' : 'Show password'}
        >
          {visible ? 'Hide' : 'Show'}
        </button>
      </div>
      {showStrength && props.value && (
        <div className="mt-2 flex items-center gap-2" aria-live="polite">
          <div className="flex flex-1 gap-1">
            {[0, 1, 2, 3].map((i) => (
              <span key={i} className={`h-1.5 flex-1 rounded-full ${i < score ? colors[score] : 'bg-slate-200 dark:bg-slate-700'}`} />
            ))}
          </div>
          <span className="w-16 text-right text-xs text-slate-500">{labels[score]}</span>
        </div>
      )}
    </Field>
  );
}

export function CodeInput({ label = 'Authentication code', ...props }) {
  return (
    <TextInput
      label={label}
      inputMode="text"
      autoComplete="one-time-code"
      placeholder="123456"
      maxLength={11}
      spellCheck={false}
      className="input font-mono tracking-[0.3em]"
      {...props}
    />
  );
}

export function Alert({ kind = 'error', children }) {
  if (!children) return null;
  const styles = {
    error: 'border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-200',
    success: 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-200',
    info: 'border-indigo-200 bg-indigo-50 text-indigo-800 dark:border-indigo-900 dark:bg-indigo-950/50 dark:text-indigo-200',
    warning: 'border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-900 dark:bg-amber-950/50 dark:text-amber-200',
  };
  return (
    <div role={kind === 'error' ? 'alert' : 'status'} className={`rounded-lg border px-3 py-2 text-sm ${styles[kind]}`}>
      {children}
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

export function SubmitButton({ loading, children, className = 'btn-primary w-full' }) {
  return (
    <button type="submit" className={className} disabled={loading}>
      {loading && <Spinner />}
      {children}
    </button>
  );
}

export function AuthCard({ title, subtitle, children, wide = false }) {
  return (
    <main className="flex min-h-[calc(100vh-4rem)] items-center justify-center px-4 py-10">
      <div className={`card animate-fade-up w-full ${wide ? 'max-w-lg' : 'max-w-md'}`}>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{subtitle}</p>}
        <div className="mt-6">{children}</div>
      </div>
    </main>
  );
}
