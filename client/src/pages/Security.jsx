import { useState } from 'react';
import { useNavigate } from 'react-router';
import { api } from '../lib/api';
import { useAuth } from '../lib/auth';
import { Alert, CodeInput, PasswordInput, SubmitButton } from '../components/ui';
import { QrPanel, RecoveryCodes } from '../components/TwoFactorSetup';

function Section({ title, description, children, danger = false }) {
  return (
    <section className={`card ${danger ? 'border-rose-200 dark:border-rose-900' : ''}`}>
      <h2 className={`font-semibold ${danger ? 'text-rose-700 dark:text-rose-400' : 'text-slate-900 dark:text-white'}`}>{title}</h2>
      <p className="mt-1 mb-4 text-sm text-slate-500">{description}</p>
      {children}
    </section>
  );
}

/** Small hook for a form that POSTs and tracks loading / error / success. */
function useAction() {
  const [state, setState] = useState({ loading: false, error: '', success: '' });
  const run = async (fn) => {
    setState({ loading: true, error: '', success: '' });
    try {
      const success = await fn();
      setState({ loading: false, error: '', success: success || '' });
      return true;
    } catch (err) {
      setState({ loading: false, error: err.message, success: '' });
      return false;
    }
  };
  return [state, run];
}

function ChangePassword() {
  const [form, setForm] = useState({ currentPassword: '', newPassword: '' });
  const [state, run] = useAction();
  const { setUser, user } = useAuth();
  return (
    <form
      className="space-y-4"
      onSubmit={async (e) => {
        e.preventDefault();
        const ok = await run(async () => {
          const res = await api('/account/password', { method: 'POST', body: form });
          setUser({ ...user, passwordChangedAt: new Date().toISOString() });
          return `Password changed.${res.revokedSessions ? ` Signed out ${res.revokedSessions} other device(s).` : ''}`;
        });
        if (ok) setForm({ currentPassword: '', newPassword: '' });
      }}
    >
      <Alert>{state.error}</Alert>
      <Alert kind="success">{state.success}</Alert>
      <PasswordInput label="Current password" autoComplete="current-password" required value={form.currentPassword} onChange={(e) => setForm({ ...form, currentPassword: e.target.value })} />
      <PasswordInput label="New password" autoComplete="new-password" required minLength={10} showStrength value={form.newPassword} onChange={(e) => setForm({ ...form, newPassword: e.target.value })} />
      <SubmitButton loading={state.loading} className="btn-primary">Change password</SubmitButton>
    </form>
  );
}

function RotateAuthenticator() {
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [setup, setSetup] = useState(null);
  const [codes, setCodes] = useState(null);
  const [state, run] = useAction();
  const { setUser, user } = useAuth();

  if (codes) {
    return (
      <div className="space-y-4">
        <Alert kind="success">Your new authenticator is active. The old one no longer works.</Alert>
        <RecoveryCodes codes={codes} />
      </div>
    );
  }

  if (setup) {
    return (
      <form
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          run(async () => {
            const res = await api('/account/2fa/confirm', { method: 'POST', body: { code: code.trim() } });
            setCodes(res.recoveryCodes);
            setUser({ ...user, recoveryCodesRemaining: res.recoveryCodes.length });
          });
        }}
      >
        <QrPanel uri={setup.twoFAUri} secret={setup.secret} />
        <Alert>{state.error}</Alert>
        <CodeInput label="Code from the new authenticator" required value={code} onChange={(e) => setCode(e.target.value)} autoFocus />
        <div className="flex gap-2">
          <SubmitButton loading={state.loading} className="btn-primary">Confirm &amp; switch</SubmitButton>
          <button type="button" className="btn-secondary" onClick={() => setSetup(null)}>Cancel</button>
        </div>
      </form>
    );
  }

  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        run(async () => {
          setSetup(await api('/account/2fa/setup', { method: 'POST', body: { password } }));
          setPassword('');
        });
      }}
    >
      <Alert>{state.error}</Alert>
      <PasswordInput label="Confirm your password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
      <SubmitButton loading={state.loading} className="btn-primary">Set up new authenticator</SubmitButton>
    </form>
  );
}

function RegenerateCodes() {
  const [password, setPassword] = useState('');
  const [codes, setCodes] = useState(null);
  const [state, run] = useAction();
  const { setUser, user } = useAuth();
  if (codes) return <RecoveryCodes codes={codes} />;
  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        run(async () => {
          const res = await api('/account/recovery-codes', { method: 'POST', body: { password } });
          setCodes(res.recoveryCodes);
          setUser({ ...user, recoveryCodesRemaining: res.recoveryCodes.length });
        });
      }}
    >
      <Alert>{state.error}</Alert>
      <PasswordInput label="Confirm your password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
      <SubmitButton loading={state.loading} className="btn-secondary">Generate new codes</SubmitButton>
    </form>
  );
}

function DeleteAccount() {
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [state, run] = useAction();
  const { signedOut, user } = useAuth();
  const navigate = useNavigate();
  return (
    <form
      className="space-y-4"
      onSubmit={async (e) => {
        e.preventDefault();
        if (confirm.trim().toLowerCase() !== user.email) return;
        const ok = await run(() => api('/account', { method: 'DELETE', body: { password } }));
        if (ok) {
          signedOut();
          navigate('/register', { replace: true });
        }
      }}
    >
      <Alert>{state.error}</Alert>
      <PasswordInput label="Password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
      <div>
        <label htmlFor="confirm-delete" className="label">Type your email to confirm</label>
        <input id="confirm-delete" className="input" value={confirm} onChange={(e) => setConfirm(e.target.value)} placeholder={user.email} />
      </div>
      <button type="submit" className="btn-danger" disabled={state.loading || confirm.trim().toLowerCase() !== user.email}>
        Delete my account
      </button>
    </form>
  );
}

export default function Security() {
  const { user } = useAuth();
  return (
    <main className="mx-auto max-w-3xl space-y-6 px-4 py-8 animate-fade-up">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">Security settings</h1>
        <p className="text-sm text-slate-500">Password last changed {new Date(user.passwordChangedAt).toLocaleDateString()}.</p>
      </div>
      <Section title="Change password" description="Other devices are signed out when your password changes.">
        <ChangePassword />
      </Section>
      <Section title="Authenticator app" description="Move to a new phone or app. Your current authenticator keeps working until the new one is confirmed.">
        <RotateAuthenticator />
      </Section>
      <Section title="Recovery codes" description={`${user.recoveryCodesRemaining} of 8 unused. Generating new codes invalidates the old ones.`}>
        <RegenerateCodes />
      </Section>
      <Section danger title="Delete account" description="Permanently erases your account, sessions and sign-in history. This cannot be undone.">
        <DeleteAccount />
      </Section>
    </main>
  );
}
