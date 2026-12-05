import { useState } from 'react';
import { Link } from 'react-router';
import { ArrowLeft, MailCheck, MailQuestion } from 'lucide-react';
import { api } from '../lib/api';
import { usePageTitle } from '../lib/usePageTitle';
import { Alert, AuthCard, SubmitButton, TextInput } from '../components/ui';

export default function ForgotPassword() {
  usePageTitle('Reset password');
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function onSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await api('/auth/forgot-password', { method: 'POST', body: { email }, auth: false });
      setSent(true);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  const back = <Link to="/login" className="link inline-flex items-center gap-1"><ArrowLeft className="h-3.5 w-3.5" />Back to sign in</Link>;

  if (sent) {
    return (
      <AuthCard icon={MailCheck} title="Check your inbox" footer={back}>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          If <b className="font-medium text-slate-800 dark:text-slate-200">{email}</b> is registered, we sent a link to reset your password.
          It expires in 30 minutes. Don't forget to check your spam folder.
        </p>
        <button type="button" className="btn-secondary mt-6 w-full" onClick={() => setSent(false)}>Use a different email</button>
      </AuthCard>
    );
  }

  return (
    <AuthCard icon={MailQuestion} title="Forgot your password?" subtitle="Enter your email and we'll send you a reset link." footer={back}>
      <form onSubmit={onSubmit} className="space-y-4">
        <Alert>{error}</Alert>
        <TextInput label="Email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} autoFocus />
        <SubmitButton loading={loading}>Send reset link</SubmitButton>
      </form>
      <p className="mt-4 text-xs text-slate-500">You'll still need your authenticator app to sign in after resetting.</p>
    </AuthCard>
  );
}
