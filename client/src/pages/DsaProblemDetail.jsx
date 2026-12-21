import React, { useState, useEffect, useCallback } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import Editor from '@monaco-editor/react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Bookmark,
  CheckCircle2,
  ChevronLeft,
  Clock,
  Code2,
  FileText,
  History,
  Lightbulb,
  Loader2,
  Play,
  RotateCcw,
  Save,
  Send,
  Terminal,
  XCircle
} from 'lucide-react';
import api from '../services/api';
import { useTheme } from '../context/ThemeContext';
import { useToast } from '../context/ToastContext';
import WorkspaceShell from '../components/WorkspaceShell';
import Button from '../components/ui/Button';
import '../styles/dsa.css';

const LANGUAGES = [
  { id: 'javascript', label: 'JavaScript (Node.js)', monaco: 'javascript' },
  { id: 'python', label: 'Python 3', monaco: 'python' },
  { id: 'java', label: 'Java (OpenJDK)', monaco: 'java' },
  { id: 'cpp', label: 'C++ (GCC)', monaco: 'cpp' }
];

export default function DsaProblemDetail() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { resolvedTheme } = useTheme();
  const { showToast } = useToast();

  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [problem, setProblem] = useState(null);
  const [progress, setProgress] = useState(null);
  const [submissions, setSubmissions] = useState([]);
  const [navigation, setNavigation] = useState({ prevSlug: null, nextSlug: null });
  const [runnerAvailable, setRunnerAvailable] = useState(false);
  const [runnerLabel, setRunnerLabel] = useState('');

  // Left pane tabs: 'description' | 'notes' | 'submissions'
  const [leftTab, setLeftTab] = useState('description');
  const [hintsShown, setHintsShown] = useState(0);

  // Editor & right pane state
  const [language, setLanguage] = useState('javascript');
  const [draftsByLang, setDraftsByLang] = useState({});
  const [code, setCode] = useState('');
  const [notes, setNotes] = useState('');
  const [savingNotes, setSavingNotes] = useState(false);
  const [savingDraft, setSavingDraft] = useState(false);
  const [togglingState, setTogglingState] = useState(false);

  // Console tabs: 'testcases' | 'output'
  const [consoleTab, setConsoleTab] = useState('testcases');
  const [useCustomStdin, setUseCustomStdin] = useState(false);
  const [customStdin, setCustomStdin] = useState('');
  const [running, setRunning] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [runOutput, setRunOutput] = useState(null);
  const [execError, setExecError] = useState('');

  const loadProblem = useCallback(async () => {
    setLoading(true);
    setErrorMsg('');
    setRunOutput(null);
    setExecError('');
    setHintsShown(0);
    setUseCustomStdin(false);

    try {
      const res = await api.get(`/dsa/problems/${slug}`);
      if (res.data?.status === 'success') {
        const data = res.data.data;
        const prob = data.problem;
        const prog = data.progress;
        const initialLang = prog?.lastLanguage || 'javascript';
        const drafts = prog?.draftCode || {};

        setProblem(prob);
        setProgress(prog);
        setSubmissions(data.submissions || []);
        setNavigation(data.navigation || {});
        setRunnerAvailable(Boolean(data.runnerAvailable));
        setRunnerLabel(data.runnerLabel || '');
        setLanguage(initialLang);
        setDraftsByLang(drafts);
        setNotes(prog?.notes || '');
        setCode(
          (drafts[initialLang] && drafts[initialLang].trim())
            ? drafts[initialLang]
            : (prob.starterCode?.[initialLang] || '')
        );
        setCustomStdin(prob.sampleTestCases?.[0]?.input || '');
      }
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Unable to load DSA problem details.');
    } finally {
      setLoading(false);
    }
  }, [slug]);

  useEffect(() => {
    loadProblem();
  }, [loadProblem]);

  const handleLanguageChange = (nextLang) => {
    setDraftsByLang((prev) => ({ ...prev, [language]: code }));
    setLanguage(nextLang);
    const nextDraft = draftsByLang[nextLang];
    if (nextDraft && nextDraft.trim()) {
      setCode(nextDraft);
    } else {
      setCode(problem?.starterCode?.[nextLang] || '');
    }
  };

  const handleResetStarter = () => {
    const starter = problem?.starterCode?.[language] || '';
    setCode(starter);
    setDraftsByLang((prev) => ({ ...prev, [language]: starter }));
    setRunOutput(null);
    setExecError('');
    showToast('Editor reset to starter code.', 'info');
  };

  const handleSaveDraft = async () => {
    if (!problem || savingDraft) return;
    setSavingDraft(true);
    try {
      const res = await api.patch(`/dsa/problems/${problem.slug}/progress`, {
        language,
        code
      });
      if (res.data?.status === 'success') {
        setProgress((prev) => ({ ...prev, ...res.data.data.progress }));
        setDraftsByLang((prev) => ({ ...prev, [language]: code }));
        showToast('Code draft saved.', 'success');
      }
    } catch (err) {
      showToast(err.response?.data?.message || 'Could not save code draft.', 'error');
    } finally {
      setSavingDraft(false);
    }
  };

  const handleSaveNotes = async () => {
    if (!problem || savingNotes) return;
    setSavingNotes(true);
    try {
      const res = await api.patch(`/dsa/problems/${problem.slug}/progress`, { notes });
      if (res.data?.status === 'success') {
        setProgress((prev) => ({ ...prev, ...res.data.data.progress }));
        showToast('Personal notes saved.', 'success');
      }
    } catch (err) {
      showToast(err.response?.data?.message || 'Could not save notes.', 'error');
    } finally {
      setSavingNotes(false);
    }
  };

  const handleToggleSolved = async () => {
    if (!problem || togglingState) return;
    setTogglingState(true);
    try {
      const res = await api.patch(`/dsa/problems/${problem.slug}/progress`, { toggleSolved: true });
      if (res.data?.status === 'success') {
        const updated = res.data.data.progress;
        setProgress((prev) => ({ ...prev, ...updated }));
        showToast(
          updated.status === 'solved' ? 'Problem marked as solved!' : 'Problem marked as unsolved.',
          'success'
        );
      }
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to update solved state.', 'error');
    } finally {
      setTogglingState(false);
    }
  };

  const handleToggleBookmark = async () => {
    if (!problem || togglingState) return;
    setTogglingState(true);
    try {
      const res = await api.patch(`/dsa/problems/${problem.slug}/progress`, { toggleBookmark: true });
      if (res.data?.status === 'success') {
        const updated = res.data.data.progress;
        setProgress((prev) => ({ ...prev, ...updated }));
        showToast(updated.bookmarked ? 'Problem bookmarked.' : 'Bookmark removed.', 'success');
      }
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to update bookmark.', 'error');
    } finally {
      setTogglingState(false);
    }
  };

  const handleRunCode = async () => {
    if (!problem || running || submitting) return;
    setExecError('');
    setRunOutput(null);
    setConsoleTab('output');
    setRunning(true);

    try {
      const payload = {
        code,
        language,
        ...(useCustomStdin ? { customInput: customStdin } : {})
      };
      const res = await api.post(`/dsa/problems/${problem.slug}/run`, payload, { timeout: 65000 });
      if (res.data?.status === 'success') {
        setRunOutput({ kind: 'run', ...res.data.data });
      }
    } catch (err) {
      const isTimeout = err.code === 'ECONNABORTED' || /timeout/i.test(err.message || '');
      const msg = isTimeout
        ? 'The remote execution service timed out. Please try again in a moment. Draft saving, notes, bookmarks, and self-verified Solved tracking still work normally.'
        : err.response?.data?.message ||
          'Code execution is temporarily unavailable. Draft saving, notes, bookmarks, and self-verified Solved tracking still work normally.';
      setExecError(msg);
      showToast(msg, 'error');
    } finally {
      setRunning(false);
    }
  };

  const handleSubmitSolution = async () => {
    if (!problem || running || submitting) return;
    setExecError('');
    setRunOutput(null);
    setConsoleTab('output');
    setSubmitting(true);

    try {
      const res = await api.post(
        `/dsa/problems/${problem.slug}/submit`,
        {
          code,
          language
        },
        { timeout: 90000 }
      );
      if (res.data?.status === 'success') {
        const data = res.data.data;
        setRunOutput({ kind: 'submit', submission: data.submission });
        setProgress((prev) => ({ ...prev, ...data.progress }));
        setSubmissions((prev) => [data.submission, ...prev]);
        showToast(
          data.submission.verdict === 'Accepted'
            ? 'Accepted! All test cases passed.'
            : `Submission verdict: ${data.submission.verdict}`,
          data.submission.verdict === 'Accepted' ? 'success' : 'error'
        );
      }
    } catch (err) {
      const isTimeout = err.code === 'ECONNABORTED' || /timeout/i.test(err.message || '');
      const msg = isTimeout
        ? 'Submission grading timed out waiting for the remote execution service. Please retry shortly. Draft saving, notes, bookmarks, and self-verified Solved tracking still work normally.'
        : err.response?.data?.message ||
          'Solution submission is temporarily unavailable. Draft saving, notes, bookmarks, and self-verified Solved tracking still work normally.';
      setExecError(msg);
      showToast(msg, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const getDiffClass = (diff) => {
    if (diff === 'Easy') return 'dsa-diff-badge dsa-diff-easy';
    if (diff === 'Hard') return 'dsa-diff-badge dsa-diff-hard';
    return 'dsa-diff-badge dsa-diff-medium';
  };

  const monacoLang = LANGUAGES.find((l) => l.id === language)?.monaco || 'javascript';

  return (
    <WorkspaceShell mainClassName="dsa-workspace-main" searchInputId="dsa-detail-nav-search">
      {loading ? (
        <div style={{ padding: '64px 20px', textAlign: 'center', color: 'var(--text-secondary)' }}>
          <Loader2 size={28} className="animate-spin" style={{ marginBottom: '10px' }} />
          <p style={{ margin: 0 }}>Loading problem workspace...</p>
        </div>
      ) : errorMsg || !problem ? (
        <div className="dsa-section-card" style={{ maxWidth: '560px', margin: '32px auto' }}>
          <h2 style={{ margin: 0 }}>Problem Unavailable</h2>
          <p style={{ margin: 0, color: 'var(--text-secondary)' }}>{errorMsg || 'DSA problem could not be loaded.'}</p>
          <div>
            <Button variant="primary" size="sm" fullWidth={false} onClick={() => navigate('/dsa')}>
              <ArrowLeft size={15} /> Back to DSA Practice
            </Button>
          </div>
        </div>
      ) : (
        <>
          {/* Top Bar */}
          <div className="dsa-workspace-topbar">
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
              <Link
                to="/dsa"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  color: 'var(--text-secondary)',
                  textDecoration: 'none',
                  fontWeight: 600,
                  fontSize: '0.88rem'
                }}
              >
                <ChevronLeft size={16} /> DSA Sheet
              </Link>
              <span style={{ color: 'var(--border-subtle)' }}>|</span>
              <h1 style={{ margin: 0, fontSize: '1.18rem', fontWeight: 800 }}>{problem.title}</h1>
              <span className={getDiffClass(problem.difficulty)}>{problem.difficulty}</span>
              <span className="dsa-mini-tag">{problem.primaryTopic}</span>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
              <Button
                size="sm"
                variant={progress?.status === 'solved' ? 'primary' : 'outline'}
                fullWidth={false}
                disabled={togglingState}
                onClick={handleToggleSolved}
              >
                <CheckCircle2 size={15} />
                <span>{progress?.status === 'solved' ? 'Solved' : 'Mark as Solved'}</span>
              </Button>

              <button
                type="button"
                className={`dsa-icon-btn${progress?.bookmarked ? ' is-bookmarked' : ''}`}
                disabled={togglingState}
                onClick={handleToggleBookmark}
                aria-label={progress?.bookmarked ? 'Remove bookmark' : 'Bookmark problem'}
                title={progress?.bookmarked ? 'Bookmarked' : 'Bookmark problem'}
              >
                <Bookmark size={16} fill={progress?.bookmarked ? 'currentColor' : 'none'} />
              </button>

              {navigation.prevSlug && (
                <Button
                  size="sm"
                  variant="secondary"
                  fullWidth={false}
                  onClick={() => navigate(`/dsa/${navigation.prevSlug}`)}
                >
                  <ArrowLeft size={14} /> Prev
                </Button>
              )}
              {navigation.nextSlug && (
                <Button
                  size="sm"
                  variant="secondary"
                  fullWidth={false}
                  onClick={() => navigate(`/dsa/${navigation.nextSlug}`)}
                >
                  Next <ArrowRight size={14} />
                </Button>
              )}
            </div>
          </div>

          {/* Main Split Workspace */}
          <div className="dsa-workspace-grid">
            {/* Left Pane: Statement / Notes / Submissions */}
            <section className="dsa-pane" aria-label="Problem details and notes">
              <div className="dsa-pane-tabs">
                <div className="dsa-tab-group" role="tablist">
                  <button
                    type="button"
                    role="tab"
                    aria-selected={leftTab === 'description'}
                    className={`dsa-tab-btn${leftTab === 'description' ? ' is-active' : ''}`}
                    onClick={() => setLeftTab('description')}
                  >
                    <Code2 size={15} /> Description
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={leftTab === 'notes'}
                    className={`dsa-tab-btn${leftTab === 'notes' ? ' is-active' : ''}`}
                    onClick={() => setLeftTab('notes')}
                  >
                    <FileText size={15} /> My Notes
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={leftTab === 'submissions'}
                    className={`dsa-tab-btn${leftTab === 'submissions' ? ' is-active' : ''}`}
                    onClick={() => setLeftTab('submissions')}
                  >
                    <History size={15} /> Submissions ({submissions.length})
                  </button>
                </div>
              </div>

              <div className="dsa-pane-body">
                {leftTab === 'description' && (
                  <>
                    <div className="dsa-tag-row">
                      {problem.driver?.methodName && (
                        <span className="dsa-mini-tag" style={{ fontFamily: 'ui-monospace, monospace' }}>
                          {problem.driver.returnType} {problem.driver.methodName}(
                          {(problem.driver.params || [])
                            .map((p) => `${p.type} ${p.name}`)
                            .join(', ')}
                          )
                        </span>
                      )}
                      {(problem.patterns || []).map((pat) => (
                        <span key={pat} className="dsa-mini-tag">
                          Pattern: {pat}
                        </span>
                      ))}
                      {(problem.companies || []).map((comp) => (
                        <span key={comp} className="dsa-mini-tag">
                          {comp}
                        </span>
                      ))}
                    </div>

                    <p style={{ margin: 0, lineHeight: 1.65, color: 'var(--text-primary)', fontSize: '0.94rem' }}>
                      {problem.description}
                    </p>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                      <h2 style={{ margin: 0, fontSize: '0.95rem', fontWeight: 700 }}>Examples</h2>
                      {(problem.examples || []).map((ex, idx) => (
                        <div key={idx} className="dsa-example-box">
                          <strong>Example {idx + 1}</strong>
                          <div style={{ marginTop: '6px', color: 'var(--text-secondary)' }}>Input:</div>
                          <pre>{ex.input}</pre>
                          <div style={{ color: 'var(--text-secondary)' }}>Output:</div>
                          <pre>{ex.output}</pre>
                          {ex.explanation && (
                            <div style={{ color: 'var(--text-secondary)', fontSize: '0.83rem' }}>
                              Explanation: {ex.explanation}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>

                    {problem.constraints?.length ? (
                      <div>
                        <h2 style={{ margin: '0 0 8px', fontSize: '0.95rem', fontWeight: 700 }}>Constraints</h2>
                        <ul style={{ margin: 0, paddingLeft: '20px', color: 'var(--text-secondary)', fontSize: '0.88rem', lineHeight: 1.6 }}>
                          {problem.constraints.map((c, idx) => (
                            <li key={idx}>
                              <code>{c}</code>
                            </li>
                          ))}
                        </ul>
                      </div>
                    ) : null}

                    {problem.hints?.length ? (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                          <h2 style={{ margin: 0, fontSize: '0.95rem', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                            <Lightbulb size={15} /> Hints ({hintsShown}/{problem.hints.length})
                          </h2>
                          {hintsShown < problem.hints.length && (
                            <Button
                              size="sm"
                              variant="outline"
                              fullWidth={false}
                              onClick={() => setHintsShown((c) => Math.min(problem.hints.length, c + 1))}
                            >
                              Reveal Next Hint
                            </Button>
                          )}
                        </div>
                        {problem.hints.slice(0, hintsShown).map((hint, idx) => (
                          <div key={idx} className="dsa-hint-item">
                            <strong>Hint {idx + 1}:</strong> {hint}
                          </div>
                        ))}
                      </div>
                    ) : null}
                  </>
                )}

                {leftTab === 'notes' && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                    <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.88rem' }}>
                      Write your approach, time/space complexity notes, or edge-case reminders. Notes are private to your account.
                    </p>
                    <textarea
                      className="dsa-notes-textarea"
                      aria-label="Personal notes for this problem"
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="e.g., Maintain a frequency hash map for O(n) single-pass lookup..."
                    />
                    <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                      <Button
                        size="sm"
                        variant="primary"
                        fullWidth={false}
                        loading={savingNotes}
                        onClick={handleSaveNotes}
                      >
                        <Save size={15} /> Save Notes
                      </Button>
                    </div>
                  </div>
                )}

                {leftTab === 'submissions' && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                    {submissions.length === 0 ? (
                      <div className="dsa-example-box" style={{ textAlign: 'center', padding: '24px' }}>
                        <p style={{ margin: '0 0 6px', fontWeight: 700 }}>No Submissions Yet</p>
                        <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
                          {runnerAvailable
                            ? 'Submit a solution from the editor to record your verdict, test pass count, and runtime history.'
                            : 'Automated submissions require an isolated remote runner (Judge0, Piston, Codapi, or Wandbox). You can still save code drafts, write personal notes, and track solved status.'}
                        </p>
                      </div>
                    ) : (
                      submissions.map((sub) => (
                        <div key={sub._id} className="dsa-example-box" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                          <div>
                            <strong style={{ color: sub.verdict === 'Accepted' ? '#10b981' : '#ef4444' }}>
                              {sub.verdict}
                            </strong>
                            <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: '4px' }}>
                              {sub.language} • {sub.testsPassed}/{sub.totalTests} tests • {sub.runtimeMs} ms •{' '}
                              {new Date(sub.createdAt).toLocaleString()}
                            </div>
                          </div>
                          <Button
                            size="sm"
                            variant="outline"
                            fullWidth={false}
                            onClick={() => {
                              setLanguage(sub.language || 'javascript');
                              setCode(sub.code || '');
                              showToast('Loaded submitted code into editor.', 'info');
                            }}
                          >
                            Load Code
                          </Button>
                        </div>
                      ))
                    )}
                  </div>
                )}
              </div>
            </section>

            {/* Right Pane: Code Editor & Test Cases / Execution Console */}
            <section className="dsa-pane" aria-label="Code editor and test runner">
              <div className="dsa-pane-tabs">
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                  <label htmlFor="dsa-language-select" style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--text-secondary)' }}>
                    Language
                  </label>
                  <select
                    id="dsa-language-select"
                    className="dsa-select"
                    style={{ height: '34px' }}
                    value={language}
                    onChange={(e) => handleLanguageChange(e.target.value)}
                  >
                    {LANGUAGES.map((l) => (
                      <option key={l.id} value={l.id}>
                        {l.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <Button
                    size="sm"
                    variant="secondary"
                    fullWidth={false}
                    loading={savingDraft}
                    onClick={handleSaveDraft}
                  >
                    <Save size={14} /> Save Draft
                  </Button>
                  <Button
                    size="sm"
                    variant="secondary"
                    fullWidth={false}
                    onClick={handleResetStarter}
                  >
                    <RotateCcw size={14} /> Reset
                  </Button>
                </div>
              </div>

              {!runnerAvailable && (
                <div className="dsa-runner-notice" role="status">
                  <AlertTriangle size={17} style={{ flexShrink: 0, marginTop: '1px', color: '#f59e0b' }} />
                  <div>
                    <strong>Remote Code Execution Unconfigured:</strong> Live grading requires configuring an isolated remote runner (<code>JUDGE0_API_URL</code>, <code>PISTON_API_URL</code>, <code>CODAPI_API_URL</code>, or <code>WANDBOX_API_URL</code>). Draft saving, personal notes, bookmarks, and self-verified Solved tracking work normally.
                  </div>
                </div>
              )}

              <div className="dsa-editor-wrap">
                <Editor
                  height="100%"
                  language={monacoLang}
                  theme={resolvedTheme === 'dark' ? 'vs-dark' : 'light'}
                  value={code}
                  onChange={(val) => setCode(val ?? '')}
                  options={{
                    minimap: { enabled: false },
                    fontSize: 14,
                    lineNumbers: 'on',
                    scrollBeyondLastLine: false,
                    automaticLayout: true,
                    tabSize: 2
                  }}
                />
              </div>

              <div className="dsa-action-bar">
                <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <Clock size={14} /> {problem.totalTestCount || (problem.sampleTestCases?.length || 0)} configured test cases
                  {runnerAvailable && runnerLabel ? ` • ${runnerLabel}` : ''}
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                  <Button
                    size="sm"
                    variant="outline"
                    fullWidth={false}
                    loading={running}
                    disabled={submitting}
                    onClick={handleRunCode}
                  >
                    <Play size={14} /> Run Code
                  </Button>
                  <Button
                    size="sm"
                    variant="primary"
                    fullWidth={false}
                    loading={submitting}
                    disabled={running}
                    onClick={handleSubmitSolution}
                  >
                    <Send size={14} /> Submit Solution
                  </Button>
                </div>
              </div>

              {/* Test Cases & Output Console */}
              <div className="dsa-pane-tabs" style={{ borderTop: 'none' }}>
                <div className="dsa-tab-group">
                  <button
                    type="button"
                    className={`dsa-tab-btn${consoleTab === 'testcases' ? ' is-active' : ''}`}
                    onClick={() => setConsoleTab('testcases')}
                  >
                    <Terminal size={14} /> Sample Test Cases
                  </button>
                  <button
                    type="button"
                    className={`dsa-tab-btn${consoleTab === 'output' ? ' is-active' : ''}`}
                    onClick={() => setConsoleTab('output')}
                  >
                    Execution Output
                  </button>
                </div>

                {consoleTab === 'testcases' && (
                  <label style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '0.8rem', cursor: 'pointer', color: 'var(--text-secondary)' }}>
                    <input
                      type="checkbox"
                      checked={useCustomStdin}
                      onChange={(e) => setUseCustomStdin(e.target.checked)}
                    />
                    Custom Input
                  </label>
                )}
              </div>

              <div className="dsa-console-body">
                {consoleTab === 'testcases' ? (
                  useCustomStdin ? (
                    <div>
                      <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '6px' }}>
                        Custom Stdin passed to{' '}
                        <code>
                          {problem.driver?.methodName
                            ? `${problem.driver.methodName}(${(problem.driver.params || []).map((p) => p.name).join(', ')})`
                            : 'solve(input)'}
                        </code>
                        :
                      </div>
                      <textarea
                        className="dsa-stdin-box"
                        value={customStdin}
                        onChange={(e) => setCustomStdin(e.target.value)}
                      />
                    </div>
                  ) : (
                    (problem.sampleTestCases || []).map((tc, idx) => (
                      <div key={idx} className="dsa-example-box">
                        <strong>Case {idx + 1}</strong>
                        <pre>{tc.input}</pre>
                        <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                          Expected Output: <code>{tc.expectedOutput}</code>
                        </div>
                      </div>
                    ))
                  )
                ) : execError ? (
                  <div
                    role="alert"
                    style={{
                      padding: '12px 14px',
                      borderRadius: '10px',
                      border: '1px solid rgba(239, 68, 68, 0.35)',
                      backgroundColor: 'rgba(239, 68, 68, 0.1)',
                      color: '#ef4444',
                      fontSize: '0.86rem'
                    }}
                  >
                    {execError}
                  </div>
                ) : !runOutput ? (
                  <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: '0.86rem' }}>
                    Click Run Code or Submit Solution to run your code against the isolated remote execution service.
                  </p>
                ) : runOutput.kind === 'run' && runOutput.mode === 'custom' ? (
                  <div className="dsa-example-box">
                    <strong>Custom Input Output ({runOutput.execution?.durationMs || 0} ms)</strong>
                    <pre>{runOutput.execution?.stdout || '(no stdout)'}</pre>
                    {runOutput.execution?.stderr && <pre>{runOutput.execution.stderr}</pre>}
                  </div>
                ) : runOutput.kind === 'run' ? (
                  (runOutput.results || []).map((r, idx) => (
                    <div key={idx} className="dsa-example-box">
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '4px' }}>
                        {r.passed ? (
                          <CheckCircle2 size={15} color="#10b981" />
                        ) : (
                          <XCircle size={15} color="#ef4444" />
                        )}
                        <strong>
                          Sample Case {idx + 1}: {r.passed ? 'Passed' : 'Failed'}
                        </strong>
                      </div>
                      <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                        Expected: <code>{r.expected}</code> | Output: <code>{r.actual || '(empty)'}</code>
                      </div>
                      {r.stderr && <pre>{r.stderr}</pre>}
                    </div>
                  ))
                ) : (
                  <div className="dsa-example-box">
                    <strong style={{ color: runOutput.submission?.verdict === 'Accepted' ? '#10b981' : '#ef4444' }}>
                      {runOutput.submission?.verdict} ({runOutput.submission?.testsPassed}/{runOutput.submission?.totalTests} tests passed)
                    </strong>
                    <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', marginTop: '6px' }}>
                      Provider: {runOutput.submission?.provider} • Runtime: {runOutput.submission?.runtimeMs} ms
                    </div>
                  </div>
                )}
              </div>
            </section>
          </div>
        </>
      )}
    </WorkspaceShell>
  );
}
