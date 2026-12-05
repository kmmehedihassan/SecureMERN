const rtf = new Intl.RelativeTimeFormat(undefined, { numeric: 'auto' });
const UNITS = [['year', 31536000], ['month', 2592000], ['week', 604800], ['day', 86400], ['hour', 3600], ['minute', 60]];

export function timeAgo(date) {
  const seconds = (new Date(date).getTime() - Date.now()) / 1000;
  for (const [unit, size] of UNITS) {
    if (Math.abs(seconds) >= size) return rtf.format(Math.round(seconds / size), unit);
  }
  return 'just now';
}

export const formatDateTime = (date) =>
  new Date(date).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });

/** Very small user-agent summary, e.g. "Chrome on macOS". */
export function describeDevice(ua = '') {
  const browser = /Edg\//.test(ua) ? 'Edge' : /OPR\//.test(ua) ? 'Opera' : /Firefox\//.test(ua) ? 'Firefox'
    : /Chrome\//.test(ua) ? 'Chrome' : /Safari\//.test(ua) ? 'Safari' : /curl|node|python|axios/i.test(ua) ? 'Script' : 'Browser';
  const os = /Windows/.test(ua) ? 'Windows' : /Android/.test(ua) ? 'Android' : /iPhone|iPad/.test(ua) ? 'iOS'
    : /Mac OS X/.test(ua) ? 'macOS' : /Linux/.test(ua) ? 'Linux' : 'unknown OS';
  return `${browser} on ${os}`;
}

/** Score 0–4 for a password strength meter (length + character variety). */
export function passwordScore(pw = '') {
  if (!pw) return 0;
  let score = 0;
  if (pw.length >= 10) score += 1;
  if (pw.length >= 14) score += 1;
  const classes = [/[a-z]/, /[A-Z]/, /\d/, /[^A-Za-z0-9]/].filter((r) => r.test(pw)).length;
  if (classes >= 3) score += 1;
  if (classes === 4 || pw.length >= 20) score += 1;
  if (new Set(pw.toLowerCase()).size < 5) score = Math.min(score, 1);
  return Math.min(score, 4);
}

/** Guidance checklist shown under new-password fields. */
export function passwordChecks(pw = '', email = '') {
  const local = String(email).split('@')[0].toLowerCase();
  return [
    [pw.length >= 10, 'At least 10 characters'],
    [new Set(pw.toLowerCase()).size >= 4, 'Not too repetitive'],
    [/[^A-Za-z]/.test(pw) || pw.length >= 16, 'A number or symbol (or 16+ chars)'],
    [!(local.length >= 4 && pw.toLowerCase().includes(local)), "Doesn't contain your email"],
  ];
}
