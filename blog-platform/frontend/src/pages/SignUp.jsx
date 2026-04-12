import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import toast from 'react-hot-toast';
import styles from './Auth.module.css';

export default function SignUp() {
  const navigate = useNavigate();
  const { register } = useAuth();

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
  });

  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [generalError, setGeneralError] = useState('');
  const [passwordStrength, setPasswordStrength] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const calculatePasswordStrength = (password) => {
    if (!password) return '';
    if (password.length < 6) return 'weak';
    if (password.length < 8) return 'fair';
    if (/[A-Z]/.test(password) && /[0-9]/.test(password)) return 'strong';
    if (/[A-Z]/.test(password) || /[0-9]/.test(password)) return 'good';
    return 'fair';
  };

  const validateForm = () => {
    const newErrors = {};

    // Name validation
    if (!formData.name) {
      newErrors.name = 'Name is required';
    } else if (formData.name.length < 2) {
      newErrors.name = 'Name must be at least 2 characters';
    } else if (formData.name.length > 50) {
      newErrors.name = 'Name must be less than 50 characters';
    }

    // Email validation
    if (!formData.email) {
      newErrors.email = 'Email is required';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      newErrors.email = 'Please enter a valid email';
    }

    // Password validation
    if (!formData.password) {
      newErrors.password = 'Password is required';
    } else if (formData.password.length < 8) {
      newErrors.password = 'Password must be at least 8 characters';
    } else if (!/[A-Z]/.test(formData.password)) {
      newErrors.password = 'Password must include at least one uppercase letter';
    } else if (!/[!@#$%^&*(),.?":{}|<>]/.test(formData.password)) {
      newErrors.password = 'Password must include at least one special character';
    } else if (!/[A-Za-z]/.test(formData.password) || !/\d/.test(formData.password)) {
      newErrors.password = 'Password must include at least one letter and one number';
    }

    // Confirm Password validation
    if (!formData.confirmPassword) {
      newErrors.confirmPassword = 'Please confirm your password';
    } else if (formData.password !== formData.confirmPassword) {
      newErrors.confirmPassword = 'Passwords do not match';
    }

    return newErrors;
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));

    // Update password strength
    if (name === 'password') {
      setPasswordStrength(calculatePasswordStrength(value));
    }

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
      await register(formData.name, formData.email, formData.password, formData.confirmPassword);
      toast.success('Account created. Your profile is ready.');
      navigate('/profile');
    } catch (error) {
      const errorMessage = error.message || 'Sign up failed. Please try again.';
      setGeneralError(errorMessage);
      toast.error(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const getPasswordStrengthDisplay = () => {
    const strengthMap = {
      weak: 'Weak',
      fair: 'Fair',
      good: 'Good',
      strong: 'Strong'
    };
    return strengthMap[passwordStrength] || '';
  };

  return (
    <div className={styles.authContainer}>
      {/* Hero Section */}
      <div className={styles.authHero}>
        <div className={styles.authHeroContent}>
          <h1 className={styles.authHeroTitle}>Join Our Community</h1>
          <p className={styles.authHeroSubtitle}>
            Create an account to share your stories and connect with readers worldwide
          </p>
        </div>
      </div>

      {/* Form Section */}
      <div className={styles.authFormSection}>
        <div className={styles.authFormWrapper}>
          <h2 className={styles.authFormTitle}>Create Account</h2>
          <p className={styles.authFormSubtitle}>
            Fill in the details below to get started
          </p>

          <div className={styles.authHighlights}>
            <div className={styles.highlightItem}>Create your traveler profile</div>
            <div className={styles.highlightItem}>Publish and manage stories</div>
            <div className={styles.highlightItem}>Bookmark routes and guides</div>
          </div>

          {/* General Error */}
          {generalError && (
            <div className={styles.errorMessage}>
              <span>⚠️</span>
              <span>{generalError}</span>
            </div>
          )}

          <form className={styles.authForm} onSubmit={handleSubmit}>
            {/* Name Field */}
            <div className={styles.formGroup}>
              <label htmlFor="name">Full Name</label>
              <input
                type="text"
                id="name"
                name="name"
                value={formData.name}
                onChange={handleChange}
                placeholder="John Doe"
                disabled={loading}
                aria-invalid={errors.name ? 'true' : 'false'}
              />
              {errors.name && (
                <div className={styles.errorMessage}>
                  <span>✕</span>
                  <span>{errors.name}</span>
                </div>
              )}
            </div>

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
              {/* Password Strength Indicator */}
              {formData.password && (
                <div style={{ marginTop: '0.5rem' }}>
                  <div className={styles.passwordStrength}>
                    {['weak', 'fair', 'good', 'strong'].map(strength => (
                      <div
                        key={strength}
                        className={`${styles.strengthBar} ${passwordStrength === strength || (passwordStrength && ['weak', 'fair', 'good', 'strong'].indexOf(passwordStrength) >= ['weak', 'fair', 'good', 'strong'].indexOf(strength)) ? styles[passwordStrength] : ''}`}
                      ></div>
                    ))}
                  </div>
                  {passwordStrength && (
                    <div className={`${styles.strengthText} ${styles[passwordStrength]}`}>
                      {getPasswordStrengthDisplay()} password
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Confirm Password Field */}
            <div className={styles.formGroup}>
              <label htmlFor="confirmPassword">Confirm Password</label>
              <div className={styles.inputRow}>
                <input
                  type={showConfirmPassword ? 'text' : 'password'}
                  id="confirmPassword"
                  name="confirmPassword"
                  value={formData.confirmPassword}
                  onChange={handleChange}
                  placeholder="••••••••"
                  disabled={loading}
                  aria-invalid={errors.confirmPassword ? 'true' : 'false'}
                />
                <button
                  type="button"
                  className={styles.passwordToggle}
                  onClick={() => setShowConfirmPassword((prev) => !prev)}
                  aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
                >
                  {showConfirmPassword ? 'Hide' : 'Show'}
                </button>
              </div>
              {errors.confirmPassword && (
                <div className={styles.errorMessage}>
                  <span>✕</span>
                  <span>{errors.confirmPassword}</span>
                </div>
              )}
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              className={styles.submitBtn}
              disabled={loading}
            >
              {loading && <span className={styles.spinner}></span>}
              {loading ? 'Creating Account...' : 'Create Account'}
            </button>
          </form>

          {/* Login Link */}
          <div className={styles.authFooter}>
            <p className={styles.authFooterText}>
              Already have an account?{' '}
              <Link to="/auth/login" className={styles.authLink}>
                Sign in
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
