import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Activity,
  BarChart3,
  Bookmark,
  BookmarkCheck,
  Brain,
  CheckCircle2,
  Clock,
  FileText,
  Filter,
  History,
  Loader2,
  Pause,
  Play,
  RotateCcw,
  Search,
  Timer,
  Trophy,
  XCircle
} from 'lucide-react';
import api from '../services/api';
import { useToast } from '../context/ToastContext';
import WorkspaceShell from '../components/WorkspaceShell';
import Button from '../components/ui/Button';
import AptitudeMockRunner from '../components/aptitude/AptitudeMockRunner';
import { formatSeconds } from '../utils/aptitudeFormat';
import '../styles/dsa.css';
import '../styles/aptitude.css';

const SECTION_ICONS = {
  quantitative: Activity,
  logical: Brain,
  verbal: FileText
};

const OPTION_KEYS = ['A', 'B', 'C', 'D'];
const DIFFICULTY_OPTIONS = ['All', 'Easy', 'Medium', 'Hard'];
const STATUS_OPTIONS = [
  { value: 'All', label: 'All Statuses' },
  { value: 'solved', label: 'Solved' },
  { value: 'attempted', label: 'Attempted' },
  { value: 'unsolved', label: 'Unsolved' },
  { value: 'bookmarked', label: 'Bookmarked' }
];

