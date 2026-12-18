import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { Link, useNavigate, useParams, useSearchParams, useLocation } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Box,
  CheckCircle2,
  CheckSquare,
  ChevronDown,
  ChevronRight,
  Clock,
  Code2,
  Cpu,
  Database,
  ExternalLink,
  GitBranch,
  Layers,
  Lightbulb,
  Menu,
  Moon,
  Network,
  Play,
  RotateCcw,
  Search,
  Sparkles,
  Square,
  Sun,
  Terminal,
  X
} from 'lucide-react';
import api from '../services/api';
import { useTheme } from '../context/ThemeContext';
import { useToast } from '../context/ToastContext';
import DashboardSidebar from '../components/DashboardSidebar';
import UserMenu from '../components/UserMenu';
import Button from '../components/ui/Button';
import { DASHBOARD_NAV_ITEMS } from '../utils/dashboardNavigation';
import '../styles/prepHub.css';

const CATEGORY_ICONS = {
  Code2,
  Cpu,
  Layers,
  Database,
  Terminal,
  Network,
  Box,
  GitBranch
};

const PATH_FILTERS = ['All', 'Beginner', 'Intermediate', 'Advanced'];
const STATUS_FILTERS = ['All', 'Pending', 'Completed'];

const formatDuration = (minutes) => {
  if (!minutes || minutes <= 0) return '0 min';
  if (minutes < 60) return `${minutes} min`;
  const hrs = Math.floor(minutes / 60);
  const mins = minutes % 60;
  return mins ? `${hrs}h ${mins}m` : `${hrs}h`;
};

const getDifficultyBadgeClass = (level) => {
  if (level === 'Beginner') return 'prephub-badge prephub-badge-beginner';
  if (level === 'Intermediate') return 'prephub-badge prephub-badge-intermediate';
  return 'prephub-badge prephub-badge-advanced';
};

