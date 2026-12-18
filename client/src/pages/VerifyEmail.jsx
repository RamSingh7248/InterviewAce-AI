import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  ExternalLink,
  Loader2,
  Mail,
  MailCheck,
  Moon,
  ShieldCheck,
  Sparkles,
  Sun
} from 'lucide-react';
import Button from '../components/ui/Button';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useToast } from '../context/ToastContext';
import api from '../services/api';
import '../styles/auth.css';

const VerifyEmail = () => {
  const { token } = useParams();
  const navigate = useNavigate();
  const { checkAuth } = useAuth();
  const { resolvedTheme, setTheme } = useTheme();
  const { showToast } = useToast();

  const [error, setError] = useState(
    !token || !token.trim()
      ? 'Verification token is missing. Request a new verification link below.'
      : ''
  );
  const [submitting, setSubmitting] = useState(false);

  const [showResend, setShowResend] = useState(!token || !token.trim());
  const [resendEmail, setResendEmail] = useState('');
  const [resendError, setResendError] = useState('');
  const [resending, setResending] = useState(false);
  const [resendResult, setResendResult] = useState(null);

  useEffect(() => {
    const hasToken = Boolean(token && token.trim());
    setError(hasToken ? '' : 'Verification token is missing. Request a new verification link below.');
    setShowResend(!hasToken);
    setResendResult(null);
  }, [token]);

  const handleVerify = async () => {
    if (!token || !token.trim()) {
      const msg = 'Verification token is missing. Request a new verification link below.';
      setError(msg);
      setShowResend(true);
      showToast(msg, 'error');
      return;
    }

    setError('');
    setSubmitting(true);
    try {
      await api.post('/auth/verify-email', { token: token.trim() });
      await checkAuth();
      showToast('Email verified! Welcome to InterviewAce AI.', 'success');
      navigate('/dashboard', { replace: true });
    } catch (err) {
      let msg = 'This verification link could not be confirmed. Request a new link and try again.';
      if (!err.response) {
        msg = 'Unable to connect to the server. Please verify the backend is running.';
      } else if (err.response.status === 429) {
        msg = 'Too many verification attempts. Please wait a few minutes and try again.';
      } else if (err.response.data?.message) {
        msg = err.response.data.message;
      }
      setError(msg);
      setShowResend(true);
      showToast(msg, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleResend = async (e) => {
    e.preventDefault();
    const trimmed = resendEmail.trim();
    if (!trimmed) {
      setResendError('Email address is required');
      document.getElementById('resend-email')?.focus();
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      setResendError('Please enter a valid email address');
      document.getElementById('resend-email')?.focus();
      return;
    }

    setResendError('');
    setResendResult(null);
    setResending(true);

    try {
      const response = await api.post('/auth/resend-verification', { email: trimmed });
      setResendResult(response.data);
      showToast(
        response.data?.message || 'If an unverified account exists, a verification link has been sent.',
        'success'
      );
    } catch (err) {
      let msg = 'Could not resend the verification email. Please try again later.';
      if (!err.response) {
        msg = 'Unable to connect to the server. Please verify the backend is running.';
      } else if (err.response.status === 429) {
        msg = 'Too many requests. Please wait a few minutes before requesting another link.';
      } else if (err.response.data?.message) {
        msg = err.response.data.message;
      }
      setResendError(msg);
      showToast(msg, 'error');
    } finally {
      setResending(false);
    }
  };

  const toggleTheme = () => {
    setTheme(resolvedTheme === 'dark' ? 'light' : 'dark');
  };

  const resendVerificationPath = resendResult?.verificationUrl
    ? (() => {
        try {
          return new URL(resendResult.verificationUrl).pathname;
        } catch {
          return resendResult.verificationUrl;
        }
      })()
    : null;

  return (
    <div className="auth-page">
      <div className="auth-wrapper">
        <div className="auth-left">
          <div>
            <div className="brand-badge">
              <div className="brand-icon-box"><Sparkles size={22} /></div>
              <h2 className="brand-title">InterviewAce AI</h2>
            </div>
            <div className="brand-hero-text">
              <h1 className="brand-headline">
                One quick step <br />
                <span className="brand-headline-accent">to get started.</span>
              </h1>
              <p className="brand-tagline">
                Confirm your email address to keep your InterviewAce AI account secure and ready for practice.
              </p>
            </div>

            <ul className="brand-features">
              <li className="brand-feature-item">
                <div className="feature-check-icon">
                  <ShieldCheck size={16} />
                </div>
                <div>
                  <div className="feature-text">Verified Account Security</div>
                  <div className="feature-subtext">Single-use cryptographic verification link valid for 24 hours</div>
                </div>
              </li>
              <li className="brand-feature-item">
                <div className="feature-check-icon">
                  <CheckCircle2 size={16} />
                </div>
                <div>
                  <div className="feature-text">Instant Workspace Access</div>
                  <div className="feature-subtext">Starts your authenticated session automatically once confirmed</div>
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
              <div className="verify-icon-badge">
                <MailCheck size={24} />
              </div>
              <h2 className="card-title">Verify your email</h2>
              <p className="card-subtitle">
                Use the button below to confirm this address and finish creating your account.
              </p>
            </div>

            {error && (
              <div className="auth-alert-error" role="alert">
                <AlertCircle size={18} /><span>{error}</span>
              </div>
            )}

            <Button
              type="button"
              variant="primary"
              fullWidth
              disabled={submitting || !token}
              onClick={handleVerify}
            >
              {submitting ? (
                <>
                  <Loader2 size={18} className="animate-spin" />
                  <span>Verifying...</span>
                </>
              ) : (
                <>
                  <CheckCircle2 size={18} />
                  <span>Verify email address</span>
                </>
              )}
            </Button>

            {showResend && (
              <div className="auth-resend-panel">
                <form onSubmit={handleResend} className="auth-form" noValidate>
                  <div className="form-group">
                    <label htmlFor="resend-email" className="form-label">
                      Request a fresh verification link
                    </label>
                    <div className="input-container">
                      <Mail className="input-icon-left" size={19} />
                      <input
                        id="resend-email"
                        name="resendEmail"
                        type="email"
                        autoComplete="email"
                        placeholder="name@company.com"
                        value={resendEmail}
                        disabled={resending}
                        aria-invalid={resendError ? 'true' : 'false'}
                        aria-describedby={resendError ? 'resend-email-error' : undefined}
                        onChange={(e) => {
                          setResendEmail(e.target.value);
                          if (resendError) setResendError('');
                        }}
                        className={`form-input ${resendError ? 'input-error' : ''}`}
                      />
                    </div>
                    {resendError && (
                      <p id="resend-email-error" className="error-text">
                        <AlertCircle size={14} />
                        {resendError}
                      </p>
                    )}
                  </div>

                  <Button type="submit" variant="secondary" fullWidth disabled={resending}>
                    {resending ? (
                      <>
                        <Loader2 size={16} className="animate-spin" />
                        <span>Sending link...</span>
                      </>
                    ) : (
                      <span>Resend verification email</span>
                    )}
                  </Button>
                </form>

                {resendResult && (
                  <div className="auth-reset-panel" role="status">
                    <div className="auth-reset-header">
                      <CheckCircle2 size={18} />
                      <span>Verification Link Sent</span>
                    </div>
                    <p className="auth-reset-copy" style={{ marginBottom: resendVerificationPath ? '12px' : 0 }}>
                      {resendResult.message}
                    </p>
                    {resendVerificationPath && (
                      <div className="auth-reset-dev-box" style={{ marginBottom: 0 }}>
                        <div className="auth-reset-dev-label">Development Verification Link</div>
                        <Link
                          to={resendVerificationPath}
                          className="auth-reset-link"
                          onClick={() => {
                            setError('');
                            setResendResult(null);
                          }}
                        >
                          <span>Open local verification link</span>
                          <ExternalLink size={14} />
                        </Link>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            <div className="auth-card-footer">
              <p className="footer-prompt">
                {!showResend && (
                  <>
                    Link expired?{' '}
                    <button
                      type="button"
                      className="inline-link"
                      onClick={() => setShowResend(true)}
                    >
                      Request a new link
                    </button>
                    {' · '}
                  </>
                )}
                <Link to="/login" className="auth-back-link">
                  <ArrowLeft size={15} /> Return to sign in
                </Link>
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default VerifyEmail;
