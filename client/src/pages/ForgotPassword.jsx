import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Mail,
  Sparkles,
  CheckCircle2,
  ArrowLeft,
  ArrowRight,
  Loader2,
  AlertCircle,
  ExternalLink,
  Sun,
  Moon
} from 'lucide-react';
import Button from '../components/ui/Button';
import api from '../services/api';
import { useTheme } from '../context/ThemeContext';
import { useToast } from '../context/ToastContext';
import '../styles/auth.css';

const ForgotPassword = () => {
  const { resolvedTheme, setTheme } = useTheme();
  const { showToast } = useToast();

  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [successData, setSuccessData] = useState(null);

  const validate = () => {
    const trimmed = email.trim();
    if (!trimmed) {
      setError('Email address is required');
      document.getElementById('email')?.focus();
      return false;
    }
    if (trimmed.length > 254) {
      setError('Email address cannot exceed 254 characters');
      document.getElementById('email')?.focus();
      return false;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      setError('Please enter a valid email address');
      document.getElementById('email')?.focus();
      return false;
    }
    setError('');
    return true;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setServerError('');
    if (!validate()) return;
    setSubmitting(true);

    try {
      const response = await api.post('/auth/forgot-password', { email: email.trim() });
      setSuccessData(response.data);
      showToast(
        response.data?.message || 'Password reset instructions have been sent if the account exists.',
        'success'
      );
    } catch (err) {
      let msg = 'Failed to request password reset. Please try again.';
      if (!err.response) {
        msg = 'Unable to connect to the server. Please verify the backend is running.';
      } else if (err.response.status === 429) {
        msg = 'Too many password reset requests. Please wait a few minutes before trying again.';
      } else if (err.response.data?.message) {
        msg = err.response.data.message;
      }

      if (err.response?.data?.field === 'email') {
        setError(msg);
      }
      setServerError(msg);
      showToast(msg, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleResetForm = () => {
    setSuccessData(null);
    setServerError('');
    setError('');
  };

  const toggleTheme = () => {
    setTheme(resolvedTheme === 'dark' ? 'light' : 'dark');
  };

  const resetPath = successData?.resetToken
    ? `/reset-password/${successData.resetToken}`
    : null;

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
                Account Recovery <br />
                <span className="brand-headline-accent">Made Simple.</span>
              </h1>
              <p className="brand-tagline">
                Don't worry, we'll help you get back to your interview preparation and practice history in no time.
              </p>
            </div>

            <ul className="brand-features">
              <li className="brand-feature-item">
                <div className="feature-check-icon">
                  <CheckCircle2 size={16} />
                </div>
                <div>
                  <div className="feature-text">Secure Password Reset</div>
                  <div className="feature-subtext">Direct verification link with time-limited cryptographic token</div>
                </div>
              </li>
              <li className="brand-feature-item">
                <div className="feature-check-icon">
                  <CheckCircle2 size={16} />
                </div>
                <div>
                  <div className="feature-text">Preserve Your Practice Data</div>
                  <div className="feature-subtext">All your completed mocks and scores stay intact</div>
                </div>
              </li>
            </ul>
          </div>

          <div className="brand-footer">
            <span className="proof-text">
              Technical interview preparation, calibrated to real industry standards.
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
              <h2 className="card-title">Reset Password</h2>
              <p className="card-subtitle">
                Enter your email address to receive password reset instructions
              </p>
            </div>

            {serverError && (
              <div className="auth-alert-error" role="alert">
                <AlertCircle size={18} />
                <span>{serverError}</span>
              </div>
            )}

            {successData ? (
              <div className="auth-reset-panel" role="status">
                <div className="auth-reset-header">
                  <CheckCircle2 size={20} />
                  <span>Password Reset Initiated</span>
                </div>
                <p className="auth-reset-copy">
                  {successData.message || `If an account exists for ${email.trim()}, a password reset link has been generated.`}
                </p>

                {(resetPath || successData.resetUrl || successData.resetLink) && (
                  <div className="auth-reset-dev-box">
                    <div className="auth-reset-dev-label">
                      Development Mode Reset Link
                    </div>
                    {resetPath ? (
                      <Link to={resetPath} className="auth-reset-link">
                        <span>Proceed to reset password</span>
                        <ExternalLink size={14} />
                      </Link>
                    ) : (
                      <a
                        href={successData.resetUrl || successData.resetLink}
                        className="auth-reset-link"
                      >
                        <span>Proceed to reset password</span>
                        <ExternalLink size={14} />
                      </a>
                    )}
                  </div>
                )}

                <div className="auth-reset-actions">
                  <Link to="/login" className="auth-back-link">
                    <ArrowLeft size={16} /> Back to Sign In
                  </Link>
                  <button
                    type="button"
                    className="auth-retry-btn"
                    onClick={handleResetForm}
                  >
                    Try a different email
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="auth-form" noValidate>
                <div className="form-group">
                  <label htmlFor="email" className="form-label">
                    Email address
                  </label>
                  <div className="input-container">
                    <Mail className="input-icon-left" size={19} />
                    <input
                      id="email"
                      name="email"
                      type="email"
                      autoComplete="email"
                      placeholder="name@company.com"
                      value={email}
                      disabled={submitting}
                      aria-invalid={error ? 'true' : 'false'}
                      aria-describedby={error ? 'email-error' : undefined}
                      onChange={(e) => {
                        setEmail(e.target.value);
                        if (error) setError('');
                        if (serverError) setServerError('');
                      }}
                      className={`form-input ${error ? 'input-error' : ''}`}
                    />
                  </div>
                  {error && (
                    <p id="email-error" className="error-text">
                      <AlertCircle size={14} />
                      {error}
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
                      <span>Sending reset link...</span>
                    </>
                  ) : (
                    <>
                      <span>Send Reset Link</span>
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

export default ForgotPassword;
