import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { errorMessage, fieldErrors } from '../../api/client';
import Seo from '../../components/Seo';
import TextField from '../../components/TextField';
import PasswordField from '../../components/PasswordField';
import PasswordRules from '../../components/PasswordRules';
import { useAuth } from '../../hooks/useAuth';
import { passwordProblems } from '../../utils/password';
import AuthLayout from './AuthLayout';
import styles from './Auth.module.css';

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ name: '', email: '', password: '', confirmPassword: '' });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [busy, setBusy] = useState(false);

  const update = (event) => setForm((prev) => ({ ...prev, [event.target.name]: event.target.value }));

  const validate = () => {
    const next = {};
    if (form.name.trim().length < 2) next.name = 'Enter at least 2 characters';
    if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) next.email = 'Enter a valid email address';
    if (passwordProblems(form.password).length) next.password = 'Your password does not meet every rule below';
    if (form.confirmPassword !== form.password) next.confirmPassword = 'Passwords do not match';
    return next;
  };

  const submit = async (event) => {
    event.preventDefault();
    setFormError('');
    const found = validate();
    setErrors(found);
    if (Object.keys(found).length) return;
    setBusy(true);
    try {
      const created = await register({ ...form, name: form.name.trim(), email: form.email.trim() });
      if (created.verificationEmail === 'failed') {
        toast.error('Your account is ready, but the confirmation email could not be sent. Send a new link from your profile.');
      } else {
        toast.success(created.verificationEmail === 'sent' ? 'Your account is ready. Check your email to confirm it.' : 'Your account is ready');
      }
      const from = location.state?.from;
      navigate(typeof from === 'string' && from.startsWith('/') && !from.startsWith('//') ? from : '/write', { replace: true });
    } catch (error) {
      setErrors(fieldErrors(error));
      setFormError(errorMessage(error));
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthLayout
      kicker="Join"
      title="Write about the places you know"
      lede="An account lets you publish stories, save drafts, keep reading lists and join the conversation under each piece."
      panelTitle="Create an account"
    >
      <Seo title="Create an account" noindex />
      <form className="form-stack" onSubmit={submit} noValidate>
        {formError ? <p className="notice notice-error" role="alert">{formError}</p> : null}
        <TextField label="Name" name="name" autoComplete="name" value={form.name} onChange={update} error={errors.name} maxLength={50} required />
        <TextField label="Email" name="email" type="email" autoComplete="email" value={form.email} onChange={update} error={errors.email} required />
        <PasswordField value={form.password} onChange={update} error={errors.password} autoComplete="new-password" />
        <PasswordRules value={form.password} />
        <PasswordField label="Confirm password" name="confirmPassword" value={form.confirmPassword} onChange={update} error={errors.confirmPassword} autoComplete="new-password" />
        <button type="submit" className="btn" disabled={busy}>{busy ? 'Creating account…' : 'Create account'}</button>
      </form>
      <div className={styles.footer}>
        <p>By joining you agree to the <Link className="text-link" to="/terms">terms</Link> and <Link className="text-link" to="/guidelines">community guidelines</Link>.</p>
        <p>Already have an account? <Link className="text-link" to="/auth/login">Sign in</Link></p>
      </div>
    </AuthLayout>
  );
}
