import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { ToastProvider } from './context/ToastContext';
import Login from './pages/Login';
import Signup from './pages/Signup';
import ForgotPassword from './pages/ForgotPassword';
import Dashboard from './pages/Dashboard';
import Profile from './pages/Profile';
import InterviewSetup from './pages/InterviewSetup';
import InterviewSession from './pages/InterviewSession';
import InterviewResults from './pages/InterviewResults';
import SkillGapAnalyzer from './pages/SkillGapAnalyzer';
import SessionHistory from './pages/SessionHistory';
import PrepPlanPage from './pages/PrepPlanPage';
import PrepHub from './pages/PrepHub';
import DsaPractice from './pages/DsaPractice';
import DsaProblemDetail from './pages/DsaProblemDetail';
import SqlPractice from './pages/SqlPractice';
import SqlProblemDetail from './pages/SqlProblemDetail';
import AptitudeSection from './pages/AptitudeSection';
import CommunityPage from './pages/CommunityPage';
import CommunityPostDetail from './pages/CommunityPostDetail';
import MySpacePage from './pages/MySpacePage';
import GamificationPage from './pages/GamificationPage';
import BlogsPage from './pages/BlogsPage';
import BlogArticlePage from './pages/BlogArticlePage';
import SettingsPage from './pages/SettingsPage';
import HelpSupportPage from './pages/HelpSupportPage';
import ResetPassword from './pages/ResetPassword';
import VerifyEmail from './pages/VerifyEmail';
import PolicyDraft from './pages/PolicyDraft';
import FeaturePreview from './pages/FeaturePreview';
import ErrorBoundary from './components/ErrorBoundary';
import { Loader2 } from 'lucide-react';

// Protected Route Wrapper (redirects unauthenticated to /login)
const ProtectedRoute = ({ children }) => {
  const { user, loading, authError, checkAuth, isJustLoggedOut } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div style={{
        minHeight: '100vh',
        backgroundColor: 'var(--bg-page, #0b0f19)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        color: 'var(--primary, #2563eb)'
      }}>
        <Loader2 size={32} className="animate-spin" />
      </div>
    );
  }

  if (authError && !user) {
    return (
      <main style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', padding: '24px', background: 'var(--bg-page, #0b0f19)', color: 'var(--text-primary, #f9fafb)' }}>
        <section style={{ maxWidth: '440px', padding: '28px', borderRadius: '16px', border: '1px solid var(--border-subtle, rgba(255,255,255,0.12))', background: 'var(--bg-surface, #111827)' }}>
          <h1 style={{ marginTop: 0 }}>We could not verify your session</h1>
          <p role="alert">{authError}</p>
          <button type="button" onClick={checkAuth}>Retry session check</button>
          <p><a href="/login">Go to sign in</a></p>
        </section>
      </main>
    );
  }

  if (!user) {
    if (isJustLoggedOut()) {
      return (
        <Navigate
          to="/login"
          replace
          state={{ logoutMessage: 'Signed out successfully.' }}
        />
      );
    }
    return (
      <Navigate
        to="/login"
        replace
        state={{ from: location, authMessage: 'Please sign in to access this page.' }}
      />
    );
  }

  return children;
};

// Public Only Route Wrapper (redirects already-logged-in users away to /dashboard or intended page)
const PublicOnlyRoute = ({ children }) => {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div style={{
        minHeight: '100vh',
        backgroundColor: 'var(--bg-page, #0b0f19)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        color: 'var(--primary, #2563eb)'
      }}>
        <Loader2 size={32} className="animate-spin" />
      </div>
    );
  }

  if (user) {
    const redirectPath = location.state?.from?.pathname || '/dashboard';
    return <Navigate to={redirectPath} replace />;
  }

  return children;
};

// Root index redirector based on auth
const IndexRedirect = () => {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <div style={{
        minHeight: '100vh',
        backgroundColor: 'var(--bg-page, #0b0f19)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        color: 'var(--primary, #2563eb)'
      }}>
        <Loader2 size={32} className="animate-spin" />
      </div>
    );
  }
  return <Navigate to={user ? '/dashboard' : '/login'} replace />;
};

