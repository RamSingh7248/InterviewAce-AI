import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate, Link, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useToast } from '../context/ToastContext';
import api from '../services/api';
import UserMenu from '../components/UserMenu';
import DashboardSidebar from '../components/DashboardSidebar';
import OnboardingModal from '../components/OnboardingModal';
import Button from '../components/ui/Button';
import { normalizePrepPlanResponse } from '../utils/dashboard';
import { DASHBOARD_NAV_ITEMS } from '../utils/dashboardNavigation';
import { 
  Sparkles, 
  Award, 
  ArrowRight, 
  TrendingUp,
  Clock,
  ChevronRight,
  Target,
  Calendar,
  CheckSquare,
  Square,
  Flame,
  Code2,
  Play,
  RotateCcw,
  Trash2,
  AlertCircle,
  BarChart3,
  Compass,
  Menu,
  X,
  Search,
  Bell,
  Sun,
  Moon
} from 'lucide-react';

export default function Dashboard() {
  const { user } = useAuth();
  const { resolvedTheme, setTheme } = useTheme();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const searchContainerRef = useRef(null);
  const notificationContainerRef = useRef(null);

  const [stats, setStats] = useState({ completedCount: 0, averageScore: null, recent: [] });
  const [skillOverview, setSkillOverview] = useState(null);
  const [currentPlan, setCurrentPlan] = useState(null);
  const [activeSession, setActiveSession] = useState(null);
  const [dsaTopics, setDsaTopics] = useState([]);
  const [recommendedProblems, setRecommendedProblems] = useState([]);
  const [togglingTaskId, setTogglingTaskId] = useState(null);
  const [discardingSession, setDiscardingSession] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notificationOpen, setNotificationOpen] = useState(false);
  const [globalSearch, setGlobalSearch] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const [onboardingDismissed, setOnboardingDismissed] = useState(false);
  const [dateSeed] = useState(() => new Date().toISOString().slice(0, 10).split('').reduce((total, char) => total + char.charCodeAt(0), 0));
  const showOnboarding = user?.onboardingCompleted === false && !onboardingDismissed;

  useEffect(() => {
    const handleOutsideClick = (event) => {
      if (notificationContainerRef.current && !notificationContainerRef.current.contains(event.target)) {
        setNotificationOpen(false);
      }
      if (searchContainerRef.current && !searchContainerRef.current.contains(event.target)) {
        setSearchFocused(false);
      }
    };
    const handleEscape = (event) => {
      if (event.key === 'Escape') {
        setNotificationOpen(false);
        setSearchFocused(false);
        setMobileMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleEscape);
    };
  }, []);

  const fetchDashboardData = useCallback(async () => {
    try {
      const [statsRes, skillsRes, planRes, inProgressRes, topicsRes, problemsRes] = await Promise.allSettled([
        api.get('/interviews/stats'),
        api.get('/skills/overview'),
        api.get('/prep-plan/current'),
        api.get('/interviews?status=in_progress&limit=1'),
        api.get('/questions/topics?category=DSA'),
        api.get('/questions?category=DSA&limit=10')
      ]);

      const dashboardResponses = [statsRes, skillsRes, planRes, inProgressRes, topicsRes, problemsRes];
      const hasRequestFailures = dashboardResponses.some((result) => result.status === 'rejected');

      if (statsRes.status === 'fulfilled' && statsRes.value?.data?.status === 'success') {
        setStats(statsRes.value.data.stats || { completedCount: 0, averageScore: null, recent: [] });
      }

      if (skillsRes.status === 'fulfilled' && skillsRes.value?.data?.status === 'success') {
        setSkillOverview(skillsRes.value.data.data || null);
      }

      if (planRes.status === 'fulfilled' && planRes.value?.data?.status === 'success') {
        setCurrentPlan(normalizePrepPlanResponse(planRes.value.data));
      }

      if (inProgressRes.status === 'fulfilled' && inProgressRes.value?.data?.status === 'success') {
        const inProg = inProgressRes.value.data.interviews?.[0];
        setActiveSession(inProg || null);
      }
      if (topicsRes.status === 'fulfilled' && topicsRes.value?.data?.status === 'success') {
        setDsaTopics(Array.isArray(topicsRes.value.data.topics) ? topicsRes.value.data.topics : []);
      }
      if (problemsRes.status === 'fulfilled' && problemsRes.value?.data?.status === 'success') {
        setRecommendedProblems(problemsRes.value.data.data?.questions || []);
      }
      if (hasRequestFailures) {
        setError('Some dashboard information could not be loaded. Please retry to refresh it.');
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load dashboard data. Please try again.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (active) fetchDashboardData();
    });
    return () => { active = false; };
  }, [fetchDashboardData]);

  // Handle Prep Plan task toggling
  const handleTogglePlanTask = async (taskId, currentStatus) => {
    if (!currentPlan) return;
    setTogglingTaskId(taskId);
    try {
      const res = await api.put(`/prep-plan/tasks/${taskId}/toggle`, {
        completed: !currentStatus
      });
      if (res.data?.status === 'success') {
        setCurrentPlan(normalizePrepPlanResponse(res.data));
        showToast(
          !currentStatus ? 'Study task marked complete!' : 'Study task marked incomplete.',
          'success'
        );
      }
    } catch (err) {
      const msg = err.response?.data?.message || 'Could not update that preparation task. Please try again.';
      setError(msg);
      showToast(msg, 'error');
    } finally {
      setTogglingTaskId(null);
    }
  };

  // Discard incomplete session
  const handleDiscardSession = async (sessionId) => {
    if (!sessionId) return;
    setDiscardingSession(true);
    try {
      await api.delete(`/interviews/${sessionId}`);
      setActiveSession(null);
      showToast('Incomplete interview session discarded.', 'info');
    } catch (err) {
      const msg = err.response?.data?.message || 'Could not discard that interview. Please try again.';
      setError(msg);
      showToast(msg, 'error');
    } finally {
      setDiscardingSession(false);
    }
  };

  const getScoreColor = (score) => {
    if (score >= 70) return '#10b981';
    if (score >= 50) return '#f59e0b';
    return '#ef4444';
  };

  const getScoreBadgeBg = (score) => {
    if (score >= 70) return 'rgba(16, 185, 129, 0.12)';
    if (score >= 50) return 'rgba(245, 158, 11, 0.12)';
    return 'rgba(239, 68, 68, 0.12)';
  };

  // Generate dynamic motivational message based on performance
  const getMotivationalStatus = () => {
    const count = stats.completedCount || 0;
    const avg = stats.averageScore;
    if (count === 0) {
      return "🚀 Welcome! Complete your first diagnostic mock to benchmark readiness for your target role.";
    }
    if (avg >= 80) {
      return "🔥 Outstanding work! You are performing in the top tier with consistent 80%+ scores.";
    }
    if (avg >= 65) {
      return "📈 Great momentum! Your practice sessions show steady improvement across core topics.";
    }
    return "💡 Keep pushing! Targeted revision of missed concepts will quickly boost your scores.";
  };

  const streakDays = currentPlan?.streakDays ?? 0;
  const todayPlanDay = currentPlan?.schedule?.find((day) => day.dayNumber === currentPlan.currentDay) || currentPlan?.schedule?.[0];
  const pendingPlanTasks = (todayPlanDay?.tasks || []).filter((task) => !task.isCompleted);
  const completedTodayTasks = (todayPlanDay?.tasks || []).filter((task) => task.isCompleted).length;
  const dailyGoalProgress = todayPlanDay?.tasks?.length
    ? Math.round((completedTodayTasks / todayPlanDay.tasks.length) * 100)
    : 0;
  const problemOfTheDay = recommendedProblems.length ? recommendedProblems[dateSeed % recommendedProblems.length] : null;
  const recommendedProblemList = recommendedProblems.filter((problem) => problem._id !== problemOfTheDay?._id).slice(0, 3);
  const earnedAchievements = [
    ...(stats.completedCount > 0 ? [{ title: 'First Interview', detail: 'Completed an AI mock interview.' }] : []),
    ...(streakDays >= 3 ? [{ title: 'Three Day Streak', detail: 'Studied on three consecutive days.' }] : []),
    ...(currentPlan?.progressPercentage === 100 ? [{ title: 'Plan Complete', detail: 'Completed every task in your current study plan.' }] : [])
  ];
  const searchMatches = globalSearch.trim()
    ? DASHBOARD_NAV_ITEMS.filter((item) => item.label.toLowerCase().includes(globalSearch.trim().toLowerCase())).slice(0, 6)
    : [];
  const readinessPercent = skillOverview?.overallScore ?? (stats.averageScore ? Math.round(stats.averageScore * 0.95) : null);

  // Score trend data
  const trendHistory = skillOverview?.scoreHistory?.length 
    ? skillOverview.scoreHistory 
    : (stats.recent?.length ? stats.recent.map(r => ({ score: r.finalScore, category: r.category, date: r.createdAt })).reverse() : []);

  return (
    <div style={{
      minHeight: '100vh',
      backgroundColor: 'var(--bg-page, #0b0f19)',
      color: 'var(--text-primary, #f9fafb)',
      transition: 'background-color 0.15s ease, color 0.15s ease'
    }}>
      {/* Onboarding Modal */}
      <OnboardingModal isOpen={showOnboarding} onClose={() => setOnboardingDismissed(true)} />

      {/* Main Top Header */}
      <header className="dashboard-header" style={{
        backgroundColor: 'var(--bg-surface, #111827)',
        borderBottom: '1px solid var(--border-subtle, rgba(255, 255, 255, 0.08))',
        padding: '0 24px',
        height: '64px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        position: 'sticky',
        top: 0,
        zIndex: 100
      }}>
        {/* Left: Brand Logo */}
        <div className="dashboard-header-brand" style={{ display: 'flex', alignItems: 'center', gap: '32px' }}>
          <Link 
            to="/dashboard" 
            className="dashboard-brand-link"
            style={{ 
              display: 'flex', 
              alignItems: 'center', 
              gap: '10px',
              textDecoration: 'none' 
            }}
          >
            <div style={{
              width: '32px',
              height: '32px',
              borderRadius: '8px',
              backgroundColor: 'var(--primary, #2563eb)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#ffffff',
              boxShadow: '0 2px 8px rgba(37, 99, 235, 0.35)'
            }}>
              <Sparkles size={17} />
            </div>
            <span className="dashboard-brand-label" style={{
              fontSize: '1.15rem', 
              fontWeight: 700, 
              color: 'var(--text-primary, #ffffff)', 
              letterSpacing: '-0.01em' 
            }}>
              InterviewAce AI
            </span>
          </Link>

        </div>

        <div className="dashboard-global-search" ref={searchContainerRef}>
          <button
            type="button"
            className="dashboard-search-trigger"
            aria-label="Focus section search"
            onClick={() => {
              setNotificationOpen(false);
              setSearchFocused(true);
              document.getElementById('dashboard-search-input')?.focus();
            }}
          >
            <Search size={17} aria-hidden="true" />
          </button>
          <input
            id="dashboard-search-input"
            name="dashboardSearch"
            value={globalSearch}
            onFocus={() => {
              setNotificationOpen(false);
              setSearchFocused(true);
            }}
            onChange={(event) => {
              setGlobalSearch(event.target.value);
              setSearchFocused(true);
            }}
            onKeyDown={(event) => {
              if (event.key === 'Enter' && searchMatches[0]) {
                navigate(searchMatches[0].to);
                setGlobalSearch('');
                setSearchFocused(false);
              }
              if (event.key === 'Escape') {
                setGlobalSearch('');
                setSearchFocused(false);
              }
            }}
            placeholder="Search sections"
            aria-label="Search InterviewAce sections"
            aria-expanded={Boolean(globalSearch && searchFocused)}
            aria-controls="dashboard-search-results"
          />
          {globalSearch && searchFocused && (
            <div id="dashboard-search-results" className="dashboard-search-results" role="listbox" aria-label="Matching sections">
              {searchMatches.length ? searchMatches.map((item) => (
                <button
                  type="button"
                  key={item.feature}
                  role="option"
                  aria-selected="false"
                  onClick={() => {
                    navigate(item.to);
                    setGlobalSearch('');
                    setSearchFocused(false);
                  }}
                >
                  <span>{item.label}</span><ArrowRight size={14} />
                </button>
              )) : <p>No matching sections.</p>}
            </div>
          )}
        </div>

        {/* Right: User Menu & Mobile Trigger */}
        <div className="dashboard-header-actions" style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div className="dashboard-header-action-wrap">
            <button
              type="button"
              className="dashboard-header-icon-button"
              aria-label={resolvedTheme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
              title={resolvedTheme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
              onClick={() => setTheme(resolvedTheme === 'dark' ? 'light' : 'dark')}
            >
              {resolvedTheme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
            </button>
          </div>
          <div className="dashboard-header-action-wrap" ref={notificationContainerRef}>
            <button
              type="button"
              className="dashboard-header-icon-button"
              aria-label={`Study reminders${pendingPlanTasks.length ? `, ${pendingPlanTasks.length} pending tasks` : ''}`}
              aria-expanded={notificationOpen}
              aria-haspopup="dialog"
              onClick={() => {
                setSearchFocused(false);
                setNotificationOpen((open) => !open);
              }}
            >
              <Bell size={18} />
              {pendingPlanTasks.length > 0 && <span className="dashboard-notification-count">{pendingPlanTasks.length}</span>}
            </button>
            {notificationOpen && (
              <div className="dashboard-notification-panel" role="dialog" aria-label="Study reminders">
                <h2>Today’s study tasks</h2>
                {pendingPlanTasks.length ? (
                  <>
                    <p>{pendingPlanTasks.length} task{pendingPlanTasks.length === 1 ? '' : 's'} left in your plan.</p>
                    {pendingPlanTasks.slice(0, 4).map((task) => (
                      <button key={task.taskId} type="button" onClick={() => { setNotificationOpen(false); navigate('/plan'); }}>
                        <span>{task.title}</span><ArrowRight size={14} />
                      </button>
                    ))}
                  </>
                ) : <p>No pending study tasks for today.</p>}
              </div>
            )}
          </div>
          <UserMenu />
          <button
            type="button"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="mobile-menu-btn"
            style={{
              background: 'none',
              border: 'none',
              color: 'var(--text-primary)',
              cursor: 'pointer',
              padding: '6px'
            }}
            aria-label="Toggle Navigation"
            aria-expanded={mobileMenuOpen}
          >
            {mobileMenuOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </header>

      {/* Mobile Nav Dropdown */}
      {mobileMenuOpen && (
        <nav aria-label="Mobile navigation" className="dashboard-mobile-nav" style={{
          backgroundColor: 'var(--bg-surface)',
          borderBottom: '1px solid var(--border-subtle)',
          padding: '12px 20px',
          display: 'flex',
          flexDirection: 'column',
          gap: '4px'
        }}>
          {DASHBOARD_NAV_ITEMS.map((item) => {
            const isActive = location.pathname === item.to;
            return (
              <Link
                key={item.feature}
                to={item.to}
                onClick={() => setMobileMenuOpen(false)}
                className={`dashboard-mobile-nav-link${isActive ? ' is-active' : ''}`}
              >
                <span>{item.label}</span>
                <ChevronRight size={14} />
              </Link>
            );
          })}
        </nav>
      )}

      <div className="dashboard-shell">
        <DashboardSidebar />
      {/* Main Container */}
      <main className="dashboard-main" style={{ maxWidth: '1120px', width: '100%', margin: '0 auto', padding: '28px 20px 60px 20px' }}>
        
        {/* Real Error State */}
        {error && (
          <div style={{
            backgroundColor: 'rgba(239, 68, 68, 0.1)',
            border: '1px solid rgba(239, 68, 68, 0.3)',
            borderRadius: '12px',
            padding: '16px 20px',
            marginBottom: '24px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '12px',
            color: '#ef4444'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <AlertCircle size={20} />
              <span style={{ fontSize: '0.9rem' }}>{error}</span>
            </div>
            <Button size="sm" variant="outline" fullWidth={false} onClick={() => { setError(''); setLoading(true); fetchDashboardData(); }}>
              <RotateCcw size={14} /> Retry
            </Button>
          </div>
        )}

        {/* Loading Skeletons */}
        {loading ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
            {/* Banner Skeleton */}
            <div style={{
              height: '140px',
              backgroundColor: 'var(--bg-surface, #111827)',
              borderRadius: '16px',
              border: '1px solid var(--border-subtle, rgba(255,255,255,0.06))',
              animation: 'pulse 1.5s infinite ease-in-out'
            }} />
            {/* Stats Cards Skeleton */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '16px' }}>
              {[1, 2, 3, 4].map(n => (
                <div key={n} style={{
                  height: '105px',
                  backgroundColor: 'var(--bg-surface, #111827)',
                  borderRadius: '12px',
                  border: '1px solid var(--border-subtle, rgba(255,255,255,0.06))',
                  animation: 'pulse 1.5s infinite ease-in-out'
                }} />
              ))}
            </div>
          </div>
        ) : (
          <>
            {/* Section 1: Welcome & Motivational Section */}
            <section style={{
              backgroundColor: 'var(--bg-surface)',
              border: '1px solid var(--border-subtle)',
              borderRadius: '16px',
              padding: '24px 28px',
              marginBottom: '24px',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '20px',
              boxShadow: 'var(--shadow-card)'
            }}>
              <div style={{ maxWidth: '680px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '8px', flexWrap: 'wrap' }}>
                  <div style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '5px',
                    color: 'var(--warning-text, #f59e0b)',
                    backgroundColor: 'var(--warning-subtle, rgba(245, 158, 11, 0.12))',
                    padding: '3px 10px',
                    borderRadius: '20px',
                    fontSize: '0.78rem',
                    fontWeight: 700
                  }}>
                    <Flame size={14} />
                    <span>{streakDays} Day Streak</span>
                  </div>

                  <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                    • Role Target: <strong style={{ color: 'var(--text-primary)' }}>{user?.preferences?.targetRole || 'Software Engineer'}</strong>
                  </span>
                </div>

                <h1 style={{
                  fontSize: '1.65rem',
                  fontWeight: 700,
                  margin: '0 0 8px 0',
                  color: 'var(--text-primary)',
                  letterSpacing: '-0.02em'
                }}>
                  Welcome back, {user?.name || 'Engineer'}
                </h1>

                <p style={{
                  color: 'var(--text-secondary)',
                  margin: 0,
                  fontSize: '0.92rem',
                  lineHeight: '1.5'
                }}>
                  {getMotivationalStatus()}
                </p>
              </div>

              {/* Quick Actions Buttons */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
                <Button
                  variant="primary"
                  fullWidth={false}
                  onClick={() => navigate('/interview/setup')}
                >
                  <Play size={15} fill="currentColor" />
                  <span>Start New Interview</span>
                </Button>

                <Button
                  variant="secondary"
                  fullWidth={false}
                  onClick={() => navigate('/interview/setup?mode=live_coding')}
                >
                  <Code2 size={16} />
                  <span>Practice Coding</span>
                </Button>
              </div>
            </section>

            {/* Section 2: Key Stats Cards (4 Metrics) */}
            <section style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
              gap: '16px',
              marginBottom: '24px'
            }}>
              {/* Total Interviews */}
              <div style={{
                backgroundColor: 'var(--bg-surface, #111827)',
                border: '1px solid var(--border-subtle, rgba(255, 255, 255, 0.08))',
                borderRadius: '12px',
                padding: '18px 20px',
                display: 'flex',
                alignItems: 'center',
                gap: '14px'
              }}>
                <div style={{
                  width: '44px',
                  height: '44px',
                  borderRadius: '10px',
                  backgroundColor: 'rgba(37, 99, 235, 0.12)',
                  color: '#3b82f6',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}>
                  <Award size={22} />
                </div>
                <div>
                  <div style={{ fontSize: '1.6rem', fontWeight: 800, lineHeight: 1.1 }}>
                    {stats.completedCount}
                  </div>
                  <div style={{ fontSize: '0.78rem', color: 'var(--text-muted, #9ca3af)', marginTop: '4px' }}>
                    Total Interviews Taken
                  </div>
                </div>
              </div>

              {/* Average Score */}
              <div style={{
                backgroundColor: 'var(--bg-surface, #111827)',
                border: '1px solid var(--border-subtle, rgba(255, 255, 255, 0.08))',
                borderRadius: '12px',
                padding: '18px 20px',
                display: 'flex',
                alignItems: 'center',
                gap: '14px'
              }}>
                <div style={{
                  width: '44px',
                  height: '44px',
                  borderRadius: '10px',
                  backgroundColor: 'rgba(16, 185, 129, 0.12)',
                  color: '#10b981',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}>
                  <TrendingUp size={22} />
                </div>
                <div>
                  <div style={{ 
                    fontSize: '1.6rem', 
                    fontWeight: 800, 
                    lineHeight: 1.1,
                    color: stats.averageScore !== null ? getScoreColor(stats.averageScore) : 'var(--text-muted)'
                  }}>
                    {stats.averageScore !== null ? `${stats.averageScore}%` : '—'}
                  </div>
                  <div style={{ fontSize: '0.78rem', color: 'var(--text-muted, #9ca3af)', marginTop: '4px' }}>
                    Average Mock Score
                  </div>
                </div>
              </div>

              {/* Current Streak */}
              <div style={{
                backgroundColor: 'var(--bg-surface, #111827)',
                border: '1px solid var(--border-subtle, rgba(255, 255, 255, 0.08))',
                borderRadius: '12px',
                padding: '18px 20px',
                display: 'flex',
                alignItems: 'center',
                gap: '14px'
              }}>
                <div style={{
                  width: '44px',
                  height: '44px',
                  borderRadius: '10px',
                  backgroundColor: 'rgba(245, 158, 11, 0.12)',
                  color: '#f59e0b',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}>
                  <Flame size={22} />
                </div>
                <div>
                  <div style={{ fontSize: '1.6rem', fontWeight: 800, lineHeight: 1.1, color: '#f59e0b' }}>
                    {streakDays} <span style={{ fontSize: '0.9rem', fontWeight: 600 }}>days</span>
                  </div>
                  <div style={{ fontSize: '0.78rem', color: 'var(--text-muted, #9ca3af)', marginTop: '4px' }}>
                    Active Daily Streak
                  </div>
                </div>
              </div>

              {/* Target Role Readiness */}
              <div style={{
                backgroundColor: 'var(--bg-surface, #111827)',
                border: '1px solid var(--border-subtle, rgba(255, 255, 255, 0.08))',
                borderRadius: '12px',
                padding: '18px 20px',
                display: 'flex',
                alignItems: 'center',
                gap: '14px'
              }}>
                <div style={{
                  width: '44px',
                  height: '44px',
                  borderRadius: '10px',
                  backgroundColor: 'rgba(168, 85, 247, 0.12)',
                  color: '#a855f7',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}>
                  <Target size={22} />
                </div>
                <div>
                  <div style={{ fontSize: '1.6rem', fontWeight: 800, lineHeight: 1.1, color: '#a855f7' }}>
                    {readinessPercent !== null ? `${readinessPercent}%` : 'Calibrating'}
                  </div>
                  <div style={{ fontSize: '0.78rem', color: 'var(--text-muted, #9ca3af)', marginTop: '4px' }}>
                    {readinessPercent !== null ? 'Target Role Readiness' : 'Take diagnostic mock'}
                  </div>
                </div>
              </div>
            </section>

            {/* Section 3: "Continue where you left off" */}
            {(activeSession || currentPlan) && (
              <section style={{ marginBottom: '24px' }}>
                <div style={{ display: 'grid', gridTemplateColumns: activeSession && currentPlan ? '1fr 1fr' : '1fr', gap: '20px' }}>
                  
                  {/* Incomplete Interview Resume Card */}
                  {activeSession && (
                    <div style={{
                      backgroundColor: 'rgba(37, 99, 235, 0.07)',
                      border: '1px solid rgba(37, 99, 235, 0.25)',
                      borderRadius: '14px',
                      padding: '20px 22px',
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'space-between',
                      gap: '14px'
                    }}>
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
                          <span style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '5px',
                            color: '#60a5fa',
                            backgroundColor: 'rgba(37, 99, 235, 0.15)',
                            padding: '3px 8px',
                            borderRadius: '4px',
                            fontSize: '0.72rem',
                            fontWeight: 700,
                            textTransform: 'uppercase'
                          }}>
                            <Play size={11} fill="currentColor" /> Session In Progress
                          </span>
                          <span style={{ fontSize: '0.75rem', color: 'var(--text-muted, #9ca3af)' }}>
                            Question {(activeSession.currentQuestionIndex || 0) + 1} of {activeSession.totalQuestions}
                          </span>
                        </div>

                        <h3 style={{ fontSize: '1.05rem', fontWeight: 700, margin: '0 0 4px 0', color: 'var(--text-primary)' }}>
                          {activeSession.category} • {activeSession.difficulty}
                        </h3>
                        <p style={{ margin: 0, fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                          {activeSession.topic ? `Focus: ${activeSession.topic}` : `Target Role: ${activeSession.targetRole || 'Software Engineer'}`}
                        </p>
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                        <Button
                          size="sm"
                          variant="primary"
                          fullWidth={false}
                          onClick={() => navigate(`/interview/${activeSession._id}`)}
                        >
                          <span>Resume Interview</span>
                          <ArrowRight size={14} />
                        </Button>

                        <button
                          type="button"
                          disabled={discardingSession}
                          onClick={() => handleDiscardSession(activeSession._id)}
                          style={{
                            background: 'none',
                            border: '1px solid var(--border-subtle)',
                            color: 'var(--text-muted)',
                            padding: '6px 12px',
                            borderRadius: '6px',
                            fontSize: '0.8rem',
                            cursor: 'pointer',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '4px'
                          }}
                        >
                          <Trash2 size={13} />
                          <span>Discard</span>
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Active Prep Plan Today's Tasks */}
                  {currentPlan && (() => {
                    const todayDay = currentPlan.schedule?.find(d => d.dayNumber === (currentPlan.currentDay || 1)) || currentPlan.schedule?.[0];
                    const dayTasks = todayDay?.tasks || [];
                    return (
                      <div style={{
                        backgroundColor: 'var(--bg-surface, #111827)',
                        border: '1px solid var(--border-subtle, rgba(255, 255, 255, 0.08))',
                        borderRadius: '14px',
                        padding: '20px 22px',
                        display: 'flex',
                        flexDirection: 'column',
                        justifyContent: 'space-between'
                      }}>
                        <div>
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '10px' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                              <Calendar size={16} color="var(--primary, #3b82f6)" />
                              <h3 style={{ fontSize: '0.98rem', fontWeight: 700, margin: 0 }}>
                                Today's Prep Plan: Day {todayDay?.dayNumber || 1} of {currentPlan.totalDays}
                              </h3>
                            </div>
                            <Link to="/plan" style={{ color: 'var(--primary, #3b82f6)', fontSize: '0.78rem', textDecoration: 'none', fontWeight: 600 }}>
                              Full Roadmap →
                            </Link>
                          </div>

                          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: '14px' }}>
                            {dayTasks.slice(0, 3).map((task) => (
                              <div
                                key={task.taskId}
                                style={{
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'space-between',
                                  backgroundColor: 'var(--bg-card-subtle)',
                                  border: '1px solid var(--border-subtle)',
                                  borderRadius: '6px',
                                  padding: '7px 10px'
                                }}
                              >
                                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flex: 1, minWidth: 0 }}>
                                  <button
                                    type="button"
                                    disabled={togglingTaskId === task.taskId}
                                    onClick={() => handleTogglePlanTask(task.taskId, task.isCompleted)}
                                    aria-label={`${task.isCompleted ? 'Mark incomplete' : 'Mark complete'}: ${task.title}`}
                                    style={{
                                      background: 'none',
                                      border: 'none',
                                      padding: 0,
                                      cursor: 'pointer',
                                      color: task.isCompleted ? '#10b981' : 'var(--text-muted, #9ca3af)',
                                      display: 'flex',
                                      alignItems: 'center'
                                    }}
                                  >
                                    {togglingTaskId === task.taskId
                                      ? <span aria-hidden="true">…</span>
                                      : task.isCompleted ? <CheckSquare size={16} /> : <Square size={16} />}
                                  </button>
                                  <span style={{
                                    fontSize: '0.82rem',
                                    color: task.isCompleted ? 'var(--text-muted, #9ca3af)' : 'var(--text-primary, #fff)',
                                    textDecoration: task.isCompleted ? 'line-through' : 'none',
                                    overflow: 'hidden',
                                    textOverflow: 'ellipsis',
                                    whiteSpace: 'nowrap'
                                  }}>
                                    {task.title}
                                  </span>
                                </div>
                                {task.deepLink && !task.isCompleted && (
                                  <Link
                                    to={task.deepLink}
                                    style={{
                                      fontSize: '0.72rem',
                                      color: '#38bdf8',
                                      textDecoration: 'none',
                                      fontWeight: 600,
                                      padding: '2px 6px',
                                      borderRadius: '4px',
                                      backgroundColor: 'rgba(56, 189, 248, 0.1)'
                                    }}
                                  >
                                    Launch
                                  </Link>
                                )}
                              </div>
                            ))}
                          </div>
                        </div>

                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                          <span>Roadmap Progress: {currentPlan.progressPercentage || 0}%</span>
                          <div style={{ width: '120px', height: '6px', backgroundColor: 'var(--bg-subtle)', borderRadius: '3px', overflow: 'hidden' }}>
                            <div style={{ width: `${currentPlan.progressPercentage || 0}%`, height: '100%', backgroundColor: 'var(--primary, #2563eb)' }} />
                          </div>
                        </div>
                      </div>
                    );
                  })()}
                </div>
              </section>
            )}

            {/* Empty State for Brand-New User (0 Completed Sessions) */}
            {stats.completedCount === 0 ? (
              <section style={{
                backgroundColor: 'var(--bg-surface)',
                border: '1px solid var(--border-subtle)',
                borderRadius: '16px',
                padding: '48px 32px',
                textAlign: 'center',
                boxShadow: 'var(--shadow-card)',
                marginBottom: '24px'
              }}>
                <div style={{
                  width: '64px',
                  height: '64px',
                  borderRadius: '16px',
                  backgroundColor: 'var(--primary-subtle)',
                  color: 'var(--primary-text)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  margin: '0 auto 20px auto'
                }}>
                  <Compass size={32} />
                </div>

                <h2 style={{ fontSize: '1.45rem', fontWeight: 700, margin: '0 0 10px 0', color: 'var(--text-primary)' }}>
                  Ready for your first AI Mock Interview?
                </h2>

                <p style={{
                  maxWidth: '560px',
                  margin: '0 auto 32px auto',
                  color: 'var(--text-secondary)',
                  fontSize: '0.94rem',
                  lineHeight: '1.6'
                }}>
                  Practice realistic behavioral and system architecture questions tailored to top tech company standards. Answer verbally or with text, run live code, and receive instantaneous granular evaluation reports.
                </p>

                {/* 3 Step Breakdown */}
                <div style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
                  gap: '20px',
                  maxWidth: '800px',
                  margin: '0 auto 36px auto',
                  textAlign: 'left'
                }}>
                  <div style={{
                    backgroundColor: 'var(--bg-card-subtle)',
                    border: '1px solid var(--border-subtle)',
                    borderRadius: '12px',
                    padding: '20px'
                  }}>
                    <div style={{ color: 'var(--primary-text)', fontWeight: 800, fontSize: '0.85rem', marginBottom: '6px' }}>
                      STEP 01
                    </div>
                    <div style={{ fontWeight: 600, fontSize: '0.92rem', marginBottom: '4px', color: 'var(--text-primary)' }}>
                      Pick Category & Mode
                    </div>
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', lineHeight: '1.4' }}>
                      Select from Java, Python, React, SQL, DSA, or Live Coding Studio.
                    </div>
                  </div>

                  <div style={{
                    backgroundColor: 'var(--bg-card-subtle)',
                    border: '1px solid var(--border-subtle)',
                    borderRadius: '12px',
                    padding: '20px'
                  }}>
                    <div style={{ color: 'var(--success-text, #10b981)', fontWeight: 800, fontSize: '0.85rem', marginBottom: '6px' }}>
                      STEP 02
                    </div>
                    <div style={{ fontWeight: 600, fontSize: '0.92rem', marginBottom: '4px', color: 'var(--text-primary)' }}>
                      Realistic AI Questions
                    </div>
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', lineHeight: '1.4' }}>
                      Experience adaptive follow-ups that challenge and probe your answers in depth.
                    </div>
                  </div>

                  <div style={{
                    backgroundColor: 'var(--bg-card-subtle)',
                    border: '1px solid var(--border-subtle)',
                    borderRadius: '12px',
                    padding: '20px'
                  }}>
                    <div style={{ color: '#a855f7', fontWeight: 800, fontSize: '0.85rem', marginBottom: '6px' }}>
                      STEP 03
                    </div>
                    <div style={{ fontWeight: 600, fontSize: '0.92rem', marginBottom: '4px', color: 'var(--text-primary)' }}>
                      Diagnostic Scorecard
                    </div>
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', lineHeight: '1.4' }}>
                      Unlock role readiness metrics, skill gap insights, and a daily revision roadmap.
                    </div>
                  </div>
                </div>

                <Button
                  variant="primary"
                  size="lg"
                  fullWidth={false}
                  onClick={() => navigate('/interview/setup')}
                >
                  <Play size={16} fill="currentColor" />
                  <span>Take Your First Interview</span>
                </Button>
              </section>
            ) : (
              /* User With Session History: Score Trend Chart & Recent Sessions Grid */
              <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))',
                gap: '24px',
                marginBottom: '28px'
              }}>
                {/* Score Trend Chart Section */}
                <section style={{
                  backgroundColor: 'var(--bg-surface, #111827)',
                  border: '1px solid var(--border-subtle, rgba(255, 255, 255, 0.08))',
                  borderRadius: '16px',
                  padding: '24px',
                  boxShadow: '0 4px 20px rgba(0, 0, 0, 0.25)',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between'
                }}>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <BarChart3 size={18} color="var(--primary, #3b82f6)" />
                        <h2 style={{ fontSize: '1.05rem', fontWeight: 700, margin: 0 }}>
                          Score Trend (Recent Sessions)
                        </h2>
                      </div>
                      <Link to="/skills" style={{ fontSize: '0.78rem', color: '#3b82f6', textDecoration: 'none', fontWeight: 600 }}>
                        Skill Diagnostics →
                      </Link>
                    </div>

                    {/* Trend Visualization */}
                    {trendHistory.length > 0 ? (
                      <div>
                        {/* SVG Visual Graph */}
                        <div style={{
                          height: '140px',
                          display: 'flex',
                          alignItems: 'flex-end',
                          gap: '10px',
                          padding: '16px 8px 8px 8px',
                          backgroundColor: 'var(--bg-card-subtle)',
                          borderRadius: '10px',
                          border: '1px solid var(--border-subtle)',
                          marginBottom: '16px',
                          overflowX: 'auto'
                        }}>
                          {trendHistory.slice(-8).map((session, idx) => {
                            const score = Math.max(session.score || 0, 5);
                            const heightPct = Math.min(Math.round((score / 100) * 100), 100);
                            const color = getScoreColor(score);
                            return (
                              <div
                                key={idx}
                                style={{
                                  flex: 1,
                                  minWidth: '38px',
                                  display: 'flex',
                                  flexDirection: 'column',
                                  alignItems: 'center',
                                  gap: '6px',
                                  height: '100%',
                                  justifyContent: 'flex-end'
                                }}
                              >
                                <span style={{ fontSize: '0.7rem', fontWeight: 700, color }}>
                                  {session.score}%
                                </span>
                                <div style={{
                                  width: '100%',
                                  maxWidth: '28px',
                                  height: `${heightPct}%`,
                                  backgroundColor: color,
                                  borderRadius: '4px 4px 0 0',
                                  transition: 'height 0.4s ease',
                                  opacity: 0.85
                                }} />
                                <span style={{
                                  fontSize: '0.66rem',
                                  color: 'var(--text-muted, #9ca3af)',
                                  whiteSpace: 'nowrap',
                                  overflow: 'hidden',
                                  textOverflow: 'ellipsis',
                                  maxWidth: '46px'
                                }}>
                                  #{idx + 1}
                                </span>
                              </div>
                            );
                          })}
                        </div>

                        <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary, #9ca3af)' }}>
                          Tracking score progression over your latest mock interview assessments.
                        </div>
                      </div>
                    ) : (
                      <div style={{
                        padding: '30px',
                        textAlign: 'center',
                        color: 'var(--text-muted, #9ca3af)',
                        fontSize: '0.85rem'
                      }}>
                        Complete multiple sessions to visualize score progression over time.
                      </div>
                    )}
                  </div>

                  <div style={{ borderTop: '1px solid var(--border-subtle, rgba(255, 255, 255, 0.06))', paddingTop: '14px', marginTop: '16px' }}>
                    <Link
                      to="/skills"
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        color: '#3b82f6',
                        textDecoration: 'none',
                        fontSize: '0.84rem',
                        fontWeight: 600
                      }}
                    >
                      <span>Analyze Skill Gaps & Weak Areas</span>
                      <ArrowRight size={14} />
                    </Link>
                  </div>
                </section>

                {/* Recent Sessions List (Last 5) */}
                <section style={{
                  backgroundColor: 'var(--bg-surface, #111827)',
                  border: '1px solid var(--border-subtle, rgba(255, 255, 255, 0.08))',
                  borderRadius: '16px',
                  padding: '24px',
                  boxShadow: '0 4px 20px rgba(0, 0, 0, 0.25)',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between'
                }}>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <Clock size={18} color="var(--primary, #3b82f6)" />
                        <h2 style={{ fontSize: '1.05rem', fontWeight: 700, margin: 0 }}>
                          Recent Mock Sessions
                        </h2>
                      </div>
                      <Link to="/history" style={{ fontSize: '0.78rem', color: '#3b82f6', textDecoration: 'none', fontWeight: 600 }}>
                        All History →
                      </Link>
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                      {(stats.recent || []).slice(0, 5).map((session, idx) => (
                        <Link
                          key={session._id || idx}
                          to={`/interview/${session._id}/results`}
                          className="dashboard-session-link"
                        >
                          <div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                              <span style={{ fontWeight: 600, fontSize: '0.88rem', color: 'var(--text-primary)' }}>
                                {session.category}
                              </span>
                              <span style={{
                                fontSize: '0.7rem',
                                padding: '1px 6px',
                                borderRadius: '4px',
                                backgroundColor: 'var(--bg-tag)',
                                color: 'var(--text-muted)'
                              }}>
                                {session.difficulty}
                              </span>
                            </div>
                            <div style={{ fontSize: '0.74rem', color: 'var(--text-muted, #9ca3af)', marginTop: '2px' }}>
                              {session.createdAt ? new Date(session.createdAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' }) : 'Recently completed'}
                            </div>
                          </div>

                          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                            <span style={{
                              fontSize: '0.85rem',
                              fontWeight: 700,
                              color: getScoreColor(session.finalScore),
                              backgroundColor: getScoreBadgeBg(session.finalScore),
                              padding: '2px 8px',
                              borderRadius: '6px'
                            }}>
                              {session.finalScore}%
                            </span>
                            <ChevronRight size={14} color="var(--text-muted, #9ca3af)" />
                          </div>
                        </Link>
                      ))}
                    </div>
                  </div>

                  <div style={{ borderTop: '1px solid var(--border-subtle, rgba(255, 255, 255, 0.06))', paddingTop: '14px', marginTop: '16px' }}>
                    <Link
                      to="/history"
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        color: '#3b82f6',
                        textDecoration: 'none',
                        fontSize: '0.84rem',
                        fontWeight: 600
                      }}
                    >
                      <span>Review All Past Feedback Reports</span>
                      <ArrowRight size={14} />
                    </Link>
                  </div>
                </section>
              </div>
            )}

            <section className="dashboard-discovery-grid" aria-label="Learning overview">
              <div className="dashboard-feature-card">
                <div className="dashboard-card-heading">
                  <div>
                    <p className="dashboard-card-eyebrow">Pick up a topic</p>
                    <h2>Popular DSA topics</h2>
                  </div>
                  <Link to="/interview/setup?category=DSA" aria-label="Browse DSA topics"><ArrowRight size={17} /></Link>
                </div>
                {dsaTopics.length ? (
                  <div className="dashboard-topic-grid">
                    {dsaTopics.slice(0, 4).map((topic) => (
                      <Link
                        key={topic}
                        to={`/interview/setup?category=DSA&topic=${encodeURIComponent(topic)}`}
                        className="dashboard-topic-link"
                      >
                        <span>{topic}</span><ArrowRight size={14} />
                      </Link>
                    ))}
                  </div>
                ) : (
                  <p className="dashboard-empty-inline">DSA topics are unavailable right now. Retry the dashboard to reload the question catalog.</p>
                )}
              </div>

              <div className="dashboard-feature-card">
                <div className="dashboard-card-heading">
                  <div>
                    <p className="dashboard-card-eyebrow">Today’s plan</p>
                    <h2>Daily learning goal</h2>
                  </div>
                  <Calendar size={18} color="var(--primary-text)" />
                </div>
                {currentPlan && todayPlanDay?.tasks?.length ? (
                  <>
                    <div className="dashboard-goal-summary">
                      <strong>{completedTodayTasks} of {todayPlanDay.tasks.length}</strong>
                      <span>tasks completed</span>
                    </div>
                    <div className="dashboard-goal-progress" role="progressbar" aria-label="Today’s task completion" aria-valuenow={dailyGoalProgress} aria-valuemin="0" aria-valuemax="100">
                      <span style={{ width: `${dailyGoalProgress}%` }} />
                    </div>
                    <Link className="dashboard-inline-link" to="/plan">Open study planner <ArrowRight size={14} /></Link>
                  </>
                ) : (
                  <>
                    <p className="dashboard-empty-inline">Create a study plan to set a daily learning goal.</p>
                    <Link className="dashboard-inline-link" to="/plan">Create a study plan <ArrowRight size={14} /></Link>
                  </>
                )}
              </div>
            </section>

            <section className="dashboard-discovery-grid" aria-label="Recommended practice">
              <div className="dashboard-feature-card dashboard-problem-card">
                <div className="dashboard-card-heading">
                  <div>
                    <p className="dashboard-card-eyebrow">From the question bank</p>
                    <h2>Problem of the Day</h2>
                  </div>
                  <span className="dashboard-difficulty">{problemOfTheDay?.difficulty || 'DSA'}</span>
                </div>
                {problemOfTheDay ? (
                  <>
                    <p className="dashboard-problem-title">{problemOfTheDay.questionText}</p>
                    <p className="dashboard-problem-meta">{problemOfTheDay.topic || 'Data Structures and Algorithms'}</p>
                    <Link
                      className="dashboard-inline-link"
                      to={`/interview/setup?category=DSA&topic=${encodeURIComponent(problemOfTheDay.topic || 'DSA')}`}
                    >
                      Practice this topic <ArrowRight size={14} />
                    </Link>
                  </>
                ) : (
                  <p className="dashboard-empty-inline">No DSA questions are available in the question bank yet.</p>
                )}
              </div>

              <div className="dashboard-feature-card">
                <div className="dashboard-card-heading">
                  <div>
                    <p className="dashboard-card-eyebrow">Based on the DSA question bank</p>
                    <h2>Recommended problems</h2>
                  </div>
                  <Code2 size={18} color="var(--primary-text)" />
                </div>
                {recommendedProblemList.length ? (
                  <div className="dashboard-recommendation-list">
                    {recommendedProblemList.map((problem) => (
                      <Link
                        key={problem._id}
                        to={`/interview/setup?category=DSA&topic=${encodeURIComponent(problem.topic || 'DSA')}`}
                      >
                        <span><strong>{problem.topic || 'DSA practice'}</strong><small>{problem.difficulty || 'Practice'} · Question bank</small></span>
                        <ChevronRight size={15} />
                      </Link>
                    ))}
                  </div>
                ) : (
                  <p className="dashboard-empty-inline">Recommended coding prompts will appear when the DSA bank has available questions.</p>
                )}
              </div>
            </section>

            <section className="dashboard-feature-card dashboard-achievements-card" aria-label="Achievements">
              <div className="dashboard-card-heading">
                <div>
                  <p className="dashboard-card-eyebrow">Earned from your activity</p>
                  <h2>Achievements</h2>
                </div>
                <Award size={19} color="var(--primary-text)" />
              </div>
              {earnedAchievements.length ? (
                <div className="dashboard-achievement-list">
                  {earnedAchievements.map((achievement) => (
                    <div key={achievement.title} className="dashboard-achievement-item">
                      <span><Award size={16} /></span>
                      <div><strong>{achievement.title}</strong><small>{achievement.detail}</small></div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="dashboard-empty-inline">Complete a mock interview, a study streak, or your current plan to earn your first achievement.</p>
              )}
            </section>

            {/* Quick Actions Footer Bar */}
            <section style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: '12px',
              backgroundColor: 'var(--bg-surface)',
              border: '1px solid var(--border-subtle)',
              borderRadius: '12px',
              padding: '16px 20px'
            }}>
              <span style={{ fontSize: '0.86rem', color: 'var(--text-muted)' }}>
                Target Role: <strong style={{ color: 'var(--text-primary)' }}>{user?.preferences?.targetRole || 'Software Engineer'}</strong> ({user?.preferences?.preferredDifficulty || 'Medium'})
              </span>

              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                <Button size="sm" variant="outline" fullWidth={false} onClick={() => navigate('/skills')}>
                  <Target size={14} /> View Skill Gaps
                </Button>
                <Button size="sm" variant="outline" fullWidth={false} onClick={() => navigate('/plan')}>
                  <Calendar size={14} /> View Prep Plan
                </Button>
                <Button size="sm" variant="outline" fullWidth={false} onClick={() => navigate('/interview/setup?mode=live_coding')}>
                  <Code2 size={14} /> Practice Coding
                </Button>
                <Button size="sm" variant="primary" fullWidth={false} onClick={() => navigate('/interview/setup')}>
                  <Play size={14} fill="currentColor" /> Start Interview
                </Button>
              </div>
            </section>
          </>
        )}

      </main>
      </div>
    </div>
  );
}
