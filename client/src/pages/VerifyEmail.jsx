import React, { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { AlertCircle, CheckCircle2, Loader2, MailCheck, Sparkles } from 'lucide-react';
import Button from '../components/ui/Button';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import '../styles/auth.css';

const VerifyEmail = () => {
  const { token } = useParams();
  const navigate = useNavigate();
  const { checkAuth } = useAuth();
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleVerify = async () => {
    setError('');
    setSubmitting(true);
    try {
      await api.post('/auth/verify-email', { token });
      await checkAuth();
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(err.response?.data?.message || 'This verification link could not be confirmed. Request a new link and try again.');
    } finally {
      setSubmitting(false);
    }
  };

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
              <h1 className="brand-headline">One quick step <br /><span>to get started.</span></h1>
              <p className="brand-tagline">Confirm your email address to keep your InterviewAce AI account secure and ready for practice.</p>
            </div>
          </div>
        </div>

        <div className="auth-right">
          <div className="auth-card">
            <div className="card-header">
              <MailCheck size={28} color="var(--primary, #3b82f6)" />
              <h2 className="card-title">Verify your email</h2>
              <p className="card-subtitle">Use the button below to confirm this address and finish creating your account.</p>
            </div>

            {error && (
              <div className="auth-alert-error" role="alert">
                <AlertCircle size={18} /><span>{error}</span>
              </div>
            )}

            <Button type="button" variant="primary" fullWidth disabled={submitting} onClick={handleVerify}>
              {submitting ? <><Loader2 size={18} className="animate-spin" /><span>Verifying...</span></> : <><CheckCircle2 size={18} /><span>Verify email address</span></>}
            </Button>

            <div className="auth-card-footer">
              <p className="footer-prompt">Need a fresh link? <Link to="/login" className="auth-switch-link">Return to sign in</Link></p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default VerifyEmail;
