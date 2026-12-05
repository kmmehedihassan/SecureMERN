import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { KeyRound, LifeBuoy, MonitorSmartphone, Smartphone, Trash2 } from 'lucide-react';
import { api } from '../lib/api';
import { useAuth } from '../lib/auth';
import { useToast } from '../lib/toast';
import { useResource } from '../lib/useResource';
import { usePageTitle } from '../lib/usePageTitle';
import { timeAgo } from '../lib/format';
import { Alert, Button, ConfirmDialog, PasswordInput, SubmitButton } from '../components/ui';
import { QrPanel, RecoveryCodes } from '../components/TwoFactorSetup';
import OtpInput from '../components/OtpInput';
import SessionList, { SessionListSkeleton } from '../components/SessionList';

const SECTIONS = [
  ['password', 'Password', KeyRound],
  ['authenticator', 'Authenticator app', Smartphone],
  ['recovery', 'Recovery codes', LifeBuoy],
  ['devices', 'Devices', MonitorSmartphone],
  ['delete', 'Delete account', Trash2],
];

function Section({ id, title, description, children, danger = false }) {
  return (
    <section id={id} className={`card scroll-mt-24 ${danger ? 'border-rose-200 dark:border-rose-900/60' : ''}`} aria-labelledby={`${id}-title`}>
      <h2 id={`${id}-title`} className={`text-lg font-semibold ${danger ? 'text-rose-700 dark:text-rose-400' : 'text-slate-900 dark:text-white'}`}>{title}</h2>
      <p className="mt-1 mb-5 text-sm text-slate-500">{description}</p>
      {children}
    </section>
  );
}

/** Runs an async action, tracking loading and an inline error. */
function useAction() {
  const [state, setState] = useState({ loading: false, error: '' });
  const run = async (fn) => {
    setState({ loading: true, error: '' });
    try {
      const result = await fn();
      setState({ loading: false, error: '' });
      return result ?? true;
    } catch (err) {
      setState({ loading: false, error: err.message });
      return false;
    }
  };
  return [state, run];
}

function ChangePassword() {
  const { setUser, user } = useAuth();
  const toast = useToast();
  const [form, setForm] = useState({ currentPassword: '', newPassword: '', confirm: '' });
  const [state, run] = useAction();
  const [mismatch, setMismatch] = useState(false);

  async function onSubmit(e) {
    e.preventDefault();
    if (form.newPassword !== form.confirm) { setMismatch(true); return; }
    setMismatch(false);
    const res = await run(() => api('/account/password', { method: 'POST', body: { currentPassword: form.currentPassword, newPassword: form.newPassword } }));
    if (res) {
      setUser({ ...user, passwordChangedAt: new Date().toISOString() });
      setForm({ currentPassword: '', newPassword: '', confirm: '' });
      toast.success(`Password changed.${res.revokedSessions ? ` ${res.revokedSessions} other device(s) were signed out.` : ''}`);
    }
  }

  return (
    <form className="max-w-md space-y-4" onSubmit={onSubmit}>
      <Alert>{state.error}</Alert>
      <PasswordInput label="Current password" autoComplete="current-password" required value={form.currentPassword} onChange={(e) => setForm({ ...form, currentPassword: e.target.value })} />
      <PasswordInput label="New password" autoComplete="new-password" required minLength={10} showStrength email={user.email} value={form.newPassword} onChange={(e) => setForm({ ...form, newPassword: e.target.value })} />
      <PasswordInput label="Confirm new password" autoComplete="new-password" required value={form.confirm} error={mismatch ? "Passwords don't match" : undefined} onChange={(e) => setForm({ ...form, confirm: e.target.value })} />
      <SubmitButton loading={state.loading} className="btn-primary">Update password</SubmitButton>
    </form>
  );
}

