import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import {
  Eye,
  EyeOff,
  Mail,
  Lock,
  Sparkles,
  CheckCircle2,
  ArrowRight,
  Loader2,
  AlertCircle,
  Sun,
  Moon
} from 'lucide-react';
import Button from '../components/ui/Button';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useToast } from '../context/ToastContext';
import api from '../services/api';
import '../styles/auth.css';

const REMEMBERED_EMAIL_KEY = 'interviewace_remembered_email';

const Login = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { login, isAuthenticated, clearJustLoggedOut } = useAuth();
  const { resolvedTheme, setTheme } = useTheme();
  const { showToast } = useToast();

  const [email, setEmail] = useState(() => {
    try {
      return localStorage.getItem(REMEMBERED_EMAIL_KEY) || '';
    } catch {
      return '';
    }
  });
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [remember, setRemember] = useState(() => {
    try {
      return Boolean(localStorage.getItem(REMEMBERED_EMAIL_KEY));
    } catch {
      return false;
    }
  });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [successMessage, setSuccessMessage] = useState(location.state?.registeredMessage || '');
  const [submitting, setSubmitting] = useState(false);
  const [needsVerification, setNeedsVerification] = useState(false);
  const [resendingVerification, setResendingVerification] = useState(false);
  const [verificationNotice, setVerificationNotice] = useState('');
  const [verificationUrl, setVerificationUrl] = useState('');

  const initialNoticeShownRef = useRef(false);

  useEffect(() => {
    if (isAuthenticated) {
      const redirectTo = location.state?.from?.pathname || '/dashboard';
      navigate(redirectTo, { replace: true });
    }
  }, [isAuthenticated, navigate, location.state]);

  useEffect(() => {
    clearJustLoggedOut();
  }, [clearJustLoggedOut]);

  useEffect(() => {
    if (initialNoticeShownRef.current) return;
    const registeredMsg = location.state?.registeredMessage;
    const authMsg = location.state?.authMessage;
    const logoutMsg = location.state?.logoutMessage;

    if (registeredMsg) {
      initialNoticeShownRef.current = true;
      showToast(registeredMsg, 'success');
    } else if (logoutMsg) {
      initialNoticeShownRef.current = true;
      showToast(logoutMsg, 'success');
    } else if (authMsg) {
      initialNoticeShownRef.current = true;
      showToast(authMsg, 'info');
    }
  }, [location.state, showToast]);

  const validate = () => {
    const newErrors = {};
    const trimmedEmail = email.trim();

    if (!trimmedEmail) {
      newErrors.email = 'Email address is required';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      newErrors.email = 'Please enter a valid email address';
    }

    if (!password) {
      newErrors.password = 'Password is required';
    } else if (password.length < 8) {
      newErrors.password = 'Password must be at least 8 characters';
    }

    setErrors(newErrors);

    if (Object.keys(newErrors).length > 0) {
      const firstField = Object.keys(newErrors)[0];
      const el = document.getElementById(firstField);
      if (el) el.focus();
    }

    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setServerError('');
    setSuccessMessage('');

    if (!validate()) return;
    setSubmitting(true);

    const normalizedEmail = email.trim();

    try {
      const data = await login(normalizedEmail, password, remember);
      setNeedsVerification(false);
      setVerificationNotice('');

      try {
        if (remember) {
          localStorage.setItem(REMEMBERED_EMAIL_KEY, normalizedEmail);
        } else {
          localStorage.removeItem(REMEMBERED_EMAIL_KEY);
        }
      } catch {
        // Ignore storage errors
      }

      const firstName = data?.user?.name ? data.user.name.split(' ')[0] : '';
      showToast(
        firstName ? `Welcome back, ${firstName}!` : 'Signed in successfully!',
        'success'
      );

      const redirectTo = location.state?.from?.pathname || '/dashboard';
      navigate(redirectTo, { replace: true });
    } catch (err) {
      let msg = 'Invalid email or password';

      if (!err.response) {
        msg = 'Unable to connect to the server. Please verify the backend is running.';
      } else if (err.response.status === 429) {
        msg = 'Too many login attempts. Please wait a few minutes before trying again.';
      } else if (err.response.data?.message) {
        msg = err.response.data.message;
      }

      if (err.response?.data?.field) {
        setErrors((prev) => ({ ...prev, [err.response.data.field]: msg }));
      }

      if (err.response?.data?.code === 'EMAIL_NOT_VERIFIED') {
        setNeedsVerification(true);
        setVerificationNotice('');
      }

      setServerError(msg);
      showToast(msg, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleResendVerification = async () => {
    setResendingVerification(true);
    setVerificationNotice('');
    setVerificationUrl('');
    try {
      const response = await api.post('/auth/resend-verification', { email: email.trim() });
      setVerificationNotice(response.data?.message || 'If an unverified account exists, a verification link has been sent.');
      setVerificationUrl(response.data?.verificationUrl || '');
    } catch (err) {
      setVerificationNotice(err.response?.data?.message || 'Could not resend the verification email. Please try again later.');
    } finally {
      setResendingVerification(false);
    }
  };

  const handleSocialUnavailable = (provider) => {
    showToast(
      `${provider} OAuth is not configured yet. Please sign in using your email and password.`,
      'info'
    );
  };

  const toggleTheme = () => {
    setTheme(resolvedTheme === 'dark' ? 'light' : 'dark');
  };

  return (
    <div className="auth-page">
      <div className="auth-wrapper">

        {/* Left Branding Panel (Desktop) */}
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
                Master Your Next <br />
                <span className="brand-headline-accent">Technical Interview.</span>
              </h1>
              <p className="brand-tagline">
                Practice technical questions with interactive AI feedback, test your knowledge across key topics, and improve before real interviews.
              </p>
            </div>

            <ul className="brand-features">
              <li className="brand-feature-item">
                <div className="feature-check-icon">
                  <CheckCircle2 size={16} />
                </div>
                <div>
                  <div className="feature-text">Topic-Focused Practice</div>
                  <div className="feature-subtext">Java, React, Node.js, DSA, SQL, and Full Stack questions</div>
                </div>
              </li>
              <li className="brand-feature-item">
                <div className="feature-check-icon">
                  <CheckCircle2 size={16} />
                </div>
                <div>
                  <div className="feature-text">Structured Feedback</div>
                  <div className="feature-subtext">Scoring on correctness, relevance, and missing concepts</div>
                </div>
              </li>
              <li className="brand-feature-item">
                <div className="feature-check-icon">
                  <CheckCircle2 size={16} />
                </div>
                <div>
                  <div className="feature-text">Interview History &amp; Progress</div>
                  <div className="feature-subtext">Review past mock sessions and monitor your improvements</div>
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

        {/* Right Authentication Panel */}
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
              <h2 className="card-title">Welcome back</h2>
              <p className="card-subtitle">
                Enter your credentials to access your interview workspace
              </p>
            </div>

            {successMessage && (
              <div className="auth-alert-success" role="status">
                <CheckCircle2 size={18} />
                <span>{successMessage}</span>
              </div>
            )}

            {serverError && (
              <div className="auth-alert-error" role="alert">
                <AlertCircle size={18} />
                <span>{serverError}</span>
              </div>
            )}

            {needsVerification && (
              <div className="auth-alert-success" role="status">
                <Mail size={18} />
                <div>
                  <p>Please verify your email address before signing in.</p>
                  <button type="button" className="inline-link" onClick={handleResendVerification} disabled={resendingVerification || !email.trim()}>
                    {resendingVerification ? 'Sending…' : 'Resend verification link'}
                  </button>
                  {verificationNotice && <p>{verificationNotice}</p>}
                  {verificationUrl && <p><a className="inline-link" href={verificationUrl}>Open local verification link</a></p>}
                </div>
              </div>
            )}

            <form onSubmit={handleSubmit} className="auth-form" noValidate>

              {/* Email Field */}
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
                    aria-invalid={errors.email ? 'true' : 'false'}
                    aria-describedby={errors.email ? 'email-error' : undefined}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (errors.email) setErrors((prev) => ({ ...prev, email: '' }));
                      if (serverError) setServerError('');
                      setNeedsVerification(false);
                      setVerificationNotice('');
                      setVerificationUrl('');
                    }}
                    className={`form-input ${errors.email ? 'input-error' : ''}`}
                  />
                </div>
                {errors.email && (
                  <p id="email-error" className="error-text">
                    <AlertCircle size={14} />
                    {errors.email}
                  </p>
                )}
              </div>

              {/* Password Field */}
              <div className="form-group">
                <label htmlFor="password" className="form-label">
                  Password
                </label>
                <div className="input-container">
                  <Lock className="input-icon-left" size={19} />
                  <input
                    id="password"
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    placeholder="Enter your password"
                    value={password}
                    disabled={submitting}
                    aria-invalid={errors.password ? 'true' : 'false'}
                    aria-describedby={errors.password ? 'password-error' : undefined}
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
                {errors.password && (
                  <p id="password-error" className="error-text">
                    <AlertCircle size={14} />
                    {errors.password}
                  </p>
                )}
              </div>

              {/* Remember Me & Forgot Password Row */}
              <div className="form-options-row">
                <label htmlFor="remember" className="checkbox-container">
                  <input
                    id="remember"
                    name="remember"
                    type="checkbox"
                    checked={remember}
                    disabled={submitting}
                    onChange={(e) => setRemember(e.target.checked)}
                    className="custom-checkbox"
                  />
                  <span className="checkbox-label-text">Remember me</span>
                </label>
                <Link to="/forgot-password" className="forgot-password-link">
                  Forgot password?
                </Link>
              </div>

              {/* Sign In Primary Action */}
              <Button
                type="submit"
                disabled={submitting}
                variant="primary"
                fullWidth
              >
                {submitting ? (
                  <>
                    <Loader2 size={18} className="animate-spin" />
                    <span>Signing in...</span>
                  </>
                ) : (
                  <>
                    <span>Sign In</span>
                    <ArrowRight size={17} />
                  </>
                )}
              </Button>

              {/* Social Login Options */}
              <div className="social-divider">
                <div className="divider-line"></div>
                <span className="divider-text">Or continue with</span>
                <div className="divider-line"></div>
              </div>

              <div className="social-buttons-grid">
                <button
                  type="button"
                  className="social-btn"
                  disabled={submitting}
                  onClick={() => handleSocialUnavailable('Google')}
                >
                  <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
                    <path fill="#EA4335" d="M12 5c1.55 0 2.94.57 4.04 1.51l3.03-3.03C17.26 1.81 14.8 1 12 1 7.42 1 3.51 3.58 1.57 7.34l3.65 2.83C6.1 7.21 8.81 5 12 5z"/>
                    <path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58l3.71 2.87c2.16-1.99 3.71-4.92 3.71-8.69z"/>
                    <path fill="#FBBC05" d="M5.22 14.66c-.24-.71-.38-1.47-.38-2.26s.14-1.55.38-2.26L1.57 7.34C.57 9.34 0 11.6 0 14s.57 4.66 1.57 6.66l3.65-2.83z"/>
                    <path fill="#34A853" d="M12 23c3.24 0 5.95-1.08 7.93-2.91l-3.71-2.87c-1.04.7-2.38 1.11-4.22 1.11-3.19 0-5.9-2.21-6.78-5.17L1.57 15.99C3.51 19.75 7.42 23 12 23z"/>
                  </svg>
                  <span>Google</span>
                  <span className="social-btn-badge">Soon</span>
                </button>

                <button
                  type="button"
                  className="social-btn"
                  disabled={submitting}
                  onClick={() => handleSocialUnavailable('GitHub')}
                >
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                    <path fillRule="evenodd" clipRule="evenodd" d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z"/>
                  </svg>
                  <span>GitHub</span>
                  <span className="social-btn-badge">Soon</span>
                </button>
              </div>

              {/* Footer Switch Prompt */}
              <div className="auth-card-footer">
                <p className="footer-prompt">
                  Don't have an account?{' '}
                  <Link to="/signup" className="auth-switch-link">
                    Create an account
                  </Link>
                </p>
              </div>

            </form>
          </div>
        </div>

      </div>
    </div>
  );
};

export default Login;
