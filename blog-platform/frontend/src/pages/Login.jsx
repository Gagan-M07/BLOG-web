import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import toast from 'react-hot-toast';
import styles from './Auth.module.css';

export default function Login() {
  const navigate = useNavigate();
  const { login } = useAuth();

  const [formData, setFormData] = useState({
    email: '',
    password: '',
  });

  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [generalError, setGeneralError] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const validateForm = () => {
    const newErrors = {};

    // Email validation
    if (!formData.email) {
      newErrors.email = 'Email is required';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      newErrors.email = 'Please enter a valid email';
    }

    // Password validation
    if (!formData.password) {
      newErrors.password = 'Password is required';
    } else if (formData.password.length < 6) {
      newErrors.password = 'Password must be at least 6 characters';
    }

    return newErrors;
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
    // Clear error for this field when user starts typing
    if (errors[name]) {
      setErrors(prev => ({
        ...prev,
        [name]: ''
      }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setGeneralError('');

    const newErrors = validateForm();
    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    setLoading(true);
    try {
      await login(formData.email, formData.password);
      toast.success('Login successful. Welcome back!');
      navigate('/profile');
    } catch (error) {
      const errorMessage = error.message || 'Login failed. Please try again.';
      setGeneralError(errorMessage);
      toast.error(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={styles.authContainer}>
      {/* Hero Section */}
      <div className={styles.authHero}>
        <div className={styles.authHeroContent}>
          <h1 className={styles.authHeroTitle}>Welcome Back</h1>
          <p className={styles.authHeroSubtitle}>
            Sign in to your account to continue reading and writing amazing stories
          </p>
        </div>
      </div>

      {/* Form Section */}
      <div className={styles.authFormSection}>
        <div className={styles.authFormWrapper}>
          <h2 className={styles.authFormTitle}>Login</h2>
          <p className={styles.authFormSubtitle}>
            Enter your credentials to access your account
          </p>

          <div className={styles.authHighlights}>
            <div className={styles.highlightItem}>Live profile sync</div>
            <div className={styles.highlightItem}>Saved travel bookmarks</div>
            <div className={styles.highlightItem}>Personalized dashboard</div>
          </div>

          {/* General Error */}
          {generalError && (
            <div className={styles.errorMessage}>
              <span>⚠️</span>
              <span>{generalError}</span>
            </div>
          )}

          <form className={styles.authForm} onSubmit={handleSubmit}>
            {/* Email Field */}
            <div className={styles.formGroup}>
              <label htmlFor="email">Email Address</label>
              <input
                type="email"
                id="email"
                name="email"
                value={formData.email}
                onChange={handleChange}
                placeholder="you@example.com"
                disabled={loading}
                aria-invalid={errors.email ? 'true' : 'false'}
              />
              {errors.email && (
                <div className={styles.errorMessage}>
                  <span>✕</span>
                  <span>{errors.email}</span>
                </div>
              )}
            </div>

            {/* Password Field */}
            <div className={styles.formGroup}>
              <label htmlFor="password">Password</label>
              <div className={styles.inputRow}>
                <input
                  type={showPassword ? 'text' : 'password'}
                  id="password"
                  name="password"
                  value={formData.password}
                  onChange={handleChange}
                  placeholder="••••••••"
                  disabled={loading}
                  aria-invalid={errors.password ? 'true' : 'false'}
                />
                <button
                  type="button"
                  className={styles.passwordToggle}
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? 'Hide' : 'Show'}
                </button>
              </div>
              {errors.password && (
                <div className={styles.errorMessage}>
                  <span>✕</span>
                  <span>{errors.password}</span>
                </div>
              )}
            </div>

            {/* Forgot Password Link */}
            <div className={styles.forgotWrap}>
              <Link to="#" className={styles.authLink}>
                Forgot password?
              </Link>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              className={styles.submitBtn}
              disabled={loading}
            >
              {loading && <span className={styles.spinner}></span>}
              {loading ? 'Signing in...' : 'Sign In'}
            </button>
          </form>

          {/* Sign Up Link */}
          <div className={styles.authFooter}>
            <p className={styles.authFooterText}>
              Don't have an account?{' '}
              <Link to="/auth/register" className={styles.authLink}>
                Create one
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
