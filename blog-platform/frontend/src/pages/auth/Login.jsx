import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { errorMessage, fieldErrors } from '../../api/client';
import Seo from '../../components/Seo';
import TextField from '../../components/TextField';
import PasswordField from '../../components/PasswordField';
import { useAuth } from '../../hooks/useAuth';
import AuthLayout from './AuthLayout';
import styles from './Auth.module.css';

/** Only allow redirects to paths inside this site (prevents open redirects). */
const safeNext = (value) => (typeof value === 'string' && value.startsWith('/') && !value.startsWith('//') ? value : '/');

export default function Login() {
  const { login, verifyMfa } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const next = safeNext(location.state?.from || new URLSearchParams(location.search).get('next'));
  const [form, setForm] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [busy, setBusy] = useState(false);
  const [mfa, setMfa] = useState({ active: false, useRecovery: false, value: '' });

  const update = (event) => setForm((prev) => ({ ...prev, [event.target.name]: event.target.value }));

  const submit = async (event) => {
    event.preventDefault();
    setErrors({});
    setFormError('');
    if (!form.email.trim() || !form.password) {
      setErrors({ email: form.email.trim() ? undefined : 'Enter your email address', password: form.password ? undefined : 'Enter your password' });
      return;
    }
    setBusy(true);
    try {
      const result = await login(form.email.trim(), form.password);
      if (result.mfaRequired) {
        setMfa({ active: true, useRecovery: false, value: '' });
        return;
      }
      toast.success(`Welcome back, ${result.name.split(' ')[0]}`);
      navigate(next, { replace: true });
    } catch (error) {
      setErrors(fieldErrors(error));
      setFormError(errorMessage(error));
    } finally {
      setBusy(false);
    }
  };

  const submitCode = async (event) => {
    event.preventDefault();
    setFormError('');
    const value = mfa.value.trim();
    setBusy(true);
    try {
      const user = await verifyMfa(mfa.useRecovery ? { recoveryCode: value } : { code: value });
      toast.success(`Welcome back, ${user.name.split(' ')[0]}`);
      navigate(next, { replace: true });
    } catch (error) {
      if (error?.code === 'MFA_EXPIRED' || error?.code === 'MFA_LOCKED') setMfa({ active: false, useRecovery: false, value: '' });
      setFormError(errorMessage(error));
    } finally {
      setBusy(false);
    }
  };

  if (mfa.active) {
    return (
      <AuthLayout kicker="Account" title="Two-step sign-in" lede="Your account is protected by an authenticator app." panelTitle={mfa.useRecovery ? 'Enter a recovery code' : 'Enter your code'}>
        <Seo title="Two-step sign-in" noindex />
        <form className="form-stack" onSubmit={submitCode} noValidate>
          {formError ? <p className="notice notice-error" role="alert">{formError}</p> : null}
          <TextField
            label={mfa.useRecovery ? 'Recovery code' : '6-digit code from your app'}
            inputMode={mfa.useRecovery ? 'text' : 'numeric'}
            autoComplete="one-time-code"
            maxLength={mfa.useRecovery ? 11 : 6}
            value={mfa.value}
            onChange={(e) => setMfa((m) => ({ ...m, value: e.target.value }))}
            autoFocus
            required
          />
          <div className={styles.inline}>
            <button type="submit" className="btn" disabled={busy || !mfa.value.trim()}>{busy ? 'Checking…' : 'Continue'}</button>
            <button type="button" className="btn btn-ghost btn-small" onClick={() => setMfa((m) => ({ ...m, useRecovery: !m.useRecovery, value: '' }))}>
              {mfa.useRecovery ? 'Use an app code instead' : 'Use a recovery code'}
            </button>
          </div>
        </form>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout
      kicker="Account"
      title="Sign in"
      lede="Pick up where you left off: your drafts, saved stories and collections are waiting."
      panelTitle="Sign in to Wander World"
    >
      <Seo title="Sign in" noindex />
      <form className="form-stack" onSubmit={submit} noValidate>
        {formError ? <p className="notice notice-error" role="alert">{formError}</p> : null}
        <TextField label="Email" name="email" type="email" autoComplete="email" value={form.email} onChange={update} error={errors.email} required />
        <PasswordField value={form.password} onChange={update} error={errors.password} />
        <div className={styles.inline}>
          <button type="submit" className="btn" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
          <Link className="text-link" to="/auth/forgot-password">Forgot your password?</Link>
        </div>
      </form>
      <div className={styles.footer}>
        <p>New here? <Link className="text-link" to="/auth/register" state={location.state}>Create an account</Link></p>
      </div>
    </AuthLayout>
  );
}
