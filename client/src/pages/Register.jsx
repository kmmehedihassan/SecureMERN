import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { api } from '../lib/api';
import { useAuth } from '../lib/auth';
import { Alert, AuthCard, CodeInput, PasswordInput, SubmitButton, TextInput } from '../components/ui';
import { QrPanel, RecoveryCodes } from '../components/TwoFactorSetup';

export default function Register() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: '', password: '', confirm: '' });
  const [setup, setSetup] = useState(null); // { twoFAUri, secret, recoveryCodes }
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  async function onRegister(e) {
    e.preventDefault();
    setError('');
    setFieldErrors({});
    if (form.password !== form.confirm) {
      setFieldErrors({ confirm: 'Passwords do not match' });
      return;
    }
    setLoading(true);
    try {
      setSetup(await api('/auth/register', { method: 'POST', body: { email: form.email, password: form.password }, auth: false }));
    } catch (err) {
      const errors = Object.fromEntries((err.body?.errors || []).map((x) => [x.field, x.message]));
      if (Object.keys(errors).length) setFieldErrors(errors); else setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  // Confirming the first code proves the authenticator works, then signs in.
  async function onVerify(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login({ email: form.email, password: form.password, code: code.trim() });
      navigate('/dashboard', { replace: true, state: { notice: 'Your account is ready and protected with two-factor authentication.' } });
    } catch (err) {
      setError(err.status === 401 ? 'That code did not work. Wait for a new code and try again.' : err.message);
      setCode('');
    } finally {
      setLoading(false);
    }
  }

  if (setup) {
    return (
      <AuthCard wide title="Set up two-factor authentication" subtitle="Your account is created. Link an authenticator app to finish.">
        <div className="space-y-6">
          <QrPanel uri={setup.twoFAUri} secret={setup.secret} />
          <RecoveryCodes codes={setup.recoveryCodes} />
          <form onSubmit={onVerify} className="space-y-4">
            <Alert>{error}</Alert>
            <CodeInput label="Enter the 6-digit code from your app" required value={code} onChange={(e) => setCode(e.target.value)} autoFocus />
            <SubmitButton loading={loading}>Verify &amp; continue</SubmitButton>
          </form>
        </div>
      </AuthCard>
    );
  }

  return (
    <AuthCard title="Create your account" subtitle="Password + authenticator app. No SMS, no tracking.">
      <form onSubmit={onRegister} className="space-y-4">
        <Alert>{error}</Alert>
        <TextInput label="Email" type="email" autoComplete="email" required value={form.email} onChange={set('email')} error={fieldErrors.email} placeholder="you@example.com" autoFocus />
        <PasswordInput
          autoComplete="new-password"
          required
          minLength={10}
          maxLength={128}
          showStrength
          value={form.password}
          onChange={set('password')}
          error={fieldErrors.password}
          hint="At least 10 characters. A passphrase of a few random words works well."
        />
        <PasswordInput label="Confirm password" autoComplete="new-password" required value={form.confirm} onChange={set('confirm')} error={fieldErrors.confirm} />
        <SubmitButton loading={loading}>Create account</SubmitButton>
      </form>
      <p className="mt-6 text-sm text-slate-500">Already registered? <Link to="/login" className="link">Sign in</Link></p>
    </AuthCard>
  );
}
