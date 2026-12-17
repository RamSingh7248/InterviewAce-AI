import React, { useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import {
  Lock,
  Eye,
  EyeOff,
  Sparkles,
  CheckCircle2,
  ArrowRight,
  ArrowLeft,
  Loader2,
  AlertCircle,
  ShieldCheck,
  Sun,
  Moon
} from 'lucide-react';
import Button from '../components/ui/Button';
import api from '../services/api';
import { useTheme } from '../context/ThemeContext';
import { useToast } from '../context/ToastContext';
import '../styles/auth.css';

const getUtf8ByteLength = (value) => new TextEncoder().encode(value).length;

const getPasswordStrength = (pw) => {
  let score = 0;
  if (!pw) return score;
  if (pw.length >= 8) score += 25;
  if (pw.length >= 12) score += 10;
  if (/[A-Za-z]/.test(pw)) score += 20;
  if (/\d/.test(pw)) score += 20;
  if (/[^A-Za-z0-9]/.test(pw)) score += 25;
  return Math.min(score, 100);
};

const ResetPassword = () => {
  const { token } = useParams();
  const navigate = useNavigate();
  const { resolvedTheme, setTheme } = useTheme();
  const { showToast } = useToast();

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);

  const validate = () => {
    const newErrors = {};

    if (!password) {
      newErrors.password = 'New password is required';
    } else if (password.length < 8) {
      newErrors.password = 'Password must be at least 8 characters';
    } else if (getUtf8ByteLength(password) > 72) {
      newErrors.password = 'Password must be no more than 72 UTF-8 bytes';
    } else if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) {
      newErrors.password = 'Password must contain at least one letter and one number';
    }

    if (!confirmPassword) {
      newErrors.confirmPassword = 'Please confirm your new password';
    } else if (confirmPassword !== password) {
      newErrors.confirmPassword = 'Passwords do not match';
    }

    setErrors(newErrors);

    if (Object.keys(newErrors).length > 0) {
      const firstKey = Object.keys(newErrors)[0];
      const fieldId = firstKey === 'password' ? 'newPassword' : 'confirmNewPassword';
      document.getElementById(fieldId)?.focus();
    }

    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setServerError('');
    if (!validate()) return;

    if (!token || !token.trim()) {
      const msg = 'Password reset token is missing. Please request a new reset link.';
      setServerError(msg);
      showToast(msg, 'error');
      return;
    }

    setSubmitting(true);

    try {
      const res = await api.post(`/auth/reset-password/${token.trim()}`, {
        password,
        confirmPassword
      });
      setSuccess(true);
      showToast(
        res.data?.message || 'Password reset complete! You can now sign in.',
        'success'
      );
    } catch (err) {
      let msg = 'Password reset token is invalid or has expired.';
      if (!err.response) {
        msg = 'Unable to connect to the server. Please verify the backend is running.';
      } else if (err.response.status === 429) {
        msg = 'Too many reset attempts. Please wait a few minutes before trying again.';
      } else if (err.response.data?.message) {
        msg = err.response.data.message;
      }

      if (err.response?.data?.field) {
        setErrors((prev) => ({ ...prev, [err.response.data.field]: msg }));
      }
      setServerError(msg);
      showToast(msg, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const toggleTheme = () => {
    setTheme(resolvedTheme === 'dark' ? 'light' : 'dark');
  };

  const passwordStrength = getPasswordStrength(password);
  const strengthLabel = passwordStrength < 50 ? 'Weak' : passwordStrength < 80 ? 'Medium' : 'Strong';
  const strengthColor = passwordStrength < 50 ? '#ef4444' : passwordStrength < 80 ? '#f59e0b' : '#10b981';

  return (
    <div className="auth-page">
      <div className="auth-wrapper">

        {/* Left Branding Panel */}
        <div className="auth-left">
          <div>
            <div className="brand-badge">
              <div className="brand-icon-box">
                <Sparkles size={22} />
              </div>
              <h2 className="brand-title">InterviewAce AI</h2>
            </div>

            <div className="brand-hero-text">
              <h1 className="brand-headline">
                Secure Account <br />
                <span className="brand-headline-accent">Password Reset.</span>
              </h1>
              <p className="brand-tagline">
                Set a strong, new password to protect your interview progress, mock transcripts, and performance analytics.
              </p>
            </div>

            <ul className="brand-features">
              <li className="brand-feature-item">
                <div className="feature-check-icon">
                  <ShieldCheck size={16} />
                </div>
                <div>
                  <div className="feature-text">Strict Password Standards</div>
                  <div className="feature-subtext">Minimum 8 characters with at least one letter and one digit</div>
                </div>
              </li>
              <li className="brand-feature-item">
                <div className="feature-check-icon">
                  <CheckCircle2 size={16} />
                </div>
                <div>
                  <div className="feature-text">Existing Sessions Revoked</div>
                  <div className="feature-subtext">All prior tokens are invalidated so your account stays protected</div>
                </div>
              </li>
            </ul>
          </div>

          <div className="brand-footer">
            <span className="proof-text">
              Built for structured technical &amp; coding interview preparation
            </span>
          </div>
        </div>

        {/* Right Form Card */}
        <div className="auth-right">
          <div className="auth-card">

            <div className="auth-card-top-row">
              <div className="auth-mobile-brand">
                <div className="brand-icon-box">
                  <Sparkles size={18} />
                </div>
                <span>InterviewAce AI</span>
              </div>
              <button
                type="button"
                className="auth-theme-toggle"
                onClick={toggleTheme}
                aria-label={`Switch to ${resolvedTheme === 'dark' ? 'light' : 'dark'} theme`}
              >
                {resolvedTheme === 'dark' ? <Sun size={14} /> : <Moon size={14} />}
                <span>{resolvedTheme === 'dark' ? 'Light' : 'Dark'}</span>
              </button>
            </div>

            <div className="card-header">
              <h2 className="card-title">Set New Password</h2>
              <p className="card-subtitle">
                Create a new password for your InterviewAce AI account
              </p>
            </div>

            {serverError && (
              <div className="auth-alert-error" role="alert">
                <AlertCircle size={18} />
                <div>
                  <span>{serverError}</span>{' '}
                  <Link to="/forgot-password" className="auth-switch-link" style={{ marginLeft: 0 }}>
                    Request a new link
                  </Link>
                </div>
              </div>
            )}

            {success ? (
              <div className="auth-reset-panel auth-reset-success" role="status">
                <div className="auth-reset-header">
                  <CheckCircle2 size={20} />
                  <span>Password Reset Complete</span>
                </div>
                <p className="auth-reset-copy">
                  Your password has been successfully updated and previous sessions were signed out. You can now sign in with your new credentials.
                </p>
                <Button
                  variant="primary"
                  fullWidth
                  onClick={() => navigate('/login', {
                    replace: true,
                    state: { registeredMessage: 'Password updated! Sign in with your new password.' }
                  })}
                >
                  <span>Sign In with New Password</span>
                  <ArrowRight size={17} />
                </Button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="auth-form" noValidate>
                {/* New Password */}
                <div className="form-group">
                  <label htmlFor="newPassword" className="form-label">
                    New Password
                  </label>
                  <div className="input-container">
                    <Lock className="input-icon-left" size={19} />
                    <input
                      id="newPassword"
                      name="newPassword"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="new-password"
                      placeholder="Min 8 chars, 1 letter & 1 number"
                      value={password}
                      disabled={submitting}
                      aria-invalid={errors.password ? 'true' : 'false'}
                      aria-describedby={errors.password ? 'new-password-error' : 'password-requirements'}
                      onChange={(e) => {
                        setPassword(e.target.value);
                        if (errors.password) setErrors((prev) => ({ ...prev, password: '' }));
                        if (serverError) setServerError('');
                      }}
                      className={`form-input ${errors.password ? 'input-error' : ''}`}
                    />
                    <button
                      type="button"
                      className="password-toggle-btn"
                      disabled={submitting}
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                    >
                      {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                    </button>
                  </div>
                  {password && (
                    <div className="auth-password-strength">
                      <div className="auth-strength-track">
                        <div
                          className="auth-strength-fill"
                          style={{ width: `${passwordStrength}%`, backgroundColor: strengthColor }}
                        />
                      </div>
                      <span className="auth-strength-label" style={{ color: strengthColor }}>
                        {strengthLabel}
                      </span>
                    </div>
                  )}
                  <p id="password-requirements" className="auth-field-hint">
                    Use at least 8 characters with at least one letter and one number.
                  </p>
                  {errors.password && (
                    <p id="new-password-error" className="error-text">
                      <AlertCircle size={14} />
                      {errors.password}
                    </p>
                  )}
                </div>

                {/* Confirm New Password */}
                <div className="form-group">
                  <label htmlFor="confirmNewPassword" className="form-label">
                    Confirm New Password
                  </label>
                  <div className="input-container">
                    <Lock className="input-icon-left" size={19} />
                    <input
                      id="confirmNewPassword"
                      name="confirmNewPassword"
                      type={showConfirmPassword ? 'text' : 'password'}
                      autoComplete="new-password"
                      placeholder="Re-enter your new password"
                      value={confirmPassword}
                      disabled={submitting}
                      aria-invalid={errors.confirmPassword ? 'true' : 'false'}
                      aria-describedby={errors.confirmPassword ? 'confirm-password-error' : undefined}
                      onChange={(e) => {
                        setConfirmPassword(e.target.value);
                        if (errors.confirmPassword) setErrors((prev) => ({ ...prev, confirmPassword: '' }));
                        if (serverError) setServerError('');
                      }}
                      className={`form-input ${errors.confirmPassword ? 'input-error' : ''}`}
                    />
                    <button
                      type="button"
                      className="password-toggle-btn"
                      disabled={submitting}
                      onClick={() => setShowConfirmPassword((prev) => !prev)}
                      aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
                    >
                      {showConfirmPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                    </button>
                  </div>
                  {errors.confirmPassword && (
                    <p id="confirm-password-error" className="error-text">
                      <AlertCircle size={14} />
                      {errors.confirmPassword}
                    </p>
                  )}
                </div>

                <Button
                  type="submit"
                  disabled={submitting}
                  variant="primary"
                  fullWidth
                >
                  {submitting ? (
                    <>
                      <Loader2 size={18} className="animate-spin" />
                      <span>Updating password...</span>
                    </>
                  ) : (
                    <>
                      <span>Reset Password</span>
                      <ArrowRight size={17} />
                    </>
                  )}
                </Button>

                <div className="auth-card-footer">
                  <p className="footer-prompt">
                    <Link to="/login" className="auth-back-link">
                      <ArrowLeft size={15} /> Back to Sign In
                    </Link>
                  </p>
                </div>
              </form>
            )}

          </div>
        </div>

      </div>
    </div>
  );
};

export default ResetPassword;
