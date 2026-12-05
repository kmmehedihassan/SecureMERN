import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import { ArrowLeft, KeyRound, LockKeyhole, ShieldAlert, Smartphone } from 'lucide-react';
import { useAuth } from '../lib/auth';
import { useToast } from '../lib/toast';
import { usePageTitle } from '../lib/usePageTitle';
import { Alert, AuthCard, PasswordInput, SubmitButton, TextInput } from '../components/ui';
import OtpInput from '../components/OtpInput';

export default function Login() {
  usePageTitle('Sign in');
  const { login, verifyMfa, features } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const [step, setStep] = useState('password'); // 'password' | 'code'
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [mfaToken, setMfaToken] = useState(null);
  const [code, setCode] = useState('');
  const [useRecovery, setUseRecovery] = useState(false);
  const [error, setError] = useState(null); // { message, locked? }
  const [loading, setLoading] = useState(false);
  const submitting = useRef(false);

  // Show a one-off notice passed via navigation (e.g. after sign-out / reset).
  const notice = location.state?.notice;
  useEffect(() => {
    if (notice) {
      toast.success(notice);
      navigate(location.pathname, { replace: true, state: { from: location.state?.from } });
    }
  }, [notice, toast, navigate, location.pathname, location.state?.from]);

  function finish(data) {
    if (data.usedRecoveryCode) {
      toast.warning(`Signed in with a recovery code. ${data.user.recoveryCodesRemaining} left. Consider generating a new set.`, { duration: 8000 });
    } else {
      toast.success('Welcome back!');
    }
    navigate(location.state?.from || '/dashboard', { replace: true });
  }

  async function onPassword(e) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const data = await login({ email, password });
      setMfaToken(data.mfaToken);
      setStep('code');
    } catch (err) {
      setError({ message: err.message, locked: err.status === 423 });
    } finally {
      setLoading(false);
    }
  }

  async function onCode(value = code) {
    if (submitting.current) return;
    submitting.current = true;
    setError(null);
    setLoading(true);
    try {
      finish(await verifyMfa(mfaToken, value.trim()));
    } catch (err) {
      if (err.body?.code === 'MFA_EXPIRED') {
        setStep('password');
        setPassword('');
      }
      setError({ message: err.message, locked: err.status === 423 });
      setCode('');
    } finally {
      setLoading(false);
      submitting.current = false;
    }
  }

  const errorBox = error && (
    <Alert icon={error.locked ? ShieldAlert : undefined}>
      {error.message}
      {error.locked && features.passwordReset && <> You can also <Link to="/forgot-password" className="underline">reset your password</Link>.</>}
    </Alert>
  );

  if (step === 'code') {
    return (
      <AuthCard
        icon={useRecovery ? KeyRound : Smartphone}
        title={useRecovery ? 'Use a recovery code' : 'Two-factor authentication'}
        subtitle={useRecovery
          ? 'Enter one of the recovery codes you saved when you set up your account. Each code works once.'
          : <>Open your authenticator app and enter the 6-digit code for <b className="font-medium text-slate-700 dark:text-slate-300">{email}</b>.</>}
        footer={<button type="button" className="link inline-flex items-center gap-1" onClick={() => { setStep('password'); setError(null); setCode(''); }}><ArrowLeft className="h-3.5 w-3.5" />Use a different account</button>}
      >
        <form className="space-y-5" onSubmit={(e) => { e.preventDefault(); onCode(); }}>
          {errorBox}
          {useRecovery ? (
            <TextInput
              label="Recovery code"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="a1b2c-3d4e5"
              autoComplete="off"
              spellCheck={false}
              autoFocus
              required
              className="input font-mono tracking-wider"
            />
          ) : (
            <OtpInput value={code} onChange={setCode} onComplete={onCode} disabled={loading} invalid={Boolean(error)} autoFocus />
          )}
          <SubmitButton loading={loading} disabled={!useRecovery && code.length < 6}>Verify</SubmitButton>
        </form>
        <button
          type="button"
          className="mt-5 text-sm link"
          onClick={() => { setUseRecovery((v) => !v); setCode(''); setError(null); }}
        >
          {useRecovery ? 'Use your authenticator app instead' : "Lost your phone? Use a recovery code"}
        </button>
      </AuthCard>
    );
  }

  return (
    <AuthCard
      icon={LockKeyhole}
      title="Welcome back"
      subtitle="Sign in to your SecureMERN account."
      footer={<>New here? <Link to="/register" className="link">Create an account</Link></>}
    >
      <form onSubmit={onPassword} className="space-y-4">
        {errorBox}
        <TextInput label="Email" type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" autoFocus />
        <PasswordInput
          autoComplete="current-password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          action={features.passwordReset && <Link to="/forgot-password" className="text-xs link">Forgot password?</Link>}
        />
        <SubmitButton loading={loading}>Continue</SubmitButton>
      </form>
    </AuthCard>
  );
}
