import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { ArrowRight, Info, UserPlus } from 'lucide-react';
import { api } from '../lib/api';
import { useAuth } from '../lib/auth';
import { useToast } from '../lib/toast';
import { usePageTitle } from '../lib/usePageTitle';
import { Alert, AuthCard, PasswordInput, SubmitButton, TextInput } from '../components/ui';
import { QrPanel, RecoveryCodes } from '../components/TwoFactorSetup';
import OtpInput from '../components/OtpInput';
import Stepper from '../components/Stepper';

const STEPS = ['Account', 'Authenticator', 'Recovery codes'];

export default function Register() {
  usePageTitle('Create account');
  const { completeLogin } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [step, setStep] = useState(0);
  const [form, setForm] = useState({ email: '', password: '', confirm: '' });
  const [setup, setSetup] = useState(null); // { twoFAUri, secret, recoveryCodes }
  const [session, setSession] = useState(null); // login response held until codes are saved
  const [code, setCode] = useState('');
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  async function onRegister(e) {
    e.preventDefault();
    setError('');
    setFieldErrors({});
    if (form.password !== form.confirm) {
      setFieldErrors({ confirm: "Passwords don't match" });
      return;
    }
    setLoading(true);
    try {
      setSetup(await api('/auth/register', { method: 'POST', body: { email: form.email, password: form.password }, auth: false }));
      setStep(1);
    } catch (err) {
      const errors = Object.fromEntries((err.body?.errors || []).map((x) => [x.field, x.message]));
      if (Object.keys(errors).length) setFieldErrors(errors);
      else if (err.status === 409) setFieldErrors({ email: err.message });
      else setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  // Verifying the first code proves the authenticator works and opens a session,
  // which we hold back until the recovery codes have been saved.
  async function onVerify(value = code) {
    if (loading) return;
    setError('');
    setLoading(true);
    try {
      const data = await api('/auth/login', { method: 'POST', body: { email: form.email, password: form.password, code: value }, auth: false });
      setSession(data);
      setStep(2);
    } catch (err) {
      setError(err.status === 401 ? "That code didn't match. Wait for the next code in your app and try again." : err.message);
      setCode('');
    } finally {
      setLoading(false);
    }
  }

  function onFinish() {
    completeLogin(session);
    toast.success('Your account is ready and protected with two-factor authentication.');
    navigate('/dashboard', { replace: true });
  }

  return (
    <AuthCard
      wide
      icon={step === 0 ? UserPlus : undefined}
      title={['Create your account', 'Link your authenticator app', 'Save your recovery codes'][step]}
      subtitle={[
        'Free, private, and protected by two-factor authentication.',
        'Scan the QR code, then enter the 6-digit code your app shows.',
        "If you lose your phone, these codes are the only way back in. They won't be shown again.",
      ][step]}
      footer={step === 0 && <>Already have an account? <Link to="/login" className="link">Sign in</Link></>}
    >
      <Stepper steps={STEPS} current={step} />

      {step === 0 && (
        <form onSubmit={onRegister} className="space-y-4">
          <Alert>{error}</Alert>
          <TextInput label="Email" type="email" autoComplete="email" required value={form.email} onChange={set('email')} error={fieldErrors.email} placeholder="you@example.com" autoFocus />
          <PasswordInput
            autoComplete="new-password"
            required
            minLength={10}
            maxLength={128}
            showStrength
            email={form.email}
            value={form.password}
            onChange={set('password')}
            error={fieldErrors.password}
            hint="Tip: a passphrase of 3–4 random words is strong and easy to remember."
          />
          <PasswordInput label="Confirm password" autoComplete="new-password" required value={form.confirm} onChange={set('confirm')} error={fieldErrors.confirm} />
          <SubmitButton loading={loading}>Continue <ArrowRight className="h-4 w-4" /></SubmitButton>
        </form>
      )}

      {step === 1 && setup && (
        <div className="space-y-6">
          <QrPanel uri={setup.twoFAUri} secret={setup.secret} />
          <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); onVerify(); }}>
            <Alert>{error}</Alert>
            <div>
              <p className="label">Enter the 6-digit code</p>
              <OtpInput value={code} onChange={setCode} onComplete={onVerify} disabled={loading} invalid={Boolean(error)} autoFocus />
            </div>
            <SubmitButton loading={loading} disabled={code.length < 6}>Verify code</SubmitButton>
          </form>
          <Alert kind="info" icon={Info}>Keep this page open until setup is finished.</Alert>
        </div>
      )}

      {step === 2 && setup && (
        <div className="space-y-5">
          <RecoveryCodes codes={setup.recoveryCodes} email={form.email} />
          <label className="flex cursor-pointer items-start gap-3 rounded-lg p-1 text-sm text-slate-700 dark:text-slate-300">
            <input type="checkbox" checked={saved} onChange={(e) => setSaved(e.target.checked)} className="mt-0.5 h-4 w-4 rounded border-slate-300 accent-indigo-600" />
            I've saved my recovery codes somewhere safe.
          </label>
          <button type="button" className="btn-primary w-full" disabled={!saved} onClick={onFinish}>
            Go to my dashboard <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      )}
    </AuthCard>
  );
}
