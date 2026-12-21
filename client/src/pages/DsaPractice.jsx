import React, { useState, useEffect, useCallback } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  ArrowRight,
  Bookmark,
  Building2,
  CheckCircle2,
  Circle,
  Code2,
  FileText,
  Filter,
  Loader2,
  RotateCcw,
  Search,
  ServerCrash,
  ShieldCheck
} from 'lucide-react';
import api from '../services/api';
import { useToast } from '../context/ToastContext';
import WorkspaceShell from '../components/WorkspaceShell';
import Button from '../components/ui/Button';
import '../styles/dsa.css';

const DIFFICULTY_OPTIONS = ['All', 'Easy', 'Medium', 'Hard'];
const STATUS_OPTIONS = [
  { value: 'All', label: 'All Statuses' },
  { value: 'solved', label: 'Solved' },
  { value: 'attempted', label: 'Attempted' },
  { value: 'unsolved', label: 'Unsolved' },
  { value: 'bookmarked', label: 'Bookmarked' }
];

export default function DsaPractice() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { showToast } = useToast();

  const [meta, setMeta] = useState(null);
  const [metaLoading, setMetaLoading] = useState(true);
  const [problems, setProblems] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 15, total: 0, totalPages: 1 });
  const [listLoading, setListLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [togglingSlug, setTogglingSlug] = useState('');

  // Controlled filters synced with URL params
  const [searchInput, setSearchInput] = useState(searchParams.get('search') || '');
  const [debouncedSearch, setDebouncedSearch] = useState(searchParams.get('search') || '');
  const [selectedTopic, setSelectedTopic] = useState(searchParams.get('topic') || 'All');
  const [selectedCompany, setSelectedCompany] = useState(searchParams.get('company') || 'All');
  const [selectedDifficulty, setSelectedDifficulty] = useState(searchParams.get('difficulty') || 'All');
  const [selectedPattern, setSelectedPattern] = useState(searchParams.get('pattern') || 'All');
  const [selectedStatus, setSelectedStatus] = useState(searchParams.get('status') || 'All');
  const [page, setPage] = useState(Math.max(1, parseInt(searchParams.get('page') || '1', 10) || 1));

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput);
    }, 220);
    return () => clearTimeout(timer);
  }, [searchInput]);

  // Keep URL query params aligned
  useEffect(() => {
    const next = new URLSearchParams();
    if (debouncedSearch.trim()) next.set('search', debouncedSearch.trim());
    if (selectedTopic !== 'All') next.set('topic', selectedTopic);
    if (selectedCompany !== 'All') next.set('company', selectedCompany);
    if (selectedDifficulty !== 'All') next.set('difficulty', selectedDifficulty);
    if (selectedPattern !== 'All') next.set('pattern', selectedPattern);
    if (selectedStatus !== 'All') next.set('status', selectedStatus);
    if (page > 1) next.set('page', String(page));
    setSearchParams(next, { replace: true });
  }, [
    debouncedSearch,
    selectedTopic,
    selectedCompany,
    selectedDifficulty,
    selectedPattern,
    selectedStatus,
    page,
    setSearchParams
  ]);

  const fetchMeta = useCallback(async () => {
    setMetaLoading(true);
    try {
      const res = await api.get('/dsa/meta');
      if (res.data?.status === 'success') {
        setMeta(res.data.data);
      }
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Unable to load DSA categories and progress.');
    } finally {
      setMetaLoading(false);
    }
  }, []);

  const fetchProblems = useCallback(async () => {
    setListLoading(true);
    setErrorMsg('');
    try {
      const params = {
        page,
        limit: 15
      };
      if (debouncedSearch.trim()) params.search = debouncedSearch.trim();
      if (selectedTopic !== 'All') params.topic = selectedTopic;
      if (selectedCompany !== 'All') params.company = selectedCompany;
      if (selectedDifficulty !== 'All') params.difficulty = selectedDifficulty;
      if (selectedPattern !== 'All') params.pattern = selectedPattern;
      if (selectedStatus !== 'All') params.status = selectedStatus;

      const res = await api.get('/dsa/problems', { params });
      if (res.data?.status === 'success') {
        setProblems(res.data.data.problems || []);
        setPagination(res.data.data.pagination || { page: 1, limit: 15, total: 0, totalPages: 1 });
      }
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Unable to load DSA problems.');
    } finally {
      setListLoading(false);
    }
  }, [
    page,
    debouncedSearch,
    selectedTopic,
    selectedCompany,
    selectedDifficulty,
    selectedPattern,
    selectedStatus
  ]);

  useEffect(() => {
    fetchMeta();
  }, [fetchMeta]);

  useEffect(() => {
    fetchProblems();
  }, [fetchProblems]);

  const resetFilters = () => {
    setSearchInput('');
    setDebouncedSearch('');
    setSelectedTopic('All');
    setSelectedCompany('All');
    setSelectedDifficulty('All');
    setSelectedPattern('All');
    setSelectedStatus('All');
    setPage(1);
  };

  const handleToggleSolved = async (problem) => {
    if (togglingSlug) return;
    setTogglingSlug(problem.slug);
    try {
      const res = await api.patch(`/dsa/problems/${problem.slug}/progress`, { toggleSolved: true });
      if (res.data?.status === 'success') {
        const updatedProgress = res.data.data.progress;
        const updatedSummary = res.data.data.summary;
        setProblems((prev) =>
          prev.map((item) =>
            item.slug === problem.slug ? { ...item, status: updatedProgress.status } : item
          )
        );
        setMeta((prev) => (prev ? { ...prev, summary: updatedSummary } : prev));
        fetchMeta();
        showToast(
          updatedProgress.status === 'solved'
            ? `"${problem.title}" marked as solved.`
            : `"${problem.title}" marked as unsolved.`,
          'success'
        );
      }
    } catch (err) {
      showToast(err.response?.data?.message || 'Could not update problem status.', 'error');
    } finally {
      setTogglingSlug('');
    }
  };

  const handleToggleBookmark = async (problem) => {
    if (togglingSlug) return;
    setTogglingSlug(problem.slug);
    try {
      const res = await api.patch(`/dsa/problems/${problem.slug}/progress`, { toggleBookmark: true });
      if (res.data?.status === 'success') {
        const updatedProgress = res.data.data.progress;
        const updatedSummary = res.data.data.summary;
        setProblems((prev) =>
          prev.map((item) =>
            item.slug === problem.slug ? { ...item, bookmarked: updatedProgress.bookmarked } : item
          )
        );
        setMeta((prev) => (prev ? { ...prev, summary: updatedSummary } : prev));
        showToast(
          updatedProgress.bookmarked ? 'Added to bookmarks.' : 'Removed from bookmarks.',
          'success'
        );
      }
    } catch (err) {
      showToast(err.response?.data?.message || 'Could not update bookmark.', 'error');
    } finally {
      setTogglingSlug('');
    }
  };

  const summary = meta?.summary;
  const hasActiveFilters =
    debouncedSearch.trim() !== '' ||
    selectedTopic !== 'All' ||
    selectedCompany !== 'All' ||
    selectedDifficulty !== 'All' ||
    selectedPattern !== 'All' ||
    selectedStatus !== 'All';

  const getDiffClass = (diff) => {
    if (diff === 'Easy') return 'dsa-diff-badge dsa-diff-easy';
    if (diff === 'Hard') return 'dsa-diff-badge dsa-diff-hard';
    return 'dsa-diff-badge dsa-diff-medium';
  };

  const startIndex = pagination.total === 0 ? 0 : (pagination.page - 1) * pagination.limit + 1;
  const endIndex = Math.min(pagination.total, pagination.page * pagination.limit);

  return (
    <WorkspaceShell mainClassName="dsa-main" searchInputId="dsa-nav-search">
      <div className="dsa-container">
        {/* Hero & Completion Tracking */}
        <section className="dsa-hero">
          <div className="dsa-hero-copy">
            <span className="dsa-eyebrow">
              <Code2 size={14} /> Complete DSA Practice Sheet
            </span>
            <h1>DSA Practice Platform</h1>
            <p>
              Master 17 core data structures and algorithmic patterns with curated company-wise sets, code drafts, personal notes, and test-driven problem workspaces.
            </p>
            {summary && (
              <div style={{ marginTop: '12px', display: 'flex', gap: '10px', flexWrap: 'wrap', alignItems: 'center' }}>
                <span className={`dsa-runner-pill ${summary.runnerAvailable ? 'is-online' : 'is-offline'}`}>
                  {summary.runnerAvailable ? (
                    <>
                      <ShieldCheck size={14} /> {summary.runnerLabel || 'Isolated Code Runner'} Ready
                    </>
                  ) : (
                    <>
                      <ServerCrash size={14} /> Remote Code Runner Unconfigured (Read/Draft/Self-Track Active)
                    </>
                  )}
                </span>
                <span className="dsa-mini-tag">Bookmarked: {summary.bookmarkedCount}</span>
              </div>
            )}
          </div>

          <div className="dsa-hero-stats">
            {metaLoading && !summary ? (
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--text-muted)' }}>
                <Loader2 size={18} className="animate-spin" /> Loading DSA progress...
              </div>
            ) : summary ? (
              <>
                <div className="dsa-stats-head">
                  <strong>{summary.completionPercentage}% Complete</strong>
                  <span>
                    {summary.solvedCount} / {summary.totalProblems} Solved
                  </span>
                </div>
                <div
                  className="dsa-progress-track"
                  role="progressbar"
                  aria-label="Overall DSA completion"
                  aria-valuenow={summary.completionPercentage}
                  aria-valuemin="0"
                  aria-valuemax="100"
                >
                  <div className="dsa-progress-fill" style={{ width: `${summary.completionPercentage}%` }} />
                </div>
                <div className="dsa-diff-breakdown">
                  <div className="dsa-diff-mini">
                    <small className="dsa-text-easy">Easy</small>
                    <span>
                      {summary.difficultyBreakdown?.Easy?.solved || 0} / {summary.difficultyBreakdown?.Easy?.total || 0}
                    </span>
                  </div>
                  <div className="dsa-diff-mini">
                    <small className="dsa-text-medium">Medium</small>
                    <span>
                      {summary.difficultyBreakdown?.Medium?.solved || 0} / {summary.difficultyBreakdown?.Medium?.total || 0}
                    </span>
                  </div>
                  <div className="dsa-diff-mini">
                    <small className="dsa-text-hard">Hard</small>
                    <span>
                      {summary.difficultyBreakdown?.Hard?.solved || 0} / {summary.difficultyBreakdown?.Hard?.total || 0}
                    </span>
                  </div>
                </div>
              </>
            ) : null}
          </div>
        </section>

        {/* Company-Wise Preparation */}
        {meta?.companies?.length ? (
          <section className="dsa-section-card" aria-label="Company-wise preparation">
            <div className="dsa-section-header">
              <h2>
                <Building2 size={16} /> Company-Wise Preparation
              </h2>
              {selectedCompany !== 'All' && (
                <button
                  type="button"
                  className="dsa-mini-tag"
                  style={{ cursor: 'pointer' }}
                  onClick={() => {
                    setSelectedCompany('All');
                    setPage(1);
                  }}
                >
                  Clear Company Filter ({selectedCompany})
                </button>
              )}
            </div>
            <div className="dsa-chip-strip">
              <button
                type="button"
                className={`dsa-chip${selectedCompany === 'All' ? ' is-active' : ''}`}
                onClick={() => {
                  setSelectedCompany('All');
                  setPage(1);
                }}
              >
                All Companies
              </button>
              {meta.companies.map((c) => (
                <button
                  key={c.name}
                  type="button"
                  className={`dsa-chip${selectedCompany === c.name ? ' is-active' : ''}`}
                  onClick={() => {
                    setSelectedCompany(c.name);
                    setPage(1);
                  }}
                >
                  <span>{c.name}</span>
                  <span className="dsa-chip-count">
                    {c.solved}/{c.total}
                  </span>
                </button>
              ))}
            </div>
          </section>
        ) : null}

        {/* 17 Topic Categories */}
        {meta?.topics?.length ? (
          <section className="dsa-section-card" aria-label="DSA Topic Categories">
            <div className="dsa-section-header">
              <h2>
                <Filter size={16} /> Topics (17 Categories)
              </h2>
              <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                Click any category to filter problems
              </span>
            </div>
            <div className="dsa-chip-strip">
              <button
                type="button"
                className={`dsa-chip${selectedTopic === 'All' ? ' is-active' : ''}`}
                onClick={() => {
                  setSelectedTopic('All');
                  setPage(1);
                }}
              >
                <span>All Topics</span>
                <span className="dsa-chip-count">{summary?.totalProblems || 0}</span>
              </button>
              {meta.topics.map((topic) => (
                <button
                  key={topic.id}
                  type="button"
                  className={`dsa-chip${selectedTopic === topic.id ? ' is-active' : ''}`}
                  onClick={() => {
                    setSelectedTopic(topic.id);
                    setPage(1);
                  }}
                >
                  <span>{topic.label}</span>
                  <span className="dsa-chip-count">
                    {topic.solved}/{topic.total}
                  </span>
                </button>
              ))}
            </div>
          </section>
        ) : null}

        {/* Search, Difficulty, Pattern, and Status Toolbar */}
        <section className="dsa-filter-toolbar" aria-label="Problem filters">
          <div className="dsa-search-field">
            <Search size={16} style={{ color: 'var(--text-muted)' }} aria-hidden="true" />
            <input
              type="search"
              name="dsaSearch"
              value={searchInput}
              onChange={(e) => {
                setSearchInput(e.target.value);
                setPage(1);
              }}
              placeholder="Search problem title, company, or pattern..."
              aria-label="Search DSA problems"
            />
          </div>

          <select
            className="dsa-select"
            aria-label="Filter by difficulty"
            value={selectedDifficulty}
            onChange={(e) => {
              setSelectedDifficulty(e.target.value);
              setPage(1);
            }}
          >
            {DIFFICULTY_OPTIONS.map((diff) => (
              <option key={diff} value={diff}>
                {diff === 'All' ? 'All Difficulties' : diff}
              </option>
            ))}
          </select>

          <select
            className="dsa-select"
            aria-label="Filter by pattern"
            value={selectedPattern}
            onChange={(e) => {
              setSelectedPattern(e.target.value);
              setPage(1);
            }}
          >
            <option value="All">All Patterns</option>
            {(meta?.patterns || []).map((pat) => (
              <option key={pat.name} value={pat.name}>
                {pat.name} ({pat.total})
              </option>
            ))}
          </select>

          <select
            className="dsa-select"
            aria-label="Filter by status"
            value={selectedStatus}
            onChange={(e) => {
              setSelectedStatus(e.target.value);
              setPage(1);
            }}
          >
            {STATUS_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>

          <Button
            variant="secondary"
            size="sm"
            fullWidth={false}
            disabled={!hasActiveFilters}
            onClick={resetFilters}
          >
            <RotateCcw size={14} />
            <span>Reset</span>
          </Button>
        </section>

        {errorMsg && (
          <div
            role="alert"
            style={{
              padding: '14px 18px',
              borderRadius: '12px',
              border: '1px solid rgba(239, 68, 68, 0.4)',
              backgroundColor: 'rgba(239, 68, 68, 0.12)',
              color: '#ef4444'
            }}
          >
            {errorMsg}
          </div>
        )}

        {/* Problem Table + Pagination */}
        <section className="dsa-table-wrap" aria-label="DSA Problem List">
          {listLoading ? (
            <div style={{ padding: '44px 20px', textAlign: 'center', color: 'var(--text-secondary)' }}>
              <Loader2 size={24} className="animate-spin" style={{ marginBottom: '8px' }} />
              <p style={{ margin: 0 }}>Loading DSA problems...</p>
            </div>
          ) : problems.length === 0 ? (
            <div style={{ padding: '48px 20px', textAlign: 'center', color: 'var(--text-secondary)' }}>
              <p style={{ margin: '0 0 12px', fontWeight: 600 }}>
                No problems matched your active filters.
              </p>
              <Button variant="outline" size="sm" fullWidth={false} onClick={resetFilters}>
                Clear Filters
              </Button>
            </div>
          ) : (
            <table className="dsa-table">
              <thead>
                <tr>
                  <th style={{ width: '56px' }}>Done</th>
                  <th>Problem</th>
                  <th>Category</th>
                  <th>Difficulty</th>
                  <th style={{ width: '160px' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {problems.map((prob) => {
                  const isSolved = prob.status === 'solved';
                  return (
                    <tr key={prob.slug}>
                      <td>
                        <button
                          type="button"
                          className={`dsa-icon-btn${isSolved ? ' is-solved' : ''}`}
                          onClick={() => handleToggleSolved(prob)}
                          disabled={togglingSlug === prob.slug}
                          aria-label={isSolved ? `Mark ${prob.title} unsolved` : `Mark ${prob.title} solved`}
                          title={isSolved ? 'Solved (click to toggle)' : 'Mark as solved'}
                        >
                          {isSolved ? <CheckCircle2 size={17} /> : <Circle size={17} />}
                        </button>
                      </td>
                      <td>
                        <Link to={`/dsa/${prob.slug}`} className="dsa-problem-title-link">
                          {prob.title}
                        </Link>
                        <div className="dsa-tag-row">
                          {(prob.patterns || []).slice(0, 2).map((pat) => (
                            <span key={pat} className="dsa-mini-tag">
                              {pat}
                            </span>
                          ))}
                          {(prob.companies || []).slice(0, 3).map((comp) => (
                            <span key={comp} className="dsa-mini-tag">
                              {comp}
                            </span>
                          ))}
                          {prob.hasNotes && (
                            <span className="dsa-mini-tag" title="Personal notes saved">
                              <FileText size={11} style={{ marginRight: '3px', verticalAlign: '-1px' }} />
                              Notes
                            </span>
                          )}
                        </div>
                      </td>
                      <td>
                        <span className="dsa-mini-tag">{prob.primaryTopic}</span>
                      </td>
                      <td>
                        <span className={getDiffClass(prob.difficulty)}>{prob.difficulty}</span>
                      </td>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <button
                            type="button"
                            className={`dsa-icon-btn${prob.bookmarked ? ' is-bookmarked' : ''}`}
                            onClick={() => handleToggleBookmark(prob)}
                            disabled={togglingSlug === prob.slug}
                            aria-label={prob.bookmarked ? `Remove bookmark for ${prob.title}` : `Bookmark ${prob.title}`}
                            title={prob.bookmarked ? 'Bookmarked' : 'Bookmark problem'}
                          >
                            <Bookmark size={16} fill={prob.bookmarked ? 'currentColor' : 'none'} />
                          </button>
                          <Button
                            size="sm"
                            variant="outline"
                            fullWidth={false}
                            onClick={() => navigate(`/dsa/${prob.slug}`)}
                          >
                            <span>Solve</span>
                            <ArrowRight size={14} />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}

          {pagination.total > 0 && (
            <div className="dsa-pagination">
              <span style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', fontWeight: 500 }}>
                Showing {startIndex}–{endIndex} of {pagination.total} problems
              </span>
              <div className="dsa-page-controls">
                <button
                  type="button"
                  className="dsa-page-btn"
                  disabled={pagination.page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  Previous
                </button>
                {Array.from({ length: pagination.totalPages }, (_, idx) => idx + 1).map((pNum) => (
                  <button
                    key={pNum}
                    type="button"
                    className={`dsa-page-btn${pNum === pagination.page ? ' is-active' : ''}`}
                    onClick={() => setPage(pNum)}
                  >
                    {pNum}
                  </button>
                ))}
                <button
                  type="button"
                  className="dsa-page-btn"
                  disabled={pagination.page >= pagination.totalPages}
                  onClick={() => setPage((p) => Math.min(pagination.totalPages, p + 1))}
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </section>
      </div>
    </WorkspaceShell>
  );
}
