import React, { useState, useEffect, useCallback } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  ArrowRight,
  BookmarkCheck,
  CheckCircle2,
  Circle,
  Database,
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
import '../styles/sql.css';

const DIFFICULTY_OPTIONS = ['All', 'Easy', 'Medium', 'Hard'];
const STATUS_OPTIONS = [
  { value: 'All', label: 'All Statuses' },
  { value: 'solved', label: 'Solved' },
  { value: 'attempted', label: 'Attempted' },
  { value: 'unsolved', label: 'Unsolved' },
  { value: 'saved', label: 'Has Saved Queries' }
];

export default function SqlPractice() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { showToast } = useToast();

  const [meta, setMeta] = useState(null);
  const [metaLoading, setMetaLoading] = useState(true);
  const [questions, setQuestions] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 15, total: 0, totalPages: 1 });
  const [listLoading, setListLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [togglingSlug, setTogglingSlug] = useState('');

  const [searchInput, setSearchInput] = useState(searchParams.get('search') || '');
  const [debouncedSearch, setDebouncedSearch] = useState(searchParams.get('search') || '');
  const [selectedTopic, setSelectedTopic] = useState(searchParams.get('topic') || 'All');
  const [selectedDifficulty, setSelectedDifficulty] = useState(searchParams.get('difficulty') || 'All');
  const [selectedStatus, setSelectedStatus] = useState(searchParams.get('status') || 'All');
  const [page, setPage] = useState(Math.max(1, parseInt(searchParams.get('page') || '1', 10) || 1));

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(searchInput), 220);
    return () => clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    const next = new URLSearchParams();
    if (debouncedSearch.trim()) next.set('search', debouncedSearch.trim());
    if (selectedTopic !== 'All') next.set('topic', selectedTopic);
    if (selectedDifficulty !== 'All') next.set('difficulty', selectedDifficulty);
    if (selectedStatus !== 'All') next.set('status', selectedStatus);
    if (page > 1) next.set('page', String(page));
    setSearchParams(next, { replace: true });
  }, [debouncedSearch, selectedTopic, selectedDifficulty, selectedStatus, page, setSearchParams]);

  const fetchMeta = useCallback(async () => {
    setMetaLoading(true);
    try {
      const res = await api.get('/sql/meta');
      if (res.data?.status === 'success') {
        setMeta(res.data.data);
      }
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Unable to load SQL practice metadata.');
    } finally {
      setMetaLoading(false);
    }
  }, []);

  const fetchQuestions = useCallback(async () => {
    setListLoading(true);
    setErrorMsg('');
    try {
      const params = { page, limit: 15 };
      if (debouncedSearch.trim()) params.search = debouncedSearch.trim();
      if (selectedTopic !== 'All') params.topic = selectedTopic;
      if (selectedDifficulty !== 'All') params.difficulty = selectedDifficulty;
      if (selectedStatus !== 'All') params.status = selectedStatus;

      const res = await api.get('/sql/questions', { params });
      if (res.data?.status === 'success') {
        setQuestions(res.data.data.questions || []);
        setPagination(res.data.data.pagination || { page: 1, limit: 15, total: 0, totalPages: 1 });
      }
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Unable to load SQL practice questions.');
    } finally {
      setListLoading(false);
    }
  }, [page, debouncedSearch, selectedTopic, selectedDifficulty, selectedStatus]);

  useEffect(() => {
    fetchMeta();
  }, [fetchMeta]);

  useEffect(() => {
    fetchQuestions();
  }, [fetchQuestions]);

  const resetFilters = () => {
    setSearchInput('');
    setDebouncedSearch('');
    setSelectedTopic('All');
    setSelectedDifficulty('All');
    setSelectedStatus('All');
    setPage(1);
  };

  const handleToggleSolved = async (q) => {
    if (togglingSlug) return;
    setTogglingSlug(q.slug);
    try {
      const res = await api.patch(`/sql/questions/${q.slug}/progress`, { toggleSolved: true });
      if (res.data?.status === 'success') {
        const updatedProgress = res.data.data.progress;
        setQuestions((prev) =>
          prev.map((item) => (item.slug === q.slug ? { ...item, status: updatedProgress.status } : item))
        );
        setMeta((prev) => (prev ? { ...prev, summary: res.data.data.summary } : prev));
        fetchMeta();
        showToast(
          updatedProgress.status === 'solved'
            ? `"${q.title}" marked as solved.`
            : `"${q.title}" marked as unsolved.`,
          'success'
        );
      }
    } catch (err) {
      showToast(err.response?.data?.message || 'Could not update question status.', 'error');
    } finally {
      setTogglingSlug('');
    }
  };

  const summary = meta?.summary;
  const hasActiveFilters =
    debouncedSearch.trim() !== '' ||
    selectedTopic !== 'All' ||
    selectedDifficulty !== 'All' ||
    selectedStatus !== 'All';

  const getDiffClass = (diff) => {
    if (diff === 'Easy') return 'dsa-diff-badge dsa-diff-easy';
    if (diff === 'Hard') return 'dsa-diff-badge dsa-diff-hard';
    return 'dsa-diff-badge dsa-diff-medium';
  };

  const startIndex = pagination.total === 0 ? 0 : (pagination.page - 1) * pagination.limit + 1;
  const endIndex = Math.min(pagination.total, pagination.page * pagination.limit);

  return (
    <WorkspaceShell mainClassName="dsa-main" searchInputId="sql-nav-search">
      <div className="dsa-container">
        <section className="dsa-hero">
          <div className="dsa-hero-copy">
            <span className="dsa-eyebrow">
              <Database size={14} /> Interactive SQL Lab
            </span>
            <h1>SQL Practice Platform</h1>
            <p>
              Practice real SQL queries across 11 core topics from basics and joins to window functions and recursive CTEs inside an isolated read-only test database.
            </p>
            {summary && (
              <div style={{ marginTop: '12px', display: 'flex', gap: '10px', flexWrap: 'wrap', alignItems: 'center' }}>
                <span className={`dsa-runner-pill ${summary.runnerAvailable ? 'is-online' : 'is-offline'}`}>
                  {summary.runnerAvailable ? (
                    <>
                      <ShieldCheck size={14} /> Isolated In-Memory SQLite Sandbox Active
                    </>
                  ) : (
                    <>
                      <ServerCrash size={14} /> SQL Execution Engine Unavailable
                    </>
                  )}
                </span>
                <span className="dsa-mini-tag">Saved Queries: {summary.savedQueriesCount}</span>
              </div>
            )}
          </div>

          <div className="dsa-hero-stats">
            {metaLoading && !summary ? (
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--text-muted)' }}>
                <Loader2 size={18} className="animate-spin" /> Loading SQL progress...
              </div>
            ) : summary ? (
              <>
                <div className="dsa-stats-head">
                  <strong>{summary.completionPercentage}% Complete</strong>
                  <span>
                    {summary.solvedCount} / {summary.totalQuestions} Solved
                  </span>
                </div>
                <div
                  className="dsa-progress-track"
                  role="progressbar"
                  aria-label="Overall SQL completion"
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

        {/* 11 SQL Topic Categories */}
        {meta?.topics?.length ? (
          <section className="dsa-section-card" aria-label="SQL Topic Categories">
            <div className="dsa-section-header">
              <h2>
                <Filter size={16} /> SQL Topics (11 Modules)
              </h2>
              <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                Select a topic to filter SQL challenges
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
                <span className="dsa-chip-count">{summary?.totalQuestions || 0}</span>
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

        {/* Search, Difficulty, Status Toolbar */}
        <section
          className="dsa-filter-toolbar sql-filter-toolbar"
          aria-label="SQL filters"
        >
          <div className="dsa-search-field">
            <Search size={16} style={{ color: 'var(--text-muted)' }} aria-hidden="true" />
            <input
              type="search"
              name="sqlSearch"
              value={searchInput}
              onChange={(e) => {
                setSearchInput(e.target.value);
                setPage(1);
              }}
              placeholder="Search SQL challenges (e.g., JOIN, DENSE_RANK, CTE)..."
              aria-label="Search SQL questions"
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
            <RotateCcw size={14} /> Reset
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

        {/* SQL Questions Table */}
        <section className="dsa-table-wrap" aria-label="SQL Questions List">
          {listLoading ? (
            <div style={{ padding: '44px 20px', textAlign: 'center', color: 'var(--text-secondary)' }}>
              <Loader2 size={24} className="animate-spin" style={{ marginBottom: '8px' }} />
              <p style={{ margin: 0 }}>Loading SQL questions...</p>
            </div>
          ) : questions.length === 0 ? (
            <div style={{ padding: '48px 20px', textAlign: 'center', color: 'var(--text-secondary)' }}>
              <p style={{ margin: '0 0 12px', fontWeight: 600 }}>No SQL questions match these filters.</p>
              <Button variant="outline" size="sm" fullWidth={false} onClick={resetFilters}>
                Clear Filters
              </Button>
            </div>
          ) : (
            <table className="dsa-table">
              <thead>
                <tr>
                  <th style={{ width: '56px' }}>Done</th>
                  <th>Question</th>
                  <th>Topic</th>
                  <th>Difficulty</th>
                  <th style={{ width: '150px' }}>Action</th>
                </tr>
              </thead>
              <tbody>
                {questions.map((q) => {
                  const isSolved = q.status === 'solved';
                  return (
                    <tr key={q.slug}>
                      <td>
                        <button
                          type="button"
                          className={`dsa-icon-btn${isSolved ? ' is-solved' : ''}`}
                          onClick={() => handleToggleSolved(q)}
                          disabled={togglingSlug === q.slug}
                          aria-label={isSolved ? `Mark ${q.title} unsolved` : `Mark ${q.title} solved`}
                        >
                          {isSolved ? <CheckCircle2 size={17} /> : <Circle size={17} />}
                        </button>
                      </td>
                      <td>
                        <Link to={`/sql/${q.slug}`} className="dsa-problem-title-link">
                          {q.title}
                        </Link>
                        <div className="dsa-tag-row">
                          {(q.tableNames || []).map((tbl) => (
                            <span key={tbl} className="dsa-mini-tag">
                              table: {tbl}
                            </span>
                          ))}
                          {q.savedCount > 0 && (
                            <span className="dsa-mini-tag">
                              <BookmarkCheck size={11} style={{ marginRight: '3px', verticalAlign: '-1px' }} />
                              {q.savedCount} saved
                            </span>
                          )}
                        </div>
                      </td>
                      <td>
                        <span className="dsa-mini-tag">{q.topic}</span>
                      </td>
                      <td>
                        <span className={getDiffClass(q.difficulty)}>{q.difficulty}</span>
                      </td>
                      <td>
                        <Button
                          size="sm"
                          variant="outline"
                          fullWidth={false}
                          onClick={() => navigate(`/sql/${q.slug}`)}
                        >
                          <span>Query</span>
                          <ArrowRight size={14} />
                        </Button>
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
                Showing {startIndex}–{endIndex} of {pagination.total} questions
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
