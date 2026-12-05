import { useState } from 'react';
import { Link } from 'react-router';
import { api } from '../lib/api';
import { Alert, AuthCard, SubmitButton, TextInput } from '../components/ui';

export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [done, setDone] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function onSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await api('/auth/forgot-password', { method: 'POST', body: { email }, auth: false });
      setDone(res.message);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthCard title="Reset your password" subtitle="We'll email you a link that's valid for 30 minutes.">
      {done ? (
        <Alert kind="success">{done}</Alert>
      ) : (
        <form onSubmit={onSubmit} className="space-y-4">
          <Alert>{error}</Alert>
          <TextInput label="Email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} autoFocus />
          <SubmitButton loading={loading}>Send reset link</SubmitButton>
        </form>
      )}
      <p className="mt-6 text-sm"><Link to="/login" className="link">Back to sign in</Link></p>
    </AuthCard>
  );
}
