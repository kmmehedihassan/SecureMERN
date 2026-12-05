import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { KeyRound, LinkIcon } from 'lucide-react';
import { api } from '../lib/api';
import { usePageTitle } from '../lib/usePageTitle';
import { Alert, AuthCard, PasswordInput, SubmitButton } from '../components/ui';

export default function ResetPassword() {
  usePageTitle('Choose a new password');
  const [params] = useSearchParams();
  const token = params.get('token');
  const navigate = useNavigate();
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  if (!token) {
    return (
      <AuthCard icon={LinkIcon} title="This link doesn't work" footer={<Link to="/forgot-password" className="link">Request a new link</Link>}>
        <Alert>The reset link is incomplete. Copy the full link from the email, or request a new one.</Alert>
      </AuthCard>
    );
  }

  async function onSubmit(e) {
    e.preventDefault();
    setError('');
    if (password !== confirm) {
      setError("Passwords don't match");
      return;
    }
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
    <AuthCard icon={KeyRound} title="Choose a new password" subtitle="For your security, every device will be signed out.">
      <form onSubmit={onSubmit} className="space-y-4">
        <Alert>{error}</Alert>
        <PasswordInput label="New password" autoComplete="new-password" required minLength={10} showStrength value={password} onChange={(e) => setPassword(e.target.value)} autoFocus />
        <PasswordInput label="Confirm new password" autoComplete="new-password" required value={confirm} onChange={(e) => setConfirm(e.target.value)} />
        <SubmitButton loading={loading}>Update password</SubmitButton>
      </form>
    </AuthCard>
  );
}
