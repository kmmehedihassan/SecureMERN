import { useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { Check, Copy, Download, Printer } from 'lucide-react';

function useCopy() {
  const [copied, setCopied] = useState(false);
  const copy = async (text) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch { /* clipboard unavailable */ }
  };
  return [copied, copy];
}

/** QR code + manual-entry key for an otpauth:// URI. */
export function QrPanel({ uri, secret }) {
  const [copied, copy] = useCopy();
  const pretty = secret.replace(/(.{4})/g, '$1 ').trim();
  return (
    <div className="flex flex-col items-center gap-5 sm:flex-row sm:items-start">
      <div className="shrink-0 rounded-2xl bg-white p-3 shadow-sm ring-1 ring-slate-200 dark:ring-slate-700">
        <QRCodeSVG value={uri} size={176} marginSize={0} title="QR code for your authenticator app" />
      </div>
      <div className="min-w-0 text-sm text-slate-600 dark:text-slate-300">
        <ol className="space-y-2">
          {[
            'Open an authenticator app such as Google Authenticator, Microsoft Authenticator, Authy, 1Password or Bitwarden.',
            'Tap “+” or “Add account” and scan this QR code.',
            "Can't scan it? Choose “Enter a setup key” and type:",
          ].map((t, i) => (
            <li key={t} className="flex gap-2.5">
              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-indigo-100 text-[11px] font-bold text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">{i + 1}</span>
              <span>{t}</span>
            </li>
          ))}
        </ol>
        <div className="mt-3 flex items-center gap-2 pl-7">
          <code className="rounded-lg bg-slate-100 px-2.5 py-1.5 font-mono text-xs tracking-wider break-all text-slate-800 dark:bg-slate-800 dark:text-slate-100" aria-label="Setup key">{pretty}</code>
          <button type="button" className="shrink-0 rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-800 dark:hover:bg-slate-800 dark:hover:text-white" onClick={() => copy(secret)} aria-label="Copy setup key" title="Copy">
            {copied ? <Check className="h-4 w-4 text-emerald-500" /> : <Copy className="h-4 w-4" />}
          </button>
        </div>
      </div>
    </div>
  );
}

/** Single-use recovery codes with copy / download / print helpers. */
export function RecoveryCodes({ codes, email }) {
  const [copied, copy] = useCopy();
  const text = codes.join('\n');
  const file = `SecureMERN recovery codes${email ? ` for ${email}` : ''}\nGenerated ${new Date().toLocaleString()}\n\nEach code can be used once instead of your authenticator code.\n\n${text}\n`;

  const download = () => {
    const url = URL.createObjectURL(new Blob([file], { type: 'text/plain' }));
    const a = Object.assign(document.createElement('a'), { href: url, download: 'securemern-recovery-codes.txt' });
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="rounded-xl border border-amber-300/80 bg-amber-50/80 p-4 dark:border-amber-800/60 dark:bg-amber-950/30">
      <p className="text-sm font-semibold text-amber-900 dark:text-amber-200">Your recovery codes</p>
      <p className="mt-0.5 text-xs text-amber-800 dark:text-amber-300/90">
        Use one if you lose your phone. Each code works once. Store them somewhere safe, like a password manager.
      </p>
      <ul className="mt-3 grid grid-cols-2 gap-x-4 gap-y-1.5 rounded-lg bg-white/70 p-3 font-mono text-sm text-slate-900 dark:bg-slate-950/50 dark:text-slate-100" aria-label="Recovery codes">
        {codes.map((c) => <li key={c}>{c}</li>)}
      </ul>
      <div className="no-print mt-3 flex flex-wrap gap-2">
        <button type="button" className="btn-secondary px-3 py-1.5 text-xs" onClick={download}><Download className="h-3.5 w-3.5" />Download</button>
        <button type="button" className="btn-secondary px-3 py-1.5 text-xs" onClick={() => copy(text)}>
          {copied ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}{copied ? 'Copied' : 'Copy'}
        </button>
        <button type="button" className="btn-secondary px-3 py-1.5 text-xs" onClick={() => window.print()}><Printer className="h-3.5 w-3.5" />Print</button>
      </div>
    </div>
  );
}