export default function AptitudeSection({ section }) {
  const [searchParams, setSearchParams] = useSearchParams();
  const { showToast } = useToast();

  const [mode, setMode] = useState(searchParams.get('tab') || 'practice');
  const [sections, setSections] = useState([]);
  const [activeSection, setActiveSection] = useState(null);
  const [resumeAttempt, setResumeAttempt] = useState(null);
  const [metaLoading, setMetaLoading] = useState(true);

  const [questions, setQuestions] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0, totalPages: 1 });
  const [listLoading, setListLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [selectedTopic, setSelectedTopic] = useState(searchParams.get('topic') || 'All');
  const [selectedDifficulty, setSelectedDifficulty] = useState('All');
  const [selectedStatus, setSelectedStatus] = useState('All');
  const [page, setPage] = useState(1);

  // Per-question practice state
  const [selectedOptions, setSelectedOptions] = useState({});
  const [submittingSlug, setSubmittingSlug] = useState('');
  const [bookmarkingSlug, setBookmarkingSlug] = useState('');
  const [timerRunningSlug, setTimerRunningSlug] = useState('');
  const [questionTimers, setQuestionTimers] = useState({});
  const activeTimerRef = useRef(null);

  // Mock test state
  const [mockTopic, setMockTopic] = useState('All');
  const [mockDifficulty, setMockDifficulty] = useState('All');
  const [mockCount, setMockCount] = useState(5);
  const [mockSecPerQ, setMockSecPerQ] = useState(60);
  const [creatingMock, setCreatingMock] = useState(false);
  const [activeMock, setActiveMock] = useState(null); // { attempt, questions }
  const [submittingMock, setSubmittingMock] = useState(false);

  // History state
  const [attempts, setAttempts] = useState([]);
  const [attemptsLoading, setAttemptsLoading] = useState(false);
  const [loadingAttemptId, setLoadingAttemptId] = useState('');
  const questionReqIdRef = useRef(0);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(searchInput), 220);
    return () => clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    const next = new URLSearchParams();
    if (mode !== 'practice') next.set('tab', mode);
    if (selectedTopic !== 'All') next.set('topic', selectedTopic);
    setSearchParams(next, { replace: true });
  }, [mode, selectedTopic, setSearchParams]);

  // Single active per-question stopwatch
  useEffect(() => {
    if (!timerRunningSlug) {
      if (activeTimerRef.current) clearInterval(activeTimerRef.current);
      return undefined;
    }
    activeTimerRef.current = setInterval(() => {
      setQuestionTimers((prev) => ({
        ...prev,
        [timerRunningSlug]: (prev[timerRunningSlug] || 0) + 1
      }));
    }, 1000);
    return () => clearInterval(activeTimerRef.current);
  }, [timerRunningSlug]);

  const fetchMeta = useCallback(async () => {
    setMetaLoading(true);
    try {
      const res = await api.get('/aptitude/meta', { params: { section } });
      if (res.data?.status === 'success') {
        setSections(res.data.data.sections || []);
        setActiveSection(res.data.data.activeSection || null);
        setResumeAttempt(res.data.data.resumeAttempt || null);
      }
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Unable to load aptitude statistics.');
    } finally {
      setMetaLoading(false);
    }
  }, [section]);

  const fetchQuestions = useCallback(async () => {
    const reqId = questionReqIdRef.current + 1;
    questionReqIdRef.current = reqId;
    setListLoading(true);
    setErrorMsg('');
    try {
      const params = { section, page, limit: 10 };
      if (selectedTopic !== 'All') params.topic = selectedTopic;
      if (selectedDifficulty !== 'All') params.difficulty = selectedDifficulty;
      if (selectedStatus !== 'All') params.status = selectedStatus;
      if (debouncedSearch.trim()) params.search = debouncedSearch.trim();

      const res = await api.get('/aptitude/questions', { params });
      if (reqId !== questionReqIdRef.current) return;
      if (res.data?.status === 'success') {
        const list = res.data.data.questions || [];
        setQuestions(list);
        setPagination(res.data.data.pagination || { page: 1, limit: 10, total: 0, totalPages: 1 });
        setSelectedOptions((prev) => {
          const next = { ...prev };
          for (const q of list) {
            if (next[q.slug] === undefined && Number.isInteger(q.progress?.lastSelectedIndex)) {
              next[q.slug] = q.progress.lastSelectedIndex;
            }
          }
          return next;
        });
      }
    } catch (err) {
      if (reqId !== questionReqIdRef.current) return;
      setErrorMsg(err.response?.data?.message || 'Unable to load aptitude questions.');
    } finally {
      if (reqId === questionReqIdRef.current) {
        setListLoading(false);
      }
    }
  }, [section, page, selectedTopic, selectedDifficulty, selectedStatus, debouncedSearch]);

  const fetchAttempts = useCallback(async () => {
    setAttemptsLoading(true);
    try {
      const res = await api.get('/aptitude/attempts', { params: { section, limit: 25 } });
      if (res.data?.status === 'success') {
        setAttempts(res.data.data.attempts || []);
      }
    } catch (err) {
      showToast(err.response?.data?.message || 'Could not load mock test history.', 'error');
    } finally {
      setAttemptsLoading(false);
    }
  }, [section, showToast]);

  useEffect(() => {
    fetchMeta();
  }, [fetchMeta]);

  useEffect(() => {
    if (mode === 'practice') {
      fetchQuestions();
    } else if (mode === 'analytics') {
      fetchAttempts();
    }
  }, [mode, fetchQuestions, fetchAttempts]);

  const handleSubmitPractice = async (q) => {
    const selectedIndex = selectedOptions[q.slug];
    if (!Number.isInteger(selectedIndex)) {
      showToast('Select an option (A–D) before checking your answer.', 'error');
      return;
    }
    setSubmittingSlug(q.slug);
    if (timerRunningSlug === q.slug) setTimerRunningSlug('');
    try {
      const timeSpentSeconds = questionTimers[q.slug] || 0;
      const res = await api.post(`/aptitude/questions/${q.slug}/answer`, {
        selectedIndex,
        timeSpentSeconds
      });
      if (res.data?.status === 'success') {
        const { result, question: updatedQ, activeSection: updatedSec } = res.data.data;
        setQuestions((prev) => prev.map((item) => (item.slug === q.slug ? updatedQ : item)));
        if (updatedSec) setActiveSection(updatedSec);
        setQuestionTimers((prev) => ({ ...prev, [q.slug]: 0 }));
        showToast(
          result.isCorrect ? 'Correct! Great work.' : 'Incorrect — review the explanation below.',
          result.isCorrect ? 'success' : 'error'
        );
      }
    } catch (err) {
      showToast(err.response?.data?.message || 'Could not check answer.', 'error');
    } finally {
      setSubmittingSlug('');
    }
  };

  const handleToggleBookmark = async (q) => {
    if (bookmarkingSlug) return;
    setBookmarkingSlug(q.slug);
    try {
      const res = await api.patch(`/aptitude/questions/${q.slug}/progress`, { toggleBookmark: true });
      if (res.data?.status === 'success') {
        setQuestions((prev) => prev.map((item) => (item.slug === q.slug ? res.data.data.question : item)));
        if (res.data.data.activeSection) setActiveSection(res.data.data.activeSection);
      }
    } catch (err) {
      showToast(err.response?.data?.message || 'Could not update bookmark.', 'error');
    } finally {
      setBookmarkingSlug('');
    }
  };

  const handleStartMock = async (e) => {
    if (e) e.preventDefault();
    setCreatingMock(true);
    try {
      const res = await api.post('/aptitude/mock-tests', {
        section,
        topic: mockTopic,
        difficulty: mockDifficulty,
        questionCount: Number(mockCount),
        secondsPerQuestion: Number(mockSecPerQ)
      });
      if (res.data?.status === 'success') {
        setActiveMock(res.data.data);
        setResumeAttempt(res.data.data.attempt);
        setMode('mock');
      }
    } catch (err) {
      showToast(err.response?.data?.message || 'Could not start mock test.', 'error');
    } finally {
      setCreatingMock(false);
    }
  };

  const handleOpenAttempt = async (attemptId) => {
    setLoadingAttemptId(attemptId);
    try {
      const res = await api.get(`/aptitude/attempts/${attemptId}`);
      if (res.data?.status === 'success') {
        setActiveMock(res.data.data);
        setMode('mock');
      }
    } catch (err) {
      showToast(err.response?.data?.message || 'Could not load mock test attempt.', 'error');
    } finally {
      setLoadingAttemptId('');
    }
  };

  const handleSubmitMock = useCallback(
    async (attemptId, answers, autoSubmitted) => {
      setSubmittingMock(true);
      try {
        const res = await api.post(`/aptitude/attempts/${attemptId}/submit`, {
          answers,
          autoSubmitted
        });
        if (res.data?.status === 'success') {
          setActiveMock({
            attempt: res.data.data.attempt,
            questions: res.data.data.questions
          });
          if (res.data.data.activeSection) setActiveSection(res.data.data.activeSection);
          setResumeAttempt(null);
          fetchAttempts();
          fetchMeta();
          showToast(
            autoSubmitted
              ? `Time is up! Test auto-submitted. Score: ${res.data.data.attempt.score}/${res.data.data.attempt.totalQuestions}`
              : `Test graded! Score: ${res.data.data.attempt.score}/${res.data.data.attempt.totalQuestions} (${res.data.data.attempt.accuracy}%)`,
            'success'
          );
        }
      } catch (err) {
        showToast(err.response?.data?.message || 'Could not submit mock test.', 'error');
      } finally {
        setSubmittingMock(false);
      }
    },
    [fetchAttempts, fetchMeta, showToast]
  );

  const resetFilters = () => {
    setSearchInput('');
    setDebouncedSearch('');
    setSelectedTopic('All');
    setSelectedDifficulty('All');
    setSelectedStatus('All');
    setPage(1);
  };

  const summary = activeSection?.summary;
  const SectionIcon = SECTION_ICONS[section] || Activity;
  const hasFilters =
    debouncedSearch.trim() !== '' ||
    selectedTopic !== 'All' ||
    selectedDifficulty !== 'All' ||
    selectedStatus !== 'All';

  const getDiffClass = (diff) => {
    if (diff === 'Easy') return 'dsa-diff-badge dsa-diff-easy';
    if (diff === 'Hard') return 'dsa-diff-badge dsa-diff-hard';
    return 'dsa-diff-badge dsa-diff-medium';
  };

  return (
    <WorkspaceShell mainClassName="dsa-main" searchInputId={`apt-${section}-search`}>
      <div className="dsa-container">
        {/* Hero */}
        <section className="dsa-hero">
          <div className="dsa-hero-copy">
            <span className="dsa-eyebrow">
              <SectionIcon size={14} /> Aptitude Preparation
            </span>
            <h1>{activeSection?.title || 'Aptitude Practice'}</h1>
            <p>{activeSection?.description || 'Loading topic practice, timed mock tests, and accuracy analytics.'}</p>

            {sections.length > 0 && (
              <div className="apt-section-switcher" style={{ marginTop: '14px' }}>
                {sections.map((sec) => {
                  const Icon = SECTION_ICONS[sec.id] || Activity;
                  return (
                    <Link
                      key={sec.id}
                      to={sec.route}
                      className={`apt-section-pill ${sec.id === section ? 'is-active' : ''}`}
                    >
                      <Icon size={14} />
                      {sec.title}
                    </Link>
                  );
                })}
              </div>
            )}
          </div>

          <div className="dsa-hero-stats">
            {metaLoading && !summary ? (
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--text-muted)' }}>
                <Loader2 size={18} className="animate-spin" /> Loading progress...
              </div>
            ) : summary ? (
              <>
                <div className="dsa-stats-head">
                  <strong>{summary.completionPercentage}% Complete</strong>
                  <span>
                    {summary.solvedCount} / {summary.totalQuestions} Solved
                  </span>
                </div>
                <div className="dsa-progress-track">
                  <div className="dsa-progress-fill" style={{ width: `${summary.completionPercentage}%` }} />
                </div>
                <div className="dsa-diff-breakdown">
                  {(['Easy', 'Medium', 'Hard']).map((diff) => (
                    <div className="dsa-diff-mini" key={diff}>
                      <small className={`dsa-text-${diff.toLowerCase()}`}>{diff}</small>
                      <span>
                        {summary.difficultyBreakdown?.[diff]?.solved || 0}/
                        {summary.difficultyBreakdown?.[diff]?.total || 0}
                      </span>
                    </div>
                  ))}
                </div>
              </>
            ) : null}
          </div>
        </section>

        {/* Key Performance Metrics */}
        {summary && (
          <section className="apt-metrics-grid" aria-label="Performance overview">
            <div className="apt-metric-card">
              <small>Accuracy</small>
              <strong>{summary.accuracy}%</strong>
              <span>{summary.totalCorrectAttempts} / {summary.totalAttempts} correct attempts</span>
            </div>
            <div className="apt-metric-card">
              <small>Avg Time / Attempt</small>
              <strong>{summary.avgTimeSeconds ? formatSeconds(summary.avgTimeSeconds) : '00:00'}</strong>
              <span>Tracked across practice & mocks</span>
            </div>
            <div className="apt-metric-card">
              <small>Mocks Completed</small>
              <strong>{summary.mockTestsCompleted}</strong>
              <span>{summary.bestMockScore ? `Best: ${summary.bestMockScore} (${summary.bestMockAccuracy}%)` : 'No mock tests yet'}</span>
            </div>
            <div className="apt-metric-card">
              <small>Bookmarked</small>
              <strong>{summary.bookmarkedCount}</strong>
              <span>Saved for quick revision</span>
            </div>
          </section>
        )}

        {/* Resume active mock banner */}
        {resumeAttempt && !activeMock && (
          <div className="dsa-runner-notice" style={{ margin: 0, justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Timer size={16} style={{ color: '#f59e0b', flexShrink: 0 }} />
              <span>
                You have an in-progress timed mock test ({resumeAttempt.totalQuestions} questions,{' '}
                <strong>{formatSeconds(resumeAttempt.remainingSeconds)}</strong> remaining).
              </span>
            </div>
            <Button
              variant="primary"
              size="sm"
              fullWidth={false}
              disabled={loadingAttemptId === resumeAttempt.id}
              onClick={() => handleOpenAttempt(resumeAttempt.id)}
            >
              {loadingAttemptId === resumeAttempt.id ? <Loader2 size={14} className="animate-spin" /> : null}
              Resume Mock Test
            </Button>
          </div>
        )}

        {/* Mode Tabs */}
        <div className="apt-mode-tabs" role="tablist" aria-label="Aptitude modes">
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'practice'}
            className={`apt-mode-tab ${mode === 'practice' ? 'is-active' : ''}`}
            onClick={() => {
              setActiveMock(null);
              setMode('practice');
            }}
          >
            <SectionIcon size={15} /> Topic Practice
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'mock'}
            className={`apt-mode-tab ${mode === 'mock' ? 'is-active' : ''}`}
            onClick={() => setMode('mock')}
          >
            <Timer size={15} /> Timed Mock Test
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'analytics'}
            className={`apt-mode-tab ${mode === 'analytics' ? 'is-active' : ''}`}
            onClick={() => {
              setActiveMock(null);
              setMode('analytics');
            }}
          >
            <BarChart3 size={15} /> Accuracy & History
          </button>
        </div>

        {/* === MODE 1: TOPIC-WISE PRACTICE === */}
        {mode === 'practice' && (
          <>
            {activeSection?.topics?.length > 0 && (
              <section className="dsa-section-card">
                <div className="dsa-section-header">
                  <h2>
                    <Filter size={15} /> Topics ({activeSection.topics.length})
                  </h2>
                  {selectedTopic !== 'All' && (
                    <button
                      type="button"
                      className="dsa-chip"
                      onClick={() => {
                        setSelectedTopic('All');
                        setPage(1);
                      }}
                    >
                      Clear Topic
                    </button>
                  )}
                </div>
                <div className="dsa-chip-strip">
                  <button
                    type="button"
                    className={`dsa-chip ${selectedTopic === 'All' ? 'is-active' : ''}`}
                    onClick={() => {
                      setSelectedTopic('All');
                      setPage(1);
                    }}
                  >
                    All Topics
                    <span className="dsa-chip-count">
                      {summary?.solvedCount || 0}/{summary?.totalQuestions || 0}
                    </span>
                  </button>
                  {activeSection.topics.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      className={`dsa-chip ${selectedTopic === t.id ? 'is-active' : ''}`}
                      onClick={() => {
                        setSelectedTopic(t.id);
                        setPage(1);
                      }}
                    >
                      {t.label}
                      <span className="dsa-chip-count">
                        {t.solved}/{t.total}
                      </span>
                    </button>
                  ))}
                </div>
              </section>
            )}

            <section className="apt-filter-bar" aria-label="Filter aptitude questions">
              <div className="dsa-search-field">
                <Search size={16} style={{ color: 'var(--text-muted)' }} />
                <input
                  id={`apt-${section}-q-search`}
                  name="aptitudeSearch"
                  type="text"
                  value={searchInput}
                  onChange={(e) => {
                    setSearchInput(e.target.value);
                    setPage(1);
                  }}
                  placeholder={`Search ${activeSection?.shortTitle || 'aptitude'} questions...`}
                  aria-label="Search aptitude questions"
                />
              </div>

              <select
                id={`apt-${section}-difficulty`}
                name="aptitudeDifficulty"
                className="dsa-select"
                value={selectedDifficulty}
                onChange={(e) => {
                  setSelectedDifficulty(e.target.value);
                  setPage(1);
                }}
                aria-label="Filter by difficulty"
              >
                {DIFFICULTY_OPTIONS.map((diff) => (
                  <option key={diff} value={diff}>
                    {diff === 'All' ? 'All Difficulties' : diff}
                  </option>
                ))}
              </select>

              <select
                id={`apt-${section}-status`}
                name="aptitudeStatus"
                className="dsa-select"
                value={selectedStatus}
                onChange={(e) => {
                  setSelectedStatus(e.target.value);
                  setPage(1);
                }}
                aria-label="Filter by status"
              >
                {STATUS_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>

              <Button variant="secondary" size="sm" fullWidth={false} onClick={resetFilters} disabled={!hasFilters}>
                <RotateCcw size={14} /> Reset
              </Button>
            </section>

            {errorMsg && (
              <div className="dsa-runner-notice" role="alert" style={{ margin: 0 }}>
                {errorMsg}
              </div>
            )}

            {listLoading ? (
              <div className="dsa-section-card" style={{ alignItems: 'center', padding: '48px 20px' }}>
                <Loader2 size={24} className="animate-spin" style={{ color: 'var(--primary)' }} />
                <span style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>Loading questions...</span>
              </div>
            ) : questions.length === 0 ? (
              <div className="dsa-section-card" style={{ alignItems: 'center', padding: '48px 20px', textAlign: 'center' }}>
                <strong style={{ color: 'var(--text-primary)' }}>No questions match these filters</strong>
                <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.88rem' }}>
                  Try clearing your search or selecting a different topic or difficulty.
                </p>
                <Button variant="secondary" size="sm" fullWidth={false} onClick={resetFilters}>
                  Reset Filters
                </Button>
              </div>
            ) : (
              <div className="apt-question-list">
                {questions.map((q) => {
                  const hasAttempted = (q.progress?.attempts || 0) > 0;
                  const chosenIdx = selectedOptions[q.slug];
                  const elapsed = questionTimers[q.slug] || 0;
                  const isRunning = timerRunningSlug === q.slug;

                  return (
                    <article key={q.slug} className="apt-q-card">
                      <div className="apt-q-header">
                        <div className="apt-q-badges">
                          <span className="dsa-mini-tag">{q.topic}</span>
                          <span className={getDiffClass(q.difficulty)}>{q.difficulty}</span>
                          {q.progress?.isSolved ? (
                            <span className="dsa-runner-pill is-online">
                              <CheckCircle2 size={13} /> Solved
                            </span>
                          ) : hasAttempted ? (
                            <span className="dsa-runner-pill is-offline">
                              <Clock size={13} /> Attempted ({q.progress.attempts})
                            </span>
                          ) : null}
                        </div>

                        <div className="apt-q-tools">
                          <span className={`apt-timer-pill ${isRunning ? 'is-running' : ''}`}>
                            <Clock size={13} /> {formatSeconds(elapsed)}
                          </span>
                          <button
                            type="button"
                            className="dsa-icon-btn"
                            title={isRunning ? 'Pause timer' : 'Start timer'}
                            aria-label={isRunning ? 'Pause question timer' : 'Start question timer'}
                            onClick={() => setTimerRunningSlug(isRunning ? '' : q.slug)}
                          >
                            {isRunning ? <Pause size={14} /> : <Play size={14} />}
                          </button>
                          <button
                            type="button"
                            className="dsa-icon-btn"
                            title="Reset timer"
                            aria-label="Reset question timer"
                            onClick={() => {
                              if (isRunning) setTimerRunningSlug('');
                              setQuestionTimers((prev) => ({ ...prev, [q.slug]: 0 }));
                            }}
                          >
                            <RotateCcw size={14} />
                          </button>
                          <button
                            type="button"
                            className={`dsa-icon-btn ${q.progress?.bookmarked ? 'is-bookmarked' : ''}`}
                            title={q.progress?.bookmarked ? 'Remove bookmark' : 'Bookmark question'}
                            aria-label={q.progress?.bookmarked ? 'Remove bookmark' : 'Bookmark question'}
                            disabled={bookmarkingSlug === q.slug}
                            onClick={() => handleToggleBookmark(q)}
                          >
                            {q.progress?.bookmarked ? <BookmarkCheck size={15} /> : <Bookmark size={15} />}
                          </button>
                        </div>
                      </div>

                      {q.passage && (
                        <div className="apt-passage-box">
                          <span className="apt-passage-label">Reading Passage</span>
                          {q.passage}
                        </div>
                      )}

                      <p className="apt-q-text">{q.question}</p>

                      <div className="apt-options-grid">
                        {q.options.map((opt, idx) => {
                          const isSelected = chosenIdx === idx;
                          const revealCorrect = hasAttempted && q.correctIndex === idx;
                          const revealWrong =
                            hasAttempted &&
                            q.progress?.lastSelectedIndex === idx &&
                            idx !== q.correctIndex;

                          const cls = [
                            'apt-option-btn',
                            isSelected ? 'is-selected' : '',
                            revealCorrect ? 'is-correct' : '',
                            revealWrong ? 'is-wrong' : ''
                          ]
                            .filter(Boolean)
                            .join(' ');

                          return (
                            <button
                              key={`${q.slug}-opt-${idx}`}
                              type="button"
                              className={cls}
                              onClick={() => {
                                setSelectedOptions((prev) => ({ ...prev, [q.slug]: idx }));
                                if (!isRunning && !hasAttempted) setTimerRunningSlug(q.slug);
                              }}
                            >
                              <span className="apt-option-key">{OPTION_KEYS[idx]}</span>
                              <span>{opt}</span>
                            </button>
                          );
                        })}
                      </div>

                      <div className="apt-q-footer">
                        <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                          {hasAttempted
                            ? `Attempts: ${q.progress.attempts} • Correct: ${q.progress.correctAttempts} • Last time: ${formatSeconds(q.progress.lastTimeSpentSeconds)}`
                            : 'Select an option and click Check Answer to see the explanation.'}
                        </span>
                        <Button
                          variant="primary"
                          size="sm"
                          fullWidth={false}
                          disabled={submittingSlug === q.slug}
                          onClick={() => handleSubmitPractice(q)}
                        >
                          {submittingSlug === q.slug ? (
                            <Loader2 size={14} className="animate-spin" />
                          ) : (
                            <CheckCircle2 size={14} />
                          )}
                          {hasAttempted ? 'Check Again' : 'Check Answer'}
                        </Button>
                      </div>

                      {hasAttempted && q.explanation && (
                        <div className={`apt-explanation-box ${q.progress?.lastIsCorrect ? 'is-correct' : 'is-wrong'}`}>
                          <div
                            className="apt-explanation-head"
                            style={{ color: q.progress?.lastIsCorrect ? '#10b981' : '#ef4444' }}
                          >
                            {q.progress?.lastIsCorrect ? (
                              <>
                                <CheckCircle2 size={15} /> Correct Answer ({OPTION_KEYS[q.correctIndex]})
                              </>
                            ) : (
                              <>
                                <XCircle size={15} /> Incorrect — Correct Answer: {OPTION_KEYS[q.correctIndex]}
                              </>
                            )}
                          </div>
                          <div>{q.explanation}</div>
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>
            )}

            {pagination.totalPages > 1 && (
              <div className="dsa-section-card" style={{ padding: '12px 16px' }}>
                <div className="dsa-pagination" style={{ border: 'none', padding: 0, background: 'transparent' }}>
                  <span style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                    Page {pagination.page} of {pagination.totalPages} ({pagination.total} questions)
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
              </div>
            )}
          </>
        )}

        {/* === MODE 2: TIMED MOCK TEST === */}
        {mode === 'mock' && (
          activeMock ? (
            <AptitudeMockRunner
              attempt={activeMock.attempt}
              questions={activeMock.questions}
              onSubmitMock={handleSubmitMock}
              onExit={() => {
                setActiveMock(null);
                fetchMeta();
              }}
              submitting={submittingMock}
            />
          ) : (
            <form className="apt-mock-config-card" onSubmit={handleStartMock}>
              <div>
                <h2 style={{ margin: '0 0 6px', fontSize: '1.15rem', color: 'var(--text-primary)' }}>
                  Configure {activeSection?.title || 'Aptitude'} Mock Test
                </h2>
                <p style={{ margin: 0, fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
                  Questions are shuffled on the server and timed with automatic submission when the countdown reaches zero.
                </p>
              </div>

              <div className="apt-mock-config-grid">
                <div className="apt-field">
                  <label htmlFor="mock-topic">Topic Scope</label>
                  <select
                    id="mock-topic"
                    className="dsa-select"
                    value={mockTopic}
                    onChange={(e) => setMockTopic(e.target.value)}
                  >
                    <option value="All">All Topics (Mixed)</option>
                    {(activeSection?.topics || []).map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.label} ({t.total})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="apt-field">
                  <label htmlFor="mock-difficulty">Difficulty</label>
                  <select
                    id="mock-difficulty"
                    className="dsa-select"
                    value={mockDifficulty}
                    onChange={(e) => setMockDifficulty(e.target.value)}
                  >
                    {DIFFICULTY_OPTIONS.map((diff) => (
                      <option key={diff} value={diff}>
                        {diff === 'All' ? 'Mixed Difficulties' : diff}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="apt-field">
                  <label htmlFor="mock-count">Questions</label>
                  <select
                    id="mock-count"
                    className="dsa-select"
                    value={mockCount}
                    onChange={(e) => setMockCount(Number(e.target.value))}
                  >
                    <option value={5}>5 Questions</option>
                    <option value={10}>10 Questions</option>
                    <option value={15}>15 Questions</option>
                  </select>
                </div>

                <div className="apt-field">
                  <label htmlFor="mock-pace">Time Per Question</label>
                  <select
                    id="mock-pace"
                    className="dsa-select"
                    value={mockSecPerQ}
                    onChange={(e) => setMockSecPerQ(Number(e.target.value))}
                  >
                    <option value={45}>45 seconds</option>
                    <option value={60}>60 seconds</option>
                    <option value={90}>90 seconds</option>
                  </select>
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
                <span style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                  Estimated timer: <strong>{formatSeconds(mockCount * mockSecPerQ)}</strong> (capped to available matching questions)
                </span>
                <Button type="submit" variant="primary" fullWidth={false} disabled={creatingMock}>
                  {creatingMock ? <Loader2 size={15} className="animate-spin" /> : <Play size={15} />}
                  Start Timed Mock Test
                </Button>
              </div>
            </form>
          )
        )}

        {/* === MODE 3: ACCURACY & HISTORY === */}
        {mode === 'analytics' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
            <section className="dsa-section-card">
              <div className="dsa-section-header">
                <h2>
                  <Trophy size={16} /> Topic-Wise Accuracy Breakdown
                </h2>
              </div>
              <div className="apt-accuracy-grid">
                {(activeSection?.topics || []).map((t) => (
                  <div key={t.id} className="apt-topic-stat-card">
                    <div className="apt-topic-stat-head">
                      <span>{t.label}</span>
                      <span style={{ color: t.accuracy >= 70 ? '#10b981' : t.attempts > 0 ? '#f59e0b' : 'var(--text-muted)' }}>
                        {t.accuracy}%
                      </span>
                    </div>
                    <div className="dsa-progress-track">
                      <div className="dsa-progress-fill" style={{ width: `${t.accuracy}%` }} />
                    </div>
                    <div className="apt-topic-stat-meta">
                      <span>Solved: {t.solved}/{t.total}</span>
                      <span>{t.correctAttempts}/{t.attempts} tries</span>
                    </div>
                    <Button
                      variant="secondary"
                      size="sm"
                      fullWidth={false}
                      onClick={() => {
                        setSelectedTopic(t.id);
                        setPage(1);
                        setMode('practice');
                      }}
                    >
                      Practice Topic
                    </Button>
                  </div>
                ))}
              </div>
            </section>

            <section className="dsa-table-wrap">
              <div className="dsa-section-header" style={{ padding: '16px 18px', borderBottom: '1px solid var(--border-subtle)' }}>
                <h2>
                  <History size={16} /> Mock Test History
                </h2>
              </div>

              {attemptsLoading ? (
                <div style={{ padding: '36px', display: 'flex', justifyContent: 'center', gap: '8px', color: 'var(--text-secondary)' }}>
                  <Loader2 size={18} className="animate-spin" /> Loading mock history...
                </div>
              ) : attempts.length === 0 ? (
                <div style={{ padding: '36px 20px', textAlign: 'center', color: 'var(--text-secondary)' }}>
                  <p style={{ margin: '0 0 12px' }}>No mock tests completed in {activeSection?.title || 'this section'} yet.</p>
                  <Button variant="primary" size="sm" fullWidth={false} onClick={() => setMode('mock')}>
                    Take Your First Mock Test
                  </Button>
                </div>
              ) : (
                <table className="dsa-table">
                  <thead>
                    <tr>
                      <th>Scope</th>
                      <th>Status</th>
                      <th>Score</th>
                      <th>Accuracy</th>
                      <th>Time Used</th>
                      <th>Date</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {attempts.map((a) => (
                      <tr key={a.id}>
                        <td>
                          <strong>{a.topicFilter}</strong>
                          <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                            {a.difficultyFilter} • {a.totalQuestions} Qs
                          </div>
                        </td>
                        <td>
                          <span className={`dsa-runner-pill ${a.status === 'completed' ? 'is-online' : 'is-offline'}`}>
                            {a.status === 'completed' ? 'Completed' : 'In Progress'}
                          </span>
                        </td>
                        <td>{a.status === 'completed' ? `${a.score}/${a.totalQuestions}` : '—'}</td>
                        <td>{a.status === 'completed' ? `${a.accuracy}%` : '—'}</td>
                        <td>{formatSeconds(a.elapsedSeconds)}</td>
                        <td style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                          {new Date(a.submittedAt || a.startedAt).toLocaleString()}
                        </td>
                        <td>
                          <Button
                            variant="secondary"
                            size="sm"
                            fullWidth={false}
                            disabled={loadingAttemptId === a.id}
                            onClick={() => handleOpenAttempt(a.id)}
                          >
                            {loadingAttemptId === a.id ? (
                              <Loader2 size={13} className="animate-spin" />
                            ) : a.status === 'completed' ? (
                              'Review'
                            ) : (
                              'Resume'
                            )}
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </section>
          </div>
        )}
      </div>
    </WorkspaceShell>
  );
}
