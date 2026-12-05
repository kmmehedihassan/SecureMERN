import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import { useAuth } from '../lib/auth';
import { Alert, AuthCard, CodeInput, PasswordInput, SubmitButton, TextInput } from '../components/ui';

export default function Login() {
  const { login, features } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ email: '', password: '', code: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  async function onSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const data = await login({ ...form, code: form.code.trim() });
      navigate(location.state?.from || '/dashboard', {
        replace: true,
        state: data.usedRecoveryCode ? { notice: 'You signed in with a recovery code. Consider generating new codes.' } : undefined,
      });
    } catch (err) {
      setError(err.message);
      setForm((f) => ({ ...f, code: '' }));
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthCard title="Welcome back" subtitle="Sign in with your password and authenticator code.">
      {location.state?.notice && <div className="mb-4"><Alert kind="success">{location.state.notice}</Alert></div>}
      <form onSubmit={onSubmit} className="space-y-4" noValidate={false}>
        <Alert>{error}</Alert>
        <TextInput label="Email" type="email" autoComplete="username" required value={form.email} onChange={set('email')} placeholder="you@example.com" autoFocus />
        <PasswordInput autoComplete="current-password" required value={form.password} onChange={set('password')} />
        <CodeInput
          required
          value={form.code}
          onChange={set('code')}
          hint="6-digit code from your app, or a recovery code like a1b2c-3d4e5."
        />
        <SubmitButton loading={loading}>Sign in</SubmitButton>
      </form>
      <div className="mt-6 flex flex-wrap justify-between gap-2 text-sm">
        <span className="text-slate-500">New here? <Link to="/register" className="link">Create an account</Link></span>
        {features.passwordReset && <Link to="/forgot-password" className="link">Forgot password?</Link>}
      </div>
    </AuthCard>
  );
}
