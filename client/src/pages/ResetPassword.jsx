import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { api } from '../lib/api';
import { Alert, AuthCard, PasswordInput, SubmitButton } from '../components/ui';

export default function ResetPassword() {
  const [params] = useSearchParams();
  const token = params.get('token');
  const navigate = useNavigate();
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  if (!token) {
    return (
      <AuthCard title="Invalid link">
        <Alert>This reset link is missing its token.</Alert>
        <p className="mt-4 text-sm"><Link to="/forgot-password" className="link">Request a new link</Link></p>
      </AuthCard>
    );
  }

  async function onSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await api('/auth/reset-password', { method: 'POST', body: { token, password }, auth: false });
      navigate('/login', { replace: true, state: { notice: res.message } });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthCard title="Choose a new password" subtitle="All your devices will be signed out.">
      <form onSubmit={onSubmit} className="space-y-4">
        <Alert>{error}</Alert>
        <PasswordInput label="New password" autoComplete="new-password" required minLength={10} showStrength value={password} onChange={(e) => setPassword(e.target.value)} autoFocus />
        <SubmitButton loading={loading}>Update password</SubmitButton>
      </form>
    </AuthCard>
  );
}