export default function PrepHub() {
  const { categoryId } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { resolvedTheme, setTheme } = useTheme();
  const { showToast } = useToast();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [globalSearch, setGlobalSearch] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const searchContainerRef = useRef(null);

  // Overview state
  const [overview, setOverview] = useState(null);
  const [overviewLoading, setOverviewLoading] = useState(true);
  const [overviewError, setOverviewError] = useState('');
  const [overviewSearch, setOverviewSearch] = useState('');
  const [overviewPathFilter, setOverviewPathFilter] = useState('All');

  // Category detail state
  const [categoryData, setCategoryData] = useState(null);
  const [categoryLoading, setCategoryLoading] = useState(false);
  const [categoryError, setCategoryError] = useState('');
  const [pathFilter, setPathFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [topicSearch, setTopicSearch] = useState('');
  const [expandedModules, setExpandedModules] = useState({});
  const [selectedTopicId, setSelectedTopicId] = useState('');
  const [togglingTopicId, setTogglingTopicId] = useState('');

  useEffect(() => {
    const handleOutsideClick = (e) => {
      if (searchContainerRef.current && !searchContainerRef.current.contains(e.target)) {
        setSearchFocused(false);
      }
    };
    const handleEscape = (e) => {
      if (e.key === 'Escape') {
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

  const fetchOverview = useCallback(async () => {
    setOverviewLoading(true);
    setOverviewError('');
    try {
      const res = await api.get('/prep-hub/overview');
      if (res.data?.status === 'success') {
        setOverview(res.data.data);
      }
    } catch (err) {
      setOverviewError(err.response?.data?.message || 'Failed to load Prep Hub roadmaps.');
    } finally {
      setOverviewLoading(false);
    }
  }, []);

  const fetchCategoryRoadmap = useCallback(async (targetId) => {
    if (!targetId) return;
    setCategoryLoading(true);
    setCategoryError('');
    try {
      const res = await api.get(`/prep-hub/categories/${targetId}`);
      if (res.data?.status === 'success') {
        const data = res.data.data;
        setCategoryData(data);

        // Expand all modules by default
        const expanded = {};
        (data.modules || []).forEach((m) => {
          expanded[m.id] = true;
        });
        setExpandedModules(expanded);

        // Determine selected topic from query param, lastVisited, or first topic
        const queryTopic = searchParams.get('topic');
        const allTopics = (data.modules || []).flatMap((m) => m.topics || []);
        const validQuery = queryTopic && allTopics.some((t) => t.id === queryTopic);
        const initialTopicId = validQuery
          ? queryTopic
          : data.lastVisitedTopicId || allTopics[0]?.id || '';
        setSelectedTopicId(initialTopicId);
      }
    } catch (err) {
      setCategoryError(err.response?.data?.message || 'Failed to load roadmap details.');
      setCategoryData(null);
    } finally {
      setCategoryLoading(false);
    }
  }, [searchParams]);

  useEffect(() => {
    if (!categoryId) {
      fetchOverview();
    } else {
      fetchCategoryRoadmap(categoryId);
    }
  }, [categoryId, fetchOverview, fetchCategoryRoadmap]);

  const handleSelectTopic = async (topicId) => {
    setSelectedTopicId(topicId);
    setSearchParams({ topic: topicId }, { replace: true });
    try {
      await api.post(`/prep-hub/topics/${topicId}/visit`);
    } catch {
      // Non-blocking continue-learning tracking
    }
  };

  const handleToggleTopic = async (topicId, currentCompleted) => {
    setTogglingTopicId(topicId);
    try {
      const res = await api.put(`/prep-hub/topics/${topicId}/toggle`, {
        completed: !currentCompleted
      });
      if (res.data?.status === 'success') {
        const { isCompleted, categorySummary } = res.data.data;
        setCategoryData((prev) => {
          if (!prev) return prev;
          const updatedModules = prev.modules.map((mod) => {
            const updatedTopics = mod.topics.map((t) =>
              t.id === topicId ? { ...t, isCompleted } : t
            );
            return {
              ...mod,
              completedCount: updatedTopics.filter((t) => t.isCompleted).length,
              topics: updatedTopics
            };
          });
          return {
            ...prev,
            summary: categorySummary,
            modules: updatedModules
          };
        });
        showToast(
          isCompleted ? 'Topic marked as completed!' : 'Topic moved back to pending.',
          isCompleted ? 'success' : 'info'
        );
      }
    } catch (err) {
      showToast(err.response?.data?.message || 'Could not update topic progress.', 'error');
    } finally {
      setTogglingTopicId('');
    }
  };

  const searchMatches = globalSearch.trim()
    ? DASHBOARD_NAV_ITEMS.filter((item) =>
        item.label.toLowerCase().includes(globalSearch.trim().toLowerCase())
      ).slice(0, 6)
    : [];

  // Overview filtered categories
  const filteredCategories = useMemo(() => {
    if (!overview?.categories) return [];
    const q = overviewSearch.trim().toLowerCase();
    return overview.categories.filter((cat) => {
      const matchesPath =
        overviewPathFilter === 'All' || (cat.pathBreakdown?.[overviewPathFilter]?.total || 0) > 0;
      const matchesQuery =
        !q ||
        cat.title.toLowerCase().includes(q) ||
        cat.description.toLowerCase().includes(q);
      return matchesPath && matchesQuery;
    });
  }, [overview, overviewSearch, overviewPathFilter]);

  // Detail filtered modules & all flat topics
  const filteredModules = useMemo(() => {
    if (!categoryData?.modules) return [];
    const q = topicSearch.trim().toLowerCase();
    return categoryData.modules
      .filter((mod) => pathFilter === 'All' || mod.path === pathFilter)
      .map((mod) => {
        const topics = mod.topics.filter((t) => {
          const matchesStatus =
            statusFilter === 'All' ||
            (statusFilter === 'Completed' && t.isCompleted) ||
            (statusFilter === 'Pending' && !t.isCompleted);
          const matchesQuery =
            !q ||
            t.title.toLowerCase().includes(q) ||
            t.summary.toLowerCase().includes(q) ||
            t.subtopics.some((s) => s.toLowerCase().includes(q));
          return matchesStatus && matchesQuery;
        });
        return { ...mod, filteredTopics: topics };
      })
      .filter((mod) => mod.filteredTopics.length > 0);
  }, [categoryData, pathFilter, statusFilter, topicSearch]);

  const allCategoryTopics = useMemo(
    () => (categoryData?.modules || []).flatMap((m) => m.topics || []),
    [categoryData]
  );

  const selectedTopic = useMemo(
    () => allCategoryTopics.find((t) => t.id === selectedTopicId) || allCategoryTopics[0] || null,
    [allCategoryTopics, selectedTopicId]
  );

  const nextPendingTopic = useMemo(() => {
    if (!allCategoryTopics.length) return null;
    return allCategoryTopics.find((t) => !t.isCompleted && t.id !== selectedTopic?.id) || null;
  }, [allCategoryTopics, selectedTopic]);

  return (
    <div style={{ minHeight: '100vh', backgroundColor: 'var(--bg-page)', color: 'var(--text-primary)' }}>
      {/* Shared Top Navigation Header */}
      <header
        className="dashboard-header"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderBottom: '1px solid var(--border-subtle)',
          padding: '0 24px',
          height: '64px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          position: 'sticky',
          top: 0,
          zIndex: 100
        }}
      >
        <div className="dashboard-header-brand" style={{ display: 'flex', alignItems: 'center', gap: '32px' }}>
          <Link
            to="/dashboard"
            className="dashboard-brand-link"
            style={{ display: 'flex', alignItems: 'center', gap: '10px', textDecoration: 'none' }}
          >
            <div
              style={{
                width: '32px',
                height: '32px',
                borderRadius: '8px',
                backgroundColor: 'var(--primary)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#ffffff'
              }}
            >
              <Sparkles size={17} />
            </div>
            <span
              className="dashboard-brand-label"
              style={{ fontSize: '1.15rem', fontWeight: 700, color: 'var(--text-primary)' }}
            >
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
              setSearchFocused(true);
              document.getElementById('prephub-nav-search')?.focus();
            }}
          >
            <Search size={17} aria-hidden="true" />
          </button>
          <input
            id="prephub-nav-search"
            name="prephubNavSearch"
            value={globalSearch}
            onFocus={() => setSearchFocused(true)}
            onChange={(e) => {
              setGlobalSearch(e.target.value);
              setSearchFocused(true);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && searchMatches[0]) {
                navigate(searchMatches[0].to);
                setGlobalSearch('');
                setSearchFocused(false);
              }
              if (e.key === 'Escape') {
                setGlobalSearch('');
                setSearchFocused(false);
              }
            }}
            placeholder="Search sections"
            aria-label="Search InterviewAce sections"
          />
          {globalSearch && searchFocused && (
            <div className="dashboard-search-results" role="listbox" aria-label="Matching sections">
              {searchMatches.length ? (
                searchMatches.map((item) => (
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
                    <span>{item.label}</span>
                    <ArrowRight size={14} />
                  </button>
                ))
              ) : (
                <p>No matching sections.</p>
              )}
            </div>
          )}
        </div>

        <div className="dashboard-header-actions" style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <button
            type="button"
            className="dashboard-header-icon-button"
            aria-label={resolvedTheme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            onClick={() => setTheme(resolvedTheme === 'dark' ? 'light' : 'dark')}
          >
            {resolvedTheme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
          </button>
          <UserMenu />
          <button
            type="button"
            onClick={() => setMobileMenuOpen((open) => !open)}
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

      {mobileMenuOpen && (
        <nav
          aria-label="Mobile navigation"
          className="dashboard-mobile-nav"
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderBottom: '1px solid var(--border-subtle)',
            padding: '12px 20px',
            display: 'flex',
            flexDirection: 'column',
            gap: '4px'
          }}
        >
          {DASHBOARD_NAV_ITEMS.map((item) => {
            const isActive =
              item.to === '/prep-hub'
                ? location.pathname.startsWith('/prep-hub')
                : location.pathname === item.to;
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

        <main className="prephub-main">
          {!categoryId ? (
            /* ======================== PREP HUB OVERVIEW ======================== */
            <>
              {overviewError && (
                <div className="auth-alert-error" role="alert">
                  <span>{overviewError}</span>
                  <Button size="sm" variant="outline" fullWidth={false} onClick={fetchOverview}>
                    <RotateCcw size={14} /> Retry
                  </Button>
                </div>
              )}

              {overviewLoading ? (
                <div style={{ display: 'grid', gap: '18px' }}>
                  <div
                    style={{
                      height: '150px',
                      borderRadius: '16px',
                      backgroundColor: 'var(--bg-surface)',
                      border: '1px solid var(--border-subtle)',
                      animation: 'pulse 1.5s infinite ease-in-out'
                    }}
                  />
                  <div className="prephub-category-grid">
                    {[1, 2, 3, 4].map((n) => (
                      <div
                        key={n}
                        style={{
                          height: '220px',
                          borderRadius: '14px',
                          backgroundColor: 'var(--bg-surface)',
                          border: '1px solid var(--border-subtle)',
                          animation: 'pulse 1.5s infinite ease-in-out'
                        }}
                      />
                    ))}
                  </div>
                </div>
              ) : (
                overview && (
                  <>
                    <section className="prephub-hero">
                      <div className="prephub-hero-copy">
                        <span className="prephub-eyebrow">
                          <BookOpen size={13} /> Structured Roadmaps
                        </span>
                        <h1>InterviewAce Prep Hub</h1>
                        <p>
                          Follow structured Beginner, Intermediate, and Advanced paths across 8 core CS &amp; engineering disciplines. Study original concepts, track completed topics, and launch mock interviews directly from any module.
                        </p>
                      </div>

                      <div className="prephub-progress-summary">
                        <div className="prephub-progress-top">
                          <strong>{overview.overall.progressPercentage}% Complete</strong>
                          <span>
                            {overview.overall.completedTopics} / {overview.overall.totalTopics} topics
                          </span>
                        </div>
                        <div
                          className="prephub-progress-track"
                          role="progressbar"
                          aria-label="Overall Prep Hub progress"
                          aria-valuenow={overview.overall.progressPercentage}
                          aria-valuemin="0"
                          aria-valuemax="100"
                        >
                          <div
                            className="prephub-progress-fill"
                            style={{ width: `${overview.overall.progressPercentage}%` }}
                          />
                        </div>
                        <div className="prephub-progress-meta">
                          <span>{overview.overall.completedTopics} Completed</span>
                          <span>{overview.overall.pendingTopics} Pending</span>
                        </div>
                      </div>
                    </section>

                    {overview.continueLearning && (
                      <section className="prephub-continue-banner" aria-label="Continue learning">
                        <div className="prephub-continue-info">
                          <span className="prephub-continue-label">Continue Learning</span>
                          <h2 className="prephub-continue-title">{overview.continueLearning.topicTitle}</h2>
                          <div className="prephub-continue-meta">
                            <span>{overview.continueLearning.categoryTitle}</span>
                            <span>•</span>
                            <span>{overview.continueLearning.moduleTitle}</span>
                            <span>•</span>
                            <span className={getDifficultyBadgeClass(overview.continueLearning.difficulty)}>
                              {overview.continueLearning.difficulty}
                            </span>
                            <span>• {overview.continueLearning.estimatedMinutes} min</span>
                          </div>
                        </div>
                        <Button
                          variant="primary"
                          size="sm"
                          fullWidth={false}
                          onClick={() =>
                            navigate(
                              `/prep-hub/${overview.continueLearning.categoryId}?topic=${overview.continueLearning.topicId}`
                            )
                          }
                        >
                          <span>Resume Topic</span>
                          <ArrowRight size={15} />
                        </Button>
                      </section>
                    )}

                    <div className="prephub-toolbar">
                      <div className="prephub-filter-pills" role="group" aria-label="Filter roadmaps by path">
                        {PATH_FILTERS.map((path) => (
                          <button
                            key={path}
                            type="button"
                            className={`prephub-pill${overviewPathFilter === path ? ' is-active' : ''}`}
                            onClick={() => setOverviewPathFilter(path)}
                          >
                            {path === 'All' ? 'All Paths' : path}
                          </button>
                        ))}
                      </div>

                      <div className="prephub-search-box">
                        <Search size={16} aria-hidden="true" />
                        <input
                          type="search"
                          name="prepHubSearch"
                          value={overviewSearch}
                          onChange={(e) => setOverviewSearch(e.target.value)}
                          placeholder="Filter roadmaps (e.g., System Design, DBMS)..."
                          aria-label="Filter Prep Hub categories"
                        />
                      </div>
                    </div>

                    {filteredCategories.length ? (
                      <section className="prephub-category-grid" aria-label="Prep Hub Categories">
                        {filteredCategories.map((cat) => {
                          const Icon = CATEGORY_ICONS[cat.iconName] || BookOpen;
                          return (
                            <article key={cat.id} className="prephub-category-card">
                              <div>
                                <div className="prephub-card-top">
                                  <div
                                    className="prephub-card-icon"
                                    style={{
                                      backgroundColor: `${cat.accent}1f`,
                                      color: cat.accent
                                    }}
                                  >
                                    <Icon size={22} />
                                  </div>
                                  <span
                                    style={{
                                      fontSize: '0.75rem',
                                      fontWeight: 700,
                                      color: 'var(--text-muted)',
                                      display: 'inline-flex',
                                      alignItems: 'center',
                                      gap: '4px'
                                    }}
                                  >
                                    <Clock size={13} /> {formatDuration(cat.totalMinutes)}
                                  </span>
                                </div>

                                <h2 className="prephub-card-title" style={{ marginTop: '14px' }}>
                                  {cat.title}
                                </h2>
                                <p className="prephub-card-desc">{cat.description}</p>
                              </div>

                              <div>
                                <div className="prephub-path-chips" style={{ marginBottom: '14px' }}>
                                  {['Beginner', 'Intermediate', 'Advanced'].map((lvl) => {
                                    const info = cat.pathBreakdown?.[lvl] || { total: 0, completed: 0 };
                                    if (!info.total) return null;
                                    return (
                                      <span key={lvl} className="prephub-path-chip">
                                        {lvl}: {info.completed}/{info.total}
                                      </span>
                                    );
                                  })}
                                </div>

                                <div className="prephub-card-stats">
                                  <span>
                                    {cat.completedTopics} completed • {cat.pendingTopics} pending
                                  </span>
                                  <strong>{cat.progressPercentage}%</strong>
                                </div>
                                <div className="prephub-progress-track">
                                  <div
                                    className="prephub-progress-fill"
                                    style={{
                                      width: `${cat.progressPercentage}%`,
                                      backgroundColor: cat.accent
                                    }}
                                  />
                                </div>

                                <div className="prephub-card-footer">
                                  <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                                    {cat.moduleCount} modules • {formatDuration(cat.remainingMinutes)} left
                                  </span>
                                  <Button
                                    size="sm"
                                    variant={cat.completedTopics > 0 ? 'primary' : 'outline'}
                                    fullWidth={false}
                                    onClick={() => navigate(`/prep-hub/${cat.id}`)}
                                  >
                                    <span>{cat.completedTopics > 0 ? 'Continue' : 'Start Roadmap'}</span>
                                    <ArrowRight size={14} />
                                  </Button>
                                </div>
                              </div>
                            </article>
                          );
                        })}
                      </section>
                    ) : (
                      <div className="prephub-empty-box">
                        No roadmaps match “{overviewSearch}”. Try clearing the search filter.
                      </div>
                    )}
                  </>
                )
              )}
            </>
          ) : (
            /* ======================== CATEGORY ROADMAP DETAIL ======================== */
            <>
              <Link to="/prep-hub" className="prephub-breadcrumb">
                <ArrowLeft size={16} /> Back to Prep Hub
              </Link>

              {categoryError && (
                <div className="auth-alert-error" role="alert">
                  <span>{categoryError}</span>
                  <Button
                    size="sm"
                    variant="outline"
                    fullWidth={false}
                    onClick={() => fetchCategoryRoadmap(categoryId)}
                  >
                    <RotateCcw size={14} /> Retry
                  </Button>
                </div>
              )}

              {categoryLoading ? (
                <div style={{ display: 'grid', gap: '18px' }}>
                  <div
                    style={{
                      height: '140px',
                      borderRadius: '16px',
                      backgroundColor: 'var(--bg-surface)',
                      border: '1px solid var(--border-subtle)',
                      animation: 'pulse 1.5s infinite ease-in-out'
                    }}
                  />
                </div>
              ) : (
                categoryData && (
                  <>
                    <section className="prephub-hero">
                      <div className="prephub-hero-copy">
                        <span className="prephub-eyebrow">
                          <Layers size={13} /> {categoryData.summary.moduleCount} Learning Modules
                        </span>
                        <h1>{categoryData.summary.title}</h1>
                        <p>{categoryData.summary.description}</p>
                      </div>

                      <div className="prephub-progress-summary">
                        <div className="prephub-progress-top">
                          <strong>{categoryData.summary.progressPercentage}% Complete</strong>
                          <span>
                            {categoryData.summary.completedTopics} / {categoryData.summary.totalTopics} topics
                          </span>
                        </div>
                        <div
                          className="prephub-progress-track"
                          role="progressbar"
                          aria-label={`${categoryData.summary.title} progress`}
                          aria-valuenow={categoryData.summary.progressPercentage}
                          aria-valuemin="0"
                          aria-valuemax="100"
                        >
                          <div
                            className="prephub-progress-fill"
                            style={{ width: `${categoryData.summary.progressPercentage}%` }}
                          />
                        </div>
                        <div className="prephub-progress-meta">
                          <span>{categoryData.summary.pendingTopics} pending</span>
                          <span>{formatDuration(categoryData.summary.remainingMinutes)} left</span>
                        </div>
                      </div>
                    </section>

                    <div className="prephub-toolbar">
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', alignItems: 'center' }}>
                        <div className="prephub-filter-pills" role="group" aria-label="Learning path filter">
                          {PATH_FILTERS.map((path) => (
                            <button
                              key={path}
                              type="button"
                              className={`prephub-pill${pathFilter === path ? ' is-active' : ''}`}
                              onClick={() => setPathFilter(path)}
                            >
                              {path}
                            </button>
                          ))}
                        </div>

                        <div className="prephub-filter-pills" role="group" aria-label="Completion status filter">
                          {STATUS_FILTERS.map((st) => (
                            <button
                              key={st}
                              type="button"
                              className={`prephub-pill${statusFilter === st ? ' is-active' : ''}`}
                              onClick={() => setStatusFilter(st)}
                            >
                              {st}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="prephub-search-box">
                        <Search size={16} aria-hidden="true" />
                        <input
                          type="search"
                          name="topicSearch"
                          value={topicSearch}
                          onChange={(e) => setTopicSearch(e.target.value)}
                          placeholder="Search topics or subtopics..."
                          aria-label="Search topics in this roadmap"
                        />
                      </div>
                    </div>

                    <div className="prephub-detail-layout">
                      {/* Left Column: Modules & Topics */}
                      <div className="prephub-modules-stack">
                        {filteredModules.length ? (
                          filteredModules.map((mod) => {
                            const isOpen = expandedModules[mod.id] !== false;
                            return (
                              <section key={mod.id} className="prephub-module-card">
                                <button
                                  type="button"
                                  className="prephub-module-header"
                                  aria-expanded={isOpen}
                                  onClick={() =>
                                    setExpandedModules((prev) => ({
                                      ...prev,
                                      [mod.id]: !isOpen
                                    }))
                                  }
                                >
                                  <div>
                                    <div className="prephub-module-title-row">
                                      <h2>{mod.title}</h2>
                                      <span className={getDifficultyBadgeClass(mod.path)}>{mod.path}</span>
                                    </div>
                                    <p className="prephub-module-sub">{mod.description}</p>
                                  </div>

                                  <div className="prephub-module-meta">
                                    <span>
                                      {mod.completedCount}/{mod.totalCount} done
                                    </span>
                                    {isOpen ? <ChevronDown size={18} /> : <ChevronRight size={18} />}
                                  </div>
                                </button>

                                {isOpen && (
                                  <div className="prephub-topics-list">
                                    {mod.filteredTopics.map((topic) => {
                                      const isSelected = selectedTopic?.id === topic.id;
                                      const isBusy = togglingTopicId === topic.id;
                                      return (
                                        <div
                                          key={topic.id}
                                          className={`prephub-topic-row${isSelected ? ' is-selected' : ''}`}
                                        >
                                          <button
                                            type="button"
                                            disabled={isBusy}
                                            className={`prephub-topic-check${topic.isCompleted ? ' is-done' : ''}`}
                                            aria-label={`${topic.isCompleted ? 'Mark incomplete' : 'Mark complete'}: ${topic.title}`}
                                            onClick={() => handleToggleTopic(topic.id, topic.isCompleted)}
                                          >
                                            {topic.isCompleted ? <CheckSquare size={18} /> : <Square size={18} />}
                                          </button>

                                          <button
                                            type="button"
                                            className="prephub-topic-select-btn"
                                            onClick={() => handleSelectTopic(topic.id)}
                                          >
                                            <span className={`prephub-topic-name${topic.isCompleted ? ' is-done' : ''}`}>
                                              {topic.title}
                                            </span>
                                            <span className="prephub-topic-submeta">
                                              <span className={getDifficultyBadgeClass(topic.difficulty)}>
                                                {topic.difficulty}
                                              </span>
                                              <span>
                                                <Clock size={12} style={{ verticalAlign: 'middle' }} />{' '}
                                                {topic.estimatedMinutes} min
                                              </span>
                                              <span>• {topic.subtopics.length} subtopics</span>
                                            </span>
                                          </button>
                                        </div>
                                      );
                                    })}
                                  </div>
                                )}
                              </section>
                            );
                          })
                        ) : (
                          <div className="prephub-empty-box">
                            No topics match the current path, status, or search filter.
                          </div>
                        )}
                      </div>

                      {/* Right Column: Selected Topic Study Panel */}
                      <aside className="prephub-lesson-panel" aria-label="Topic study details">
                        {selectedTopic ? (
                          <>
                            <div className="prephub-lesson-header">
                              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                                <span className={getDifficultyBadgeClass(selectedTopic.difficulty)}>
                                  {selectedTopic.difficulty}
                                </span>
                                <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                                  Est. {selectedTopic.estimatedMinutes} min
                                </span>
                                {selectedTopic.isCompleted && (
                                  <span className="prephub-badge prephub-badge-beginner">Completed</span>
                                )}
                              </div>
                              <h2>{selectedTopic.title}</h2>
                              <p className="prephub-lesson-summary">{selectedTopic.summary}</p>
                            </div>

                            <div className="prephub-lesson-section">
                              <h3>Subtopics Covered</h3>
                              <ul className="prephub-subtopics-list">
                                {selectedTopic.subtopics.map((sub) => (
                                  <li key={sub}>
                                    <CheckCircle2
                                      size={15}
                                      style={{ color: 'var(--primary-text)', flexShrink: 0, marginTop: '2px' }}
                                    />
                                    <span>{sub}</span>
                                  </li>
                                ))}
                              </ul>
                            </div>

                            <div className="prephub-lesson-section">
                              <h3>Key Interview Takeaways</h3>
                              <ul className="prephub-takeaways-list">
                                {selectedTopic.keyTakeaways.map((tip) => (
                                  <li key={tip}>
                                    <Lightbulb
                                      size={15}
                                      style={{ color: 'var(--warning-text)', flexShrink: 0, marginTop: '2px' }}
                                    />
                                    <span>{tip}</span>
                                  </li>
                                ))}
                              </ul>
                            </div>

                            <div className="prephub-lesson-section">
                              <h3>Learning Resources</h3>
                              <div className="prephub-resources-list">
                                {selectedTopic.resources.map((res) => (
                                  <a
                                    key={res.url}
                                    href={res.url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="prephub-resource-link"
                                  >
                                    <span>
                                      {res.title}{' '}
                                      <small style={{ color: 'var(--text-muted)', fontWeight: 500 }}>
                                        ({res.type})
                                      </small>
                                    </span>
                                    <ExternalLink size={14} />
                                  </a>
                                ))}
                              </div>
                            </div>

                            <div className="prephub-lesson-actions">
                              <div className="prephub-lesson-btn-row">
                                <Button
                                  size="sm"
                                  variant={selectedTopic.isCompleted ? 'secondary' : 'primary'}
                                  fullWidth={false}
                                  disabled={togglingTopicId === selectedTopic.id}
                                  onClick={() =>
                                    handleToggleTopic(selectedTopic.id, selectedTopic.isCompleted)
                                  }
                                >
                                  <CheckCircle2 size={15} />
                                  <span>
                                    {selectedTopic.isCompleted ? 'Completed (Undo)' : 'Mark as Complete'}
                                  </span>
                                </Button>

                                {nextPendingTopic && (
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    fullWidth={false}
                                    onClick={() => handleSelectTopic(nextPendingTopic.id)}
                                  >
                                    <span>Next Pending</span>
                                    <ArrowRight size={14} />
                                  </Button>
                                )}
                              </div>

                              <Button
                                size="sm"
                                variant="outline"
                                fullWidth={true}
                                onClick={() =>
                                  navigate(
                                    `/interview/setup?category=${encodeURIComponent(
                                      selectedTopic.practiceCategory || categoryData.summary.catalogCategory
                                    )}&topic=${encodeURIComponent(
                                      selectedTopic.practiceTopic || selectedTopic.title
                                    )}`
                                  )
                                }
                              >
                                <Play size={14} fill="currentColor" />
                                <span>Practice AI Mock on This Topic</span>
                              </Button>
                            </div>
                          </>
                        ) : (
                          <div className="prephub-empty-box">
                            Select a topic from the roadmap modules to view study materials and takeaways.
                          </div>
                        )}
                      </aside>
                    </div>
                  </>
                )
              )}
            </>
          )}
        </main>
      </div>
    </div>
  );
}