function RotateAuthenticator() {
  const { setUser, user } = useAuth();
  const toast = useToast();
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [setup, setSetup] = useState(null);
  const [codes, setCodes] = useState(null);
  const [state, run] = useAction();

  async function confirm(value = code) {
    if (state.loading) return;
    const res = await run(() => api('/account/2fa/confirm', { method: 'POST', body: { code: value } }));
    if (res) {
      setCodes(res.recoveryCodes);
      setUser(res.user);
      toast.success('New authenticator linked. Your old one no longer works.');
    } else {
      setCode('');
    }
  }

  if (codes) {
    return (
      <div className="space-y-4">
        <Alert kind="success">Your new authenticator is active. Because your recovery codes were also replaced, save the new set below.</Alert>
        <RecoveryCodes codes={codes} email={user.email} />
        <Button className="btn-secondary" onClick={() => { setCodes(null); setSetup(null); setCode(''); }}>Done</Button>
      </div>
    );
  }

  if (setup) {
    return (
      <div className="space-y-5">
        <QrPanel uri={setup.twoFAUri} secret={setup.secret} />
        <form className="max-w-sm space-y-4" onSubmit={(e) => { e.preventDefault(); confirm(); }}>
          <Alert>{state.error}</Alert>
          <div>
            <p className="label">Code from the new authenticator</p>
            <OtpInput value={code} onChange={setCode} onComplete={confirm} disabled={state.loading} invalid={Boolean(state.error)} autoFocus />
          </div>
          <div className="flex gap-2">
            <SubmitButton loading={state.loading} disabled={code.length < 6} className="btn-primary">Confirm &amp; switch</SubmitButton>
            <Button className="btn-secondary" onClick={() => setSetup(null)}>Cancel</Button>
          </div>
        </form>
        <p className="text-xs text-slate-500">Your current authenticator keeps working until you confirm. This setup expires in 10 minutes.</p>
      </div>
    );
  }

  return (
    <form
      className="max-w-md space-y-4"
      onSubmit={async (e) => {
        e.preventDefault();
        const res = await run(() => api('/account/2fa/setup', { method: 'POST', body: { password } }));
        if (res) { setSetup(res); setPassword(''); }
      }}
    >
      <Alert>{state.error}</Alert>
      <PasswordInput label="Confirm your password to continue" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
      <SubmitButton loading={state.loading} className="btn-primary">Link a new authenticator</SubmitButton>
    </form>
  );
}

function RegenerateCodes() {
  const { setUser, user } = useAuth();
  const toast = useToast();
  const [password, setPassword] = useState('');
  const [codes, setCodes] = useState(null);
  const [state, run] = useAction();
  if (codes) {
    return (
      <div className="space-y-4">
        <RecoveryCodes codes={codes} email={user.email} />
        <Button className="btn-secondary" onClick={() => setCodes(null)}>Done</Button>
      </div>
    );
  }
  return (
    <form
      className="max-w-md space-y-4"
      onSubmit={async (e) => {
        e.preventDefault();
        const res = await run(() => api('/account/recovery-codes', { method: 'POST', body: { password } }));
        if (res) {
          setCodes(res.recoveryCodes);
          setUser(res.user);
          setPassword('');
          toast.success('New recovery codes generated. Your old codes no longer work.');
        }
      }}
    >
      <div className="flex gap-1.5" aria-label={`${user.recoveryCodesRemaining} of 8 codes unused`}>
        {Array.from({ length: 8 }, (_, i) => (
          <span key={i} className={`h-2 flex-1 rounded-full ${i < user.recoveryCodesRemaining ? 'bg-indigo-500' : 'bg-slate-200 dark:bg-slate-700'}`} />
        ))}
      </div>
      <Alert>{state.error}</Alert>
      <PasswordInput label="Confirm your password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
      <SubmitButton loading={state.loading} className="btn-secondary">Generate new codes</SubmitButton>
    </form>
  );
}

