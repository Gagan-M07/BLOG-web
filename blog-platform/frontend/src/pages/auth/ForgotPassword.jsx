import { useState } from 'react';
import { Link } from 'react-router-dom';
import api, { errorMessage } from '../../api/client';
import Seo from '../../components/Seo';
import TextField from '../../components/TextField';
import AuthLayout from './AuthLayout';
import styles from './Auth.module.css';

export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [sent, setSent] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    setError('');
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) {
      setError('Enter a valid email address');
      return;
    }
    setBusy(true);
    try {
      const data = await api.post('/auth/forgot-password', { email: email.trim() });
      setSent(data.message || 'If an account exists for that address, a reset link is on its way.');
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthLayout
      kicker="Account"
      title="Reset your password"
      lede="Enter the email you signed up with. If it matches an account, we will send a link that is valid for 30 minutes."
      panelTitle="Send a reset link"
    >
      <Seo title="Reset your password" noindex />
      {sent ? (
        <p className="notice notice-success" role="status">{sent}</p>
      ) : (
        <form className="form-stack" onSubmit={submit} noValidate>
          <TextField label="Email" type="email" name="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} error={error} required />
          <button type="submit" className="btn" disabled={busy}>{busy ? 'Sending…' : 'Send reset link'}</button>
        </form>
      )}
      <div className={styles.footer}>
        <p>Remembered it? <Link className="text-link" to="/auth/login">Back to sign in</Link></p>
      </div>
    </AuthLayout>
  );
}
