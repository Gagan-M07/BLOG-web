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
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const next = safeNext(location.state?.from || new URLSearchParams(location.search).get('next'));
  const [form, setForm] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [busy, setBusy] = useState(false);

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
      const user = await login(form.email.trim(), form.password);
      toast.success(`Welcome back, ${user.name.split(' ')[0]}`);
      navigate(next, { replace: true });
    } catch (error) {
      setErrors(fieldErrors(error));
      setFormError(errorMessage(error));
    } finally {
      setBusy(false);
    }
  };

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
