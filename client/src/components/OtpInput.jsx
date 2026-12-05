import { useRef } from 'react';

const LENGTH = 6;

/**
 * Six single-digit boxes that behave like one field: typing advances, Backspace
 * goes back, arrow keys move, and pasting (or OS autofill) fills every box.
 * Calls onComplete(code) once all six digits are present.
 */
export default function OtpInput({ value, onChange, onComplete, disabled, autoFocus, invalid, label = 'Authentication code' }) {
  const refs = useRef([]);
  const digits = Array.from({ length: LENGTH }, (_, i) => value[i] || '');

  const focus = (i) => refs.current[Math.max(0, Math.min(LENGTH - 1, i))]?.focus();

  // `value` is always a contiguous run of digits; typing past the end appends.
  function setFrom(box, input) {
    const clean = input.replace(/\D/g, '');
    if (!clean) return;
    const index = Math.min(box, value.length);
    const next = (value.slice(0, index) + clean + value.slice(index + clean.length)).slice(0, LENGTH);
    onChange(next);
    focus(index + clean.length);
    if (next.length === LENGTH) onComplete?.(next);
  }

  function onKeyDown(e, i) {
    if (e.key === 'Backspace') {
      e.preventDefault();
      if (digits[i]) onChange(value.slice(0, i) + value.slice(i + 1));
      else if (i > 0) { onChange(value.slice(0, i - 1) + value.slice(i)); focus(i - 1); }
    } else if (e.key === 'ArrowLeft') { e.preventDefault(); focus(i - 1); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); focus(i + 1); }
  }

  return (
    <fieldset>
      <legend className="sr-only">{label}</legend>
      <div className="flex justify-between gap-2 sm:gap-3">
        {digits.map((d, i) => (
          <input
            key={i}
            ref={(el) => { refs.current[i] = el; }}
            value={d}
            disabled={disabled}
            autoFocus={autoFocus && i === 0}
            inputMode="numeric"
            autoComplete={i === 0 ? 'one-time-code' : 'off'}
            pattern="[0-9]*"
            maxLength={i === 0 ? LENGTH : 1}
            aria-label={`Digit ${i + 1} of ${LENGTH}`}
            aria-invalid={invalid || undefined}
            onFocus={(e) => e.target.select()}
            onKeyDown={(e) => onKeyDown(e, i)}
            onChange={(e) => {
              let v = e.target.value;
              if (d && v.length === 2) v = v.startsWith(d) ? v.slice(1) : v.slice(0, 1); // cursor wasn't selecting
              setFrom(i, v);
            }}
            onPaste={(e) => { e.preventDefault(); setFrom(0, e.clipboardData.getData('text')); }}
            className={`h-12 w-full min-w-0 rounded-xl border bg-white text-center font-mono text-xl font-semibold text-slate-900 transition
              focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/30 focus:outline-none disabled:opacity-60 sm:h-14
              dark:bg-slate-950 dark:text-white ${invalid ? 'border-rose-400 dark:border-rose-700' : 'border-slate-300 dark:border-slate-700'}`}
          />
        ))}
      </div>
    </fieldset>
  );
}
