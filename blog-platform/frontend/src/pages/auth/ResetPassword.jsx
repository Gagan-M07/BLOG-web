import { useState } from 'react';
import { Link, useNavigate, useParams, useLocation } from 'react-router-dom';
import toast from 'react-hot-toast';
import api, { errorMessage, fieldErrors } from '../../api/client';
import Seo from '../../components/Seo';
import PasswordField from '../../components/PasswordField';
import PasswordRules from '../../components/PasswordRules';
import { useAuth } from '../../hooks/useAuth';
import { passwordProblems } from '../../utils/password';
import AuthLayout from './AuthLayout';
import styles from './Auth.module.css';

export default function ResetPassword() {
  const { token: legacyToken } = useParams();
  const { hash } = useLocation();
  const token = new URLSearchParams(hash.slice(1)).get('token') || legacyToken;
  const { refresh } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ password: '', confirmPassword: '' });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [busy, setBusy] = useState(false);
  const tokenLooksValid = /^[a-f0-9]{64}$/i.test(token || '');

  const update = (event) => setForm((prev) => ({ ...prev, [event.target.name]: event.target.value }));

  const submit = async (event) => {
    event.preventDefault();
    setFormError('');
    const found = {};
    if (passwordProblems(form.password).length) found.password = 'Your password does not meet every rule below';
    if (form.password !== form.confirmPassword) found.confirmPassword = 'Passwords do not match';
    setErrors(found);
    if (Object.keys(found).length) return;
    setBusy(true);
    try {
      await api.post('/auth/reset-password', { ...form, token });
      await refresh();
      toast.success('Password updated. Sign in with your new password.');
      navigate('/auth/login', { replace: true });
    } catch (error) {
      setErrors(fieldErrors(error));
      setFormError(errorMessage(error));
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthLayout kicker="Account" title="Choose a new password" lede="Signing in with the new password ends every other session on your account." panelTitle="New password">
      <Seo title="Choose a new password" noindex />
      {!tokenLooksValid ? (
        <p className="notice notice-error" role="alert">This reset link is incomplete. Copy the whole link from the email, or request a new one.</p>
      ) : (
        <form className="form-stack" onSubmit={submit} noValidate>
          {formError ? <p className="notice notice-error" role="alert">{formError}</p> : null}
          <PasswordField label="New password" value={form.password} onChange={update} error={errors.password} autoComplete="new-password" />
          <PasswordRules value={form.password} />
          <PasswordField label="Confirm new password" name="confirmPassword" value={form.confirmPassword} onChange={update} error={errors.confirmPassword} autoComplete="new-password" />
          <button type="submit" className="btn" disabled={busy}>{busy ? 'Saving…' : 'Save new password'}</button>
        </form>
      )}
      <div className={styles.footer}>
        <p><Link className="text-link" to="/auth/forgot-password">Request a new link</Link></p>
      </div>
    </AuthLayout>
  );
}
