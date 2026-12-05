import { useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';

/** QR code + manual-entry secret for an otpauth:// URI. */
export function QrPanel({ uri, secret }) {
  const [copied, setCopied] = useState(false);
  const pretty = secret.replace(/(.{4})/g, '$1 ').trim();
  const copy = async () => {
    await navigator.clipboard?.writeText(secret);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };
  return (
    <div className="flex flex-col items-center gap-3 sm:flex-row sm:items-start sm:gap-5">
      <div className="shrink-0 rounded-xl bg-white p-3 shadow-sm ring-1 ring-slate-200">
        <QRCodeSVG value={uri} size={168} marginSize={0} title="Authenticator QR code" />
      </div>
      <div className="text-sm text-slate-600 dark:text-slate-300">
        <ol className="list-decimal space-y-1 pl-5">
          <li>Open an authenticator app (Google Authenticator, Authy, 1Password, Bitwarden…).</li>
          <li>Add an account and scan this QR code.</li>
          <li>Can&apos;t scan? Enter this key manually:</li>
        </ol>
        <div className="mt-2 flex items-center gap-2">
          <code className="rounded bg-slate-100 px-2 py-1 font-mono text-xs break-all dark:bg-slate-800">{pretty}</code>
          <button type="button" className="text-xs link" onClick={copy}>{copied ? 'Copied' : 'Copy'}</button>
        </div>
      </div>
    </div>
  );
}

/** Shows single-use recovery codes with copy/download helpers. */
export function RecoveryCodes({ codes }) {
  const [copied, setCopied] = useState(false);
  const text = codes.join('\n');
  const download = () => {
    const url = URL.createObjectURL(new Blob([`SecureMERN recovery codes\n\n${text}\n`], { type: 'text/plain' }));
    const a = Object.assign(document.createElement('a'), { href: url, download: 'securemern-recovery-codes.txt' });
    a.click();
    URL.revokeObjectURL(url);
  };
  return (
    <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 dark:border-amber-800 dark:bg-amber-950/40">
      <p className="text-sm font-semibold text-amber-900 dark:text-amber-200">Save your recovery codes</p>
      <p className="mt-1 text-xs text-amber-800 dark:text-amber-300">
        Each code works once if you lose your phone. They won&apos;t be shown again.
      </p>
      <ul className="mt-3 grid grid-cols-2 gap-x-6 gap-y-1 font-mono text-sm text-slate-900 dark:text-slate-100">
        {codes.map((c) => <li key={c}>{c}</li>)}
      </ul>
      <div className="mt-3 flex gap-2">
        <button type="button" className="btn-secondary py-1 text-xs" onClick={download}>Download</button>
        <button
          type="button"
          className="btn-secondary py-1 text-xs"
          onClick={async () => { await navigator.clipboard?.writeText(text); setCopied(true); }}
        >
          {copied ? 'Copied' : 'Copy'}
        </button>
      </div>
    </div>
  );
}