function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider>
        <ToastProvider>
          <AuthProvider>
            <Router>
          <Routes>
          <Route path="/" element={<IndexRedirect />} />
          <Route path="/login" element={<PublicOnlyRoute><Login /></PublicOnlyRoute>} />
          <Route path="/signup" element={<PublicOnlyRoute><Signup /></PublicOnlyRoute>} />
          <Route path="/forgot-password" element={<PublicOnlyRoute><ForgotPassword /></PublicOnlyRoute>} />
          <Route path="/reset-password/:token" element={<PublicOnlyRoute><ResetPassword /></PublicOnlyRoute>} />
          <Route path="/verify-email" element={<VerifyEmail />} />
          <Route path="/verify-email/:token" element={<VerifyEmail />} />
          <Route path="/terms" element={<PolicyDraft />} />
          <Route path="/privacy" element={<PolicyDraft />} />
          <Route 
            path="/dashboard" 
            element={
              <ProtectedRoute>
                <Dashboard />
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/profile" 
            element={
              <ProtectedRoute>
                <Profile />
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/interview/setup" 
            element={
              <ProtectedRoute>
                <InterviewSetup />
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/interview/:id" 
            element={
              <ProtectedRoute>
                <InterviewSession />
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/interview/:id/results" 
            element={
              <ProtectedRoute>
                <InterviewResults />
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/skills" 
            element={
              <ProtectedRoute>
                <SkillGapAnalyzer />
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/history" 
            element={
              <ProtectedRoute>
                <SessionHistory />
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/plan" 
            element={
              <ProtectedRoute>
                <PrepPlanPage />
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/prep-hub" 
            element={
              <ProtectedRoute>
                <PrepHub />
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/prep-hub/:categoryId" 
            element={
              <ProtectedRoute>
                <PrepHub />
              </ProtectedRoute>
            } 
          />
          <Route
            path="/dsa"
            element={
              <ProtectedRoute>
                <DsaPractice />
              </ProtectedRoute>
            }
          />
          <Route
            path="/dsa/:slug"
            element={
              <ProtectedRoute>
                <DsaProblemDetail />
              </ProtectedRoute>
            }
          />
          <Route
            path="/sql"
            element={
              <ProtectedRoute>
                <SqlPractice />
              </ProtectedRoute>
            }
          />
          <Route
            path="/sql/:slug"
            element={
              <ProtectedRoute>
                <SqlProblemDetail />
              </ProtectedRoute>
            }
          />
          <Route
            path="/aptitude"
            element={
              <ProtectedRoute>
                <Navigate to="/aptitude/quantitative" replace />
              </ProtectedRoute>
            }
          />
          <Route
            path="/aptitude/quantitative"
            element={
              <ProtectedRoute>
                <AptitudeSection key="quantitative" section="quantitative" />
              </ProtectedRoute>
            }
          />
          <Route
            path="/aptitude/logical"
            element={
              <ProtectedRoute>
                <AptitudeSection key="logical" section="logical" />
              </ProtectedRoute>
            }
          />
          <Route
            path="/aptitude/verbal"
            element={
              <ProtectedRoute>
                <AptitudeSection key="verbal" section="verbal" />
              </ProtectedRoute>
            }
          />
          <Route
            path="/community"
            element={
              <ProtectedRoute>
                <CommunityPage key="community" defaultType="all" />
              </ProtectedRoute>
            }
          />
          <Route
            path="/community/posts/:id"
            element={
              <ProtectedRoute>
                <CommunityPostDetail />
              </ProtectedRoute>
            }
          />
          <Route
            path="/interview-experiences"
            element={
              <ProtectedRoute>
                <CommunityPage key="experiences" defaultType="interview_experience" />
              </ProtectedRoute>
            }
          />
          <Route
            path="/my-space"
            element={
              <ProtectedRoute>
                <Navigate to="/my-space/notes" replace />
              </ProtectedRoute>
            }
          />
          <Route
            path="/my-space/notes"
            element={
              <ProtectedRoute>
                <MySpacePage key="notes" activeTab="notes" />
              </ProtectedRoute>
            }
          />
          <Route
            path="/my-space/lists"
            element={
              <ProtectedRoute>
                <MySpacePage key="lists" activeTab="lists" />
              </ProtectedRoute>
            }
          />
          <Route
            path="/my-space/codespace"
            element={
              <ProtectedRoute>
                <MySpacePage key="codespace" activeTab="codespace" />
              </ProtectedRoute>
            }
          />
          <Route
            path="/my-space/bookmarks"
            element={
              <ProtectedRoute>
                <MySpacePage key="bookmarks" activeTab="bookmarks" />
              </ProtectedRoute>
            }
          />
          <Route
            path="/my-space/submissions"
            element={
              <ProtectedRoute>
                <MySpacePage key="submissions" activeTab="submissions" />
              </ProtectedRoute>
            }
          />
          <Route
            path="/my-space/history"
            element={
              <ProtectedRoute>
                <MySpacePage key="history" activeTab="history" />
              </ProtectedRoute>
            }
          />
          <Route
            path="/ide"
            element={
              <ProtectedRoute>
                <MySpacePage key="ide" activeTab="codespace" isIdeRoute />
              </ProtectedRoute>
            }
          />
          <Route
            path="/gamification"
            element={
              <ProtectedRoute>
                <GamificationPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/blogs"
            element={
              <ProtectedRoute>
                <BlogsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/blogs/:slug"
            element={
              <ProtectedRoute>
                <BlogArticlePage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/settings"
            element={
              <ProtectedRoute>
                <SettingsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/help-support"
            element={
              <ProtectedRoute>
                <HelpSupportPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/features/:feature"
            element={
              <ProtectedRoute>
                <FeaturePreview />
              </ProtectedRoute>
            }
          />
          {/* Fallback to index */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Router>
    </AuthProvider>
    </ToastProvider>
    </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;
