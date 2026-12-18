// Signup page implementation with validation, password strength, and proper links
import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Eye,
  EyeOff,
  User,
  Mail,
  Lock,
  Sparkles,
  CheckCircle2,
  ArrowRight,
  Loader2,
  AlertCircle
} from 'lucide-react';
import Button from '../components/ui/Button';
import { useAuth } from '../context/AuthContext';
import '../styles/auth.css';

// Helper to compute password strength (0-100)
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

const getUtf8ByteLength = (value) => new TextEncoder().encode(value).length;

const Signup = () => {
  const navigate = useNavigate();
  const { signup, isAuthenticated } = useAuth();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [verificationResult, setVerificationResult] = useState(null);

  useEffect(() => {
    if (isAuthenticated) {
      navigate('/dashboard', { replace: true });
    }
  }, [isAuthenticated, navigate]);

  const validate = () => {
    const newErrors = {};
    if (!fullName.trim()) {
      newErrors.fullName = 'Full name is required';
    } else if (fullName.trim().length < 2) {
      newErrors.fullName = 'Full name must be at least 2 characters';
    } else if (fullName.trim().length > 60) {
      newErrors.fullName = 'Full name cannot exceed 60 characters';
    }
    if (!email.trim()) {
      newErrors.email = 'Email address is required';
    } else if (email.trim().length > 254) {
      newErrors.email = 'Email address cannot exceed 254 characters';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      newErrors.email = 'Please enter a valid email address';
    }
    if (!password) {
      newErrors.password = 'Password is required';
    } else if (password.length < 8) {
      newErrors.password = 'Password must be at least 8 characters';
    } else if (getUtf8ByteLength(password) > 72) {
      newErrors.password = 'Password must be no more than 72 UTF-8 bytes';
    } else if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) {
      newErrors.password = 'Password must contain at least one letter and one number';
    }
    if (!confirmPassword) {
      newErrors.confirmPassword = 'Confirm password is required';
    } else if (confirmPassword !== password) {
      newErrors.confirmPassword = 'Passwords do not match';
    }
    if (!termsAccepted) {
      newErrors.terms = 'You must accept the terms & conditions';
    }
    setErrors(newErrors);
    // Focus first error for accessibility
    if (Object.keys(newErrors).length) {
      const first = Object.keys(newErrors)[0];
      const el = document.getElementById(first);
      if (el) el.focus();
    }
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setServerError('');
    if (!validate()) return;
    setSubmitting(true);
    try {
      const result = await signup({
        name: fullName.trim(),
        email: email.trim(),
        password,
        confirmPassword,
        termsAccepted
      });
      if (result?.emailVerificationRequired) {
        setVerificationResult(result);
        return;
      }
      // Success – navigate to dashboard
      navigate('/dashboard', { replace: true });
    } catch (err) {
      const resp = err.response?.data;
      if (resp && resp.field && resp.message) {
        const field = resp.field === 'name' ? 'fullName' : resp.field;
        setErrors((prev) => ({ ...prev, [field]: resp.message }));
      }
      const msg = resp?.message || (err.message === 'Network Error' ? 'Unable to connect to backend server.' : 'Registration failed.');
      setServerError(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const passwordStrength = getPasswordStrength(password);

  return (
    <div className="auth-page">
      <div className="auth-wrapper">
        {/* Left Branding Panel */}
        <div className="auth-left">
          <div>
            <div className="brand-badge">
              <div className="brand-icon-box"><Sparkles size={22} /></div>
              <h2 className="brand-title">InterviewAce AI</h2>
            </div>
            <div className="brand-hero-text">
              <h1 className="brand-headline">Start Practicing in <br /><span>Under 2 Minutes.</span></h1>
              <p className="brand-tagline">Join thousands of candidates who transformed their interview preparation with realistic AI mock sessions and instant scoring.</p>
            </div>
            <ul className="brand-features">
              <li className="brand-feature-item">
                <div className="feature-check-icon"><CheckCircle2 size={16} /></div>
                <div>
                  <div className="feature-text">Curated Industry Questions</div>
                  <div className="feature-subtext">Comprehensive bank with modern frameworks and algorithms</div>
                </div>
              </li>
              <li className="brand-feature-item">
                <div className="feature-check-icon"><CheckCircle2 size={16} /></div>
                <div>
                  <div className="feature-text">Personalized Feedback & Tips</div>
                  <div className="feature-subtext">Pinpoints exact areas for improvement and model answers</div>
                </div>
              </li>
              <li className="brand-feature-item">
                <div className="feature-check-icon"><CheckCircle2 size={16} /></div>
                <div>
                  <div className="feature-text">Zero Setup Friction</div>
                  <div className="feature-subtext">Instant practice sessions with customizable difficulty</div>
                </div>
              </li>
            </ul>
          </div>
          <div className="brand-footer">
            <div className="proof-avatars">
              <div className="proof-avatar">JD</div>
              <div className="proof-avatar">SK</div>
              <div className="proof-avatar">AM</div>
            </div>
            <span className="proof-text">Trusted by 10,000+ developers actively preparing</span>
          </div>
        </div>
        {/* Right Form Card */}
        <div className="auth-right">
          <div className="auth-card">
            <div className="card-header">
              <h2 className="card-title">Create Account</h2>
              <p className="card-subtitle">Get started with your free mock interview practice</p>
            </div>
            {serverError && (
              <div className="auth-alert-error"><AlertCircle size={18} /><span>{serverError}</span></div>
            )}
            {verificationResult && (
              <div className="auth-alert-success" role="status">
                <CheckCircle2 size={18} />
                <div>
                  <p>{verificationResult.message}</p>
                  {verificationResult.verificationUrl && (
                    <p><a className="inline-link" href={verificationResult.verificationUrl}>Open local verification link</a></p>
                  )}
                  <p><Link to="/login" className="auth-switch-link">Return to sign in</Link></p>
                </div>
              </div>
            )}
            <form onSubmit={handleSubmit} className="auth-form" noValidate>
              {/* Full Name */}
              <div className="form-group">
                <label htmlFor="fullName" className="form-label">Full name</label>
                <div className="input-container">
                  <User className="input-icon-left" size={19} />
                  <input
                    id="fullName"
                    type="text"
                    autoComplete="name"
                    placeholder="John Doe"
                    value={fullName}
                    onChange={(e) => { setFullName(e.target.value); if (errors.fullName) setErrors(prev => ({ ...prev, fullName: '' })); }}
                    className={`form-input ${errors.fullName ? 'input-error' : ''}`}
                    aria-invalid={errors.fullName ? 'true' : 'false'}
                  />
                </div>
                {errors.fullName && (<p className="error-text"><AlertCircle size={14} />{errors.fullName}</p>) }
              </div>
              {/* Email */}
              <div className="form-group">
                <label htmlFor="email" className="form-label">Email address</label>
                <div className="input-container">
                  <Mail className="input-icon-left" size={19} />
                  <input
                    id="email"
                    type="email"
                    autoComplete="email"
                    placeholder="name@company.com"
                    value={email}
                    onChange={(e) => { setEmail(e.target.value); if (errors.email) setErrors(prev => ({ ...prev, email: '' })); }}
                    className={`form-input ${errors.email ? 'input-error' : ''}`}
                    aria-invalid={errors.email ? 'true' : 'false'}
                  />
                </div>
                {errors.email && (<p className="error-text"><AlertCircle size={14} />{errors.email}</p>) }
              </div>
              {/* Password */}
              <div className="form-group">
                <label htmlFor="password" className="form-label">Password</label>
                <div className="input-container">
                  <Lock className="input-icon-left" size={19} />
                  <input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    placeholder="At least 8 characters"
                    value={password}
                    onChange={(e) => { setPassword(e.target.value); if (errors.password) setErrors(prev => ({ ...prev, password: '' })); }}
                    className={`form-input ${errors.password ? 'input-error' : ''}`}
                    aria-invalid={errors.password ? 'true' : 'false'}
                  />
                  <button type="button" className="password-toggle-btn" onClick={() => setShowPassword(!showPassword)} aria-label={showPassword ? 'Hide password' : 'Show password'}>
                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
                {/* Password strength bar */}
                {password && (
                  <div className="password-strength-wrapper" style={{ marginTop: '4px' }}>
                    <div className="password-strength-bar" style={{
                      width: `${passwordStrength}%`,
                      background: passwordStrength < 50 ? '#ef4444' : passwordStrength < 80 ? '#fbbf24' : '#10b981',
                      height: '4px',
                      borderRadius: '2px'
                    }} />
                    <small style={{ marginLeft: '8px', color: '#666' }}>{passwordStrength < 50 ? 'Weak' : passwordStrength < 80 ? 'Medium' : 'Strong'}</small>
                  </div>
                )}
                {errors.password && (<p className="error-text"><AlertCircle size={14} />{errors.password}</p>) }
              </div>
              {/* Confirm Password */}
              <div className="form-group">
                <label htmlFor="confirmPassword" className="form-label">Confirm password</label>
                <div className="input-container">
                  <Lock className="input-icon-left" size={19} />
                  <input
                    id="confirmPassword"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    placeholder="Re-enter password"
                    value={confirmPassword}
                    onChange={(e) => { setConfirmPassword(e.target.value); if (errors.confirmPassword) setErrors(prev => ({ ...prev, confirmPassword: '' })); }}
                    className={`form-input ${errors.confirmPassword ? 'input-error' : ''}`}
                    aria-invalid={errors.confirmPassword ? 'true' : 'false'}
                  />
                </div>
                {errors.confirmPassword && (<p className="error-text"><AlertCircle size={14} />{errors.confirmPassword}</p>) }
              </div>
              {/* Terms Checkbox */}
              <div className="form-group">
                <label className="checkbox-container">
                  <input
                    id="terms"
                    type="checkbox"
                    checked={termsAccepted}
                    onChange={(e) => { setTermsAccepted(e.target.checked); if (errors.terms) setErrors(prev => ({ ...prev, terms: '' })); }}
                    className="custom-checkbox"
                    aria-invalid={errors.terms ? 'true' : 'false'}
                    aria-describedby={errors.terms ? 'terms-error' : 'policy-draft-help'}
                  />
                  <span className="checkbox-label-text">
                    I agree to the <Link to="/terms" className="inline-link">Terms of Service</Link> and acknowledge the <Link to="/privacy" className="inline-link">Privacy Policy</Link>
                  </span>
                </label>
                <p id="policy-draft-help" className="policy-consent-note">The linked policy outlines are drafts pending owner approval. Production signup stays disabled until final policies are published.</p>
                {errors.terms && (<p id="terms-error" className="error-text"><AlertCircle size={14} />{errors.terms}</p>) }
              </div>
              {/* Submit Button */}
              <Button type="submit" disabled={submitting || Boolean(verificationResult)} variant="primary" fullWidth>
                {submitting ? (
                  <>
                    <Loader2 size={18} className="animate-spin" />
                    <span>Creating account...</span>
                  </>
                ) : (
                  <>
                    <span>Create Account</span>
                    <ArrowRight size={17} />
                  </>
                )}
              </Button>
              {/* Footer Switch Prompt */}
              <div className="auth-card-footer">
                <p className="footer-prompt">
                  Already have an account? <Link to="/login" className="auth-switch-link">Sign In</Link>
                </p>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Signup;