function Devices() {
  const sessions = useResource('/account/sessions');
  if (sessions.error) return <Alert>{sessions.error.message}</Alert>;
  return sessions.data ? <SessionList sessions={sessions.data} onChange={sessions.reload} /> : <SessionListSkeleton />;
}

function DeleteAccount() {
  const { signedOut, user } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [password, setPassword] = useState('');
  const [confirmText, setConfirmText] = useState('');
  const [open, setOpen] = useState(false);
  const [state, run] = useAction();
  const matches = confirmText.trim().toLowerCase() === user.email;

  async function onDelete() {
    const ok = await run(() => api('/account', { method: 'DELETE', body: { password } }));
    setOpen(false);
    if (ok) {
      signedOut();
      toast.info('Your account and all its data have been deleted.');
      navigate('/', { replace: true });
    }
  }

  return (
    <form className="max-w-md space-y-4" onSubmit={(e) => { e.preventDefault(); if (matches) setOpen(true); }}>
      <Alert>{state.error}</Alert>
      <PasswordInput label="Password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
      <div>
        <label htmlFor="confirm-delete" className="label">Type <b className="font-semibold">{user.email}</b> to confirm</label>
        <input id="confirm-delete" className="input" autoComplete="off" value={confirmText} onChange={(e) => setConfirmText(e.target.value)} />
      </div>
      <Button type="submit" className="btn-danger" disabled={!matches || !password}>
        <Trash2 className="h-4 w-4" />Delete my account
      </Button>
      <ConfirmDialog open={open} danger title="Delete your account permanently?" confirmLabel="Yes, delete everything" loading={state.loading} onClose={() => setOpen(false)} onConfirm={onDelete}>
        Your account, devices and sign-in history will be erased immediately. This cannot be undone.
      </ConfirmDialog>
    </form>
  );
}

export default function Security() {
  usePageTitle('Security settings');
  const { user } = useAuth();
  const { hash } = useLocation();

  // React Router doesn't scroll to #anchors on its own.
  useEffect(() => {
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [hash]);

  return (
    <main id="main" className="mx-auto max-w-6xl px-4 py-8 animate-fade-up">
      <div className="mb-8">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-white">Security settings</h1>
        <p className="mt-1 text-sm text-slate-500">Manage how you sign in to {user.email}.</p>
      </div>
      <div className="grid gap-8 lg:grid-cols-[14rem_1fr]">
        <nav aria-label="Security sections" className="lg:sticky lg:top-24 lg:self-start">
          <ul className="flex gap-1 overflow-x-auto pb-1 lg:flex-col lg:overflow-visible">
            {SECTIONS.map(([id, label, Icon]) => (
              <li key={id} className="shrink-0">
                <a
                  href={`#${id}`}
                  className={`flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium whitespace-nowrap transition ${
                    hash === `#${id}` ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/70 dark:text-indigo-300'
                      : 'text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800'} ${id === 'delete' ? 'lg:mt-4 lg:text-rose-600 dark:lg:text-rose-400' : ''}`}
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />{label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <div className="min-w-0 space-y-6">
          <Section id="password" title="Password" description={`Last changed ${timeAgo(user.passwordChangedAt)}. Changing it signs out every other device.`}>
            <ChangePassword />
          </Section>
          <Section id="authenticator" title="Authenticator app" description="Moving to a new phone? Link a new authenticator app. The old one keeps working until the new one is confirmed.">
            <RotateAuthenticator />
          </Section>
          <Section id="recovery" title="Recovery codes" description={`${user.recoveryCodesRemaining} of 8 codes unused. A new set replaces all old codes.`}>
            <RegenerateCodes />
          </Section>
          <Section id="devices" title="Devices" description="Everywhere you're signed in. Sign out any device you don't recognise, then change your password.">
            <Devices />
          </Section>
          <Section id="delete" danger title="Delete account" description="Permanently erase your account, devices and sign-in history.">
            <DeleteAccount />
          </Section>
        </div>
      </div>
    </main>
  );
}
