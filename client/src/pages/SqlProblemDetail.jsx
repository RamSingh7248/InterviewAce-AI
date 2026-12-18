import React, { useState, useEffect, useCallback } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import Editor from '@monaco-editor/react';
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  Database,
  Lightbulb,
  Loader2,
  Play,
  RotateCcw,
  Save,
  ShieldCheck,
  Table2,
  Trash2,
  XCircle
} from 'lucide-react';
import api from '../services/api';
import { useTheme } from '../context/ThemeContext';
import { useToast } from '../context/ToastContext';
import WorkspaceShell from '../components/WorkspaceShell';
import Button from '../components/ui/Button';
import '../styles/dsa.css';
import '../styles/sql.css';

function SqlResultsTable({ columns, rows, rowValues }) {
  if (!columns || columns.length === 0) {
    return (
      <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: '0.84rem' }}>
        Query completed with no columns returned.
      </p>
    );
  }
  return (
    <div className="sql-results-scroll">
      <table className="sql-results-table">
        <thead>
          <tr>
            {columns.map((col, cIdx) => (
              <th key={`${col}-${cIdx}`}>{col}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 ? (
            <tr>
              <td colSpan={columns.length} style={{ color: 'var(--text-muted)', fontStyle: 'italic' }}>
                0 rows returned
              </td>
            </tr>
          ) : (
            rows.map((row, rIdx) => (
              <tr key={rIdx}>
                {columns.map((col, cIdx) => {
                  const val =
                    Array.isArray(rowValues?.[rIdx]) && cIdx < rowValues[rIdx].length
                      ? rowValues[rIdx][cIdx]
                      : row[col];
                  return (
                    <td key={`${col}-${cIdx}`}>
                      {val === null || val === undefined ? (
                        <span className="sql-null-pill">NULL</span>
                      ) : (
                        String(val)
                      )}
                    </td>
                  );
                })}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}

export default function SqlProblemDetail() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { resolvedTheme } = useTheme();
  const { showToast } = useToast();

  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [question, setQuestion] = useState(null);
  const [progress, setProgress] = useState(null);
  const [navigation, setNavigation] = useState({ prevSlug: null, nextSlug: null });

  const [leftTab, setLeftTab] = useState('description'); // 'description' | 'schema' | 'explanation' | 'saved'
  const [hintsShown, setHintsShown] = useState(0);

  const [sql, setSql] = useState('');
  const [queryLabel, setQueryLabel] = useState('');
  const [savingQuery, setSavingQuery] = useState(false);
  const [togglingSolved, setTogglingSolved] = useState(false);

  const [running, setRunning] = useState(false);
  const [checking, setChecking] = useState(false);
  const [queryError, setQueryError] = useState('');
  const [runResult, setRunResult] = useState(null);
  const [checkVerdict, setCheckVerdict] = useState(null);

  const loadQuestion = useCallback(async () => {
    setLoading(true);
    setErrorMsg('');
    setRunResult(null);
    setCheckVerdict(null);
    setQueryError('');
    setHintsShown(0);
    setQueryLabel('');

    try {
      const res = await api.get(`/sql/questions/${slug}`);
      if (res.data?.status === 'success') {
        const { question: qData, progress: progData, navigation: navData } = res.data.data;
        setQuestion(qData);
        setProgress(progData);
        setNavigation(navData || {});
        setSql(progData?.draftSql?.trim() ? progData.draftSql : qData.starterQuery || '');
      }
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Unable to load SQL question.');
    } finally {
      setLoading(false);
    }
  }, [slug]);

  useEffect(() => {
    loadQuestion();
  }, [loadQuestion]);

  const handleRunSql = async () => {
    if (!question || running || checking) return;
    setQueryError('');
    setCheckVerdict(null);
    setRunning(true);

    try {
      const res = await api.post(`/sql/questions/${question.slug}/run`, { sql });
      if (res.data?.status === 'success') {
        setRunResult(res.data.data);
      }
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to execute SQL query.';
      setQueryError(msg);
      showToast(msg, 'error');
    } finally {
      setRunning(false);
    }
  };

  const handleCheckAnswer = async () => {
    if (!question || running || checking) return;
    setQueryError('');
    setChecking(true);

    try {
      const res = await api.post(`/sql/questions/${question.slug}/check`, { sql });
      if (res.data?.status === 'success') {
        const data = res.data.data;
        setCheckVerdict({ passed: data.passed, feedback: data.feedback });
        if (data.userOutput) {
          setRunResult(data.userOutput);
        }
        setProgress((prev) => ({ ...prev, ...data.progress }));
        showToast(
          data.passed ? 'Accepted! All SQL checks passed.' : 'Query output did not match expected results.',
          data.passed ? 'success' : 'error'
        );
      }
    } catch (err) {
      const msg = err.response?.data?.message || 'SQL grading failed.';
      setQueryError(msg);
      showToast(msg, 'error');
    } finally {
      setChecking(false);
    }
  };

  const handleSaveNamedQuery = async () => {
    if (!question || savingQuery) return;
    if (!sql.trim()) {
      showToast('Write a SQL query before saving.', 'error');
      return;
    }
    setSavingQuery(true);
    try {
      const res = await api.patch(`/sql/questions/${question.slug}/progress`, {
        draftSql: sql,
        saveQuery: {
          label: queryLabel.trim() || `Saved Query (${new Date().toLocaleTimeString()})`,
          sql
        }
      });
      if (res.data?.status === 'success') {
        setProgress((prev) => ({ ...prev, ...res.data.data.progress }));
        setQueryLabel('');
        showToast('Query saved to your workspace!', 'success');
      }
    } catch (err) {
      showToast(err.response?.data?.message || 'Could not save query.', 'error');
    } finally {
      setSavingQuery(false);
    }
  };

  const handleDeleteSavedQuery = async (id) => {
    if (!question) return;
    try {
      const res = await api.patch(`/sql/questions/${question.slug}/progress`, {
        deleteSavedQueryId: id
      });
      if (res.data?.status === 'success') {
        setProgress((prev) => ({ ...prev, ...res.data.data.progress }));
        showToast('Saved query deleted.', 'info');
      }
    } catch (err) {
      showToast(err.response?.data?.message || 'Could not delete saved query.', 'error');
    }
  };

  const handleToggleSolved = async () => {
    if (!question || togglingSolved) return;
    setTogglingSolved(true);
    try {
      const res = await api.patch(`/sql/questions/${question.slug}/progress`, {
        toggleSolved: true,
        draftSql: sql
      });
      if (res.data?.status === 'success') {
        const updated = res.data.data.progress;
        setProgress((prev) => ({ ...prev, ...updated }));
        showToast(
          updated.status === 'solved' ? 'Question marked as solved!' : 'Marked as unsolved.',
          'success'
        );
      }
    } catch (err) {
      showToast(err.response?.data?.message || 'Could not update solved status.', 'error');
    } finally {
      setTogglingSolved(false);
    }
  };

  const getDiffClass = (diff) => {
    if (diff === 'Easy') return 'dsa-diff-badge dsa-diff-easy';
    if (diff === 'Hard') return 'dsa-diff-badge dsa-diff-hard';
    return 'dsa-diff-badge dsa-diff-medium';
  };

  const savedQueries = progress?.savedQueries || [];

  return (
    <WorkspaceShell mainClassName="dsa-workspace-main" searchInputId="sql-detail-nav-search">
      {loading ? (
        <div style={{ padding: '64px 20px', textAlign: 'center', color: 'var(--text-secondary)' }}>
          <Loader2 size={28} className="animate-spin" style={{ marginBottom: '10px' }} />
          <p style={{ margin: 0 }}>Loading SQL workspace...</p>
        </div>
      ) : errorMsg || !question ? (
        <div className="dsa-section-card" style={{ maxWidth: '560px', margin: '32px auto' }}>
          <h2 style={{ margin: 0 }}>SQL Question Unavailable</h2>
          <p style={{ margin: 0, color: 'var(--text-secondary)' }}>{errorMsg || 'Not found.'}</p>
          <div>
            <Button variant="primary" size="sm" fullWidth={false} onClick={() => navigate('/sql')}>
              <ArrowLeft size={15} /> Back to SQL Practice
            </Button>
          </div>
        </div>
      ) : (
        <>
          <div className="dsa-workspace-topbar">
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
              <Link
                to="/sql"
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
                <ChevronLeft size={16} /> SQL Sheet
              </Link>
              <span style={{ color: 'var(--border-subtle)' }}>|</span>
              <h1 style={{ margin: 0, fontSize: '1.16rem', fontWeight: 800 }}>{question.title}</h1>
              <span className={getDiffClass(question.difficulty)}>{question.difficulty}</span>
              <span className="dsa-mini-tag">{question.topic}</span>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
              <Button
                size="sm"
                variant={progress?.status === 'solved' ? 'primary' : 'outline'}
                fullWidth={false}
                loading={togglingSolved}
                onClick={handleToggleSolved}
              >
                <CheckCircle2 size={15} />
                <span>{progress?.status === 'solved' ? 'Solved' : 'Mark as Solved'}</span>
              </Button>
              {navigation.prevSlug && (
                <Button
                  size="sm"
                  variant="secondary"
                  fullWidth={false}
                  onClick={() => navigate(`/sql/${navigation.prevSlug}`)}
                >
                  <ArrowLeft size={14} /> Prev
                </Button>
              )}
              {navigation.nextSlug && (
                <Button
                  size="sm"
                  variant="secondary"
                  fullWidth={false}
                  onClick={() => navigate(`/sql/${navigation.nextSlug}`)}
                >
                  Next <ArrowRight size={14} />
                </Button>
              )}
            </div>
          </div>

          <div className="dsa-workspace-grid">
            {/* Left Pane: Question, Schema & Sample Data, Explanation, Saved Queries */}
            <section className="dsa-pane" aria-label="SQL question prompt and schema">
              <div className="dsa-pane-tabs">
                <div className="dsa-tab-group" role="tablist">
                  <button
                    type="button"
                    role="tab"
                    aria-selected={leftTab === 'description'}
                    className={`dsa-tab-btn${leftTab === 'description' ? ' is-active' : ''}`}
                    onClick={() => setLeftTab('description')}
                  >
                    <Database size={14} /> Problem
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={leftTab === 'schema'}
                    className={`dsa-tab-btn${leftTab === 'schema' ? ' is-active' : ''}`}
                    onClick={() => setLeftTab('schema')}
                  >
                    <Table2 size={14} /> Schema &amp; Data
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={leftTab === 'explanation'}
                    className={`dsa-tab-btn${leftTab === 'explanation' ? ' is-active' : ''}`}
                    onClick={() => setLeftTab('explanation')}
                  >
                    <BookOpen size={14} /> Explanation
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={leftTab === 'saved'}
                    className={`dsa-tab-btn${leftTab === 'saved' ? ' is-active' : ''}`}
                    onClick={() => setLeftTab('saved')}
                  >
                    <Bookmark size={14} /> Saved ({savedQueries.length})
                  </button>
                </div>
              </div>

              <div className="dsa-pane-body">
                {leftTab === 'description' && (
                  <>
                    <p style={{ margin: 0, lineHeight: 1.65, fontSize: '0.94rem' }}>{question.description}</p>

                    {question.constraints?.length ? (
                      <div>
                        <h2 style={{ margin: '0 0 8px', fontSize: '0.94rem', fontWeight: 700 }}>Requirements</h2>
                        <ul style={{ margin: 0, paddingLeft: '20px', color: 'var(--text-secondary)', fontSize: '0.88rem', lineHeight: 1.6 }}>
                          {question.constraints.map((c, idx) => (
                            <li key={idx}>{c}</li>
                          ))}
                        </ul>
                      </div>
                    ) : null}

                    <div>
                      <h2 style={{ margin: '0 0 8px', fontSize: '0.94rem', fontWeight: 700 }}>Tables Referenced</h2>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                        {(question.schemas || []).map((tbl) => (
                          <div key={tbl.name} className="sql-schema-card">
                            <div className="sql-schema-header">
                              <span>{tbl.name}</span>
                              <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                                {tbl.columns.length} columns
                              </span>
                            </div>
                            <div className="sql-schema-cols">
                              {tbl.columns.map((col) => (
                                <span key={col.name} className="sql-col-chip">
                                  <span>{col.name}</span>
                                  <span className="sql-col-type">{col.type}</span>
                                </span>
                              ))}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    {question.expectedPreview && (
                      <div>
                        <h2 style={{ margin: '0 0 8px', fontSize: '0.94rem', fontWeight: 700 }}>
                          Expected Output Preview ({question.expectedPreview.totalRows} rows total)
                        </h2>
                        <SqlResultsTable
                          columns={question.expectedPreview.columns}
                          rows={question.expectedPreview.rows}
                          rowValues={question.expectedPreview.rowValues}
                        />
                      </div>
                    )}

                    {question.hints?.length ? (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                          <h2 style={{ margin: 0, fontSize: '0.94rem', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                            <Lightbulb size={15} /> Hints ({hintsShown}/{question.hints.length})
                          </h2>
                          {hintsShown < question.hints.length && (
                            <Button
                              size="sm"
                              variant="outline"
                              fullWidth={false}
                              onClick={() => setHintsShown((c) => Math.min(question.hints.length, c + 1))}
                            >
                              Reveal Hint
                            </Button>
                          )}
                        </div>
                        {question.hints.slice(0, hintsShown).map((hint, idx) => (
                          <div key={idx} className="dsa-hint-item">
                            {hint}
                          </div>
                        ))}
                      </div>
                    ) : null}
                  </>
                )}

                {leftTab === 'schema' && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                    {(question.schemas || []).map((tbl) => {
                      const previewRows = question.tablePreviews?.[tbl.name] || [];
                      const previewCols = tbl.columns.map((c) => c.name);
                      return (
                        <div key={tbl.name} style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                          <h2 style={{ margin: 0, fontSize: '0.94rem', fontWeight: 700 }}>
                            Table: <code>{tbl.name}</code> (Sample Rows)
                          </h2>
                          <SqlResultsTable columns={previewCols} rows={previewRows} />
                        </div>
                      );
                    })}
                  </div>
                )}

                {leftTab === 'explanation' && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                    <div className="dsa-example-box">
                      <strong>Concept &amp; Solution Walkthrough</strong>
                      <p style={{ margin: '8px 0 0', color: 'var(--text-secondary)', lineHeight: 1.6 }}>
                        {question.explanation}
                      </p>
                    </div>
                    <div className="dsa-example-box">
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                        <strong>Reference Solution</strong>
                        <Button
                          size="sm"
                          variant="outline"
                          fullWidth={false}
                          onClick={() => {
                            setSql(question.referenceQuery || '');
                            showToast('Loaded reference SQL into editor.', 'info');
                          }}
                        >
                          Load into Editor
                        </Button>
                      </div>
                      <pre>{question.referenceQuery}</pre>
                    </div>
                  </div>
                )}

                {leftTab === 'saved' && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                    {savedQueries.length === 0 ? (
                      <div className="dsa-example-box" style={{ textAlign: 'center', padding: '24px' }}>
                        <p style={{ margin: '0 0 6px', fontWeight: 700 }}>No Saved Queries Yet</p>
                        <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
                          Give your query an optional name above the SQL editor and click Save Query to store reusable drafts here.
                        </p>
                      </div>
                    ) : (
                      savedQueries.map((item) => (
                        <div key={item._id} className="dsa-example-box">
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                            <strong>{item.label}</strong>
                            <div style={{ display: 'flex', gap: '6px' }}>
                              <Button
                                size="sm"
                                variant="outline"
                                fullWidth={false}
                                onClick={() => {
                                  setSql(item.sql);
                                  showToast(`Loaded "${item.label}" into editor.`, 'info');
                                }}
                              >
                                Load
                              </Button>
                              <button
                                type="button"
                                className="dsa-icon-btn"
                                aria-label={`Delete ${item.label}`}
                                onClick={() => handleDeleteSavedQuery(item._id)}
                              >
                                <Trash2 size={14} />
                              </button>
                            </div>
                          </div>
                          <pre style={{ marginTop: '8px' }}>{item.sql}</pre>
                        </div>
                      ))
                    )}
                  </div>
                )}
              </div>
            </section>

            {/* Right Pane: SQL Editor & Query Output */}
            <section className="dsa-pane" aria-label="SQL Editor and Query Results">
              <div className="dsa-pane-tabs">
                <div className="sql-save-row">
                  <input
                    type="text"
                    name="sqlQueryLabel"
                    aria-label="Label for saved SQL query"
                    className="sql-label-input"
                    value={queryLabel}
                    onChange={(e) => setQueryLabel(e.target.value)}
                    placeholder="Optional query label..."
                  />
                  <Button
                    size="sm"
                    variant="secondary"
                    fullWidth={false}
                    loading={savingQuery}
                    onClick={handleSaveNamedQuery}
                  >
                    <Save size={14} /> Save Query
                  </Button>
                </div>

                <Button
                  size="sm"
                  variant="secondary"
                  fullWidth={false}
                  onClick={() => {
                    setSql(question.starterQuery || '');
                    setQueryError('');
                    setCheckVerdict(null);
                    showToast('SQL editor reset to starter query.', 'info');
                  }}
                >
                  <RotateCcw size={14} /> Reset
                </Button>
              </div>

              <div className="dsa-editor-wrap" style={{ height: '250px' }}>
                <Editor
                  height="100%"
                  language="sql"
                  theme={resolvedTheme === 'dark' ? 'vs-dark' : 'light'}
                  value={sql}
                  onChange={(val) => setSql(val ?? '')}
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
                <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                  <ShieldCheck size={14} /> Read-only in-memory SQLite sandbox
                </span>

                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                  <Button
                    size="sm"
                    variant="outline"
                    fullWidth={false}
                    loading={running}
                    disabled={checking}
                    onClick={handleRunSql}
                  >
                    <Play size={14} /> Run SQL
                  </Button>
                  <Button
                    size="sm"
                    variant="primary"
                    fullWidth={false}
                    loading={checking}
                    disabled={running}
                    onClick={handleCheckAnswer}
                  >
                    <CheckCircle2 size={14} /> Check Answer
                  </Button>
                </div>
              </div>

              <div className="dsa-console-body" style={{ maxHeight: '420px', flex: 1 }}>
                {checkVerdict && (
                  <div className={`sql-verdict-banner ${checkVerdict.passed ? 'is-pass' : 'is-fail'}`} role="status">
                    {checkVerdict.passed ? (
                      <CheckCircle2 size={17} style={{ flexShrink: 0, marginTop: '1px' }} />
                    ) : (
                      <XCircle size={17} style={{ flexShrink: 0, marginTop: '1px' }} />
                    )}
                    <div>
                      <strong>{checkVerdict.passed ? 'Accepted' : 'Incorrect Output'}:</strong>{' '}
                      {checkVerdict.feedback}
                    </div>
                  </div>
                )}

                {queryError && (
                  <div className="sql-verdict-banner is-fail" role="alert">
                    <XCircle size={17} style={{ flexShrink: 0, marginTop: '1px' }} />
                    <div>
                      <strong>SQL Error:</strong> {queryError}
                    </div>
                  </div>
                )}

                {runResult ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', fontWeight: 600 }}>
                      Returned {runResult.rowCount} row(s) in {runResult.durationMs} ms
                      {runResult.truncated ? ' (capped at 200 rows)' : ''}
                    </div>
                    <SqlResultsTable
                      columns={runResult.columns}
                      rows={runResult.rows}
                      rowValues={runResult.rowValues}
                    />
                  </div>
                ) : !queryError ? (
                  <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: '0.86rem' }}>
                    Run your SQL query to inspect live rows, or click Check Answer to validate against sample and hidden datasets.
                  </p>
                ) : null}
              </div>
            </section>
          </div>
        </>
      )}
    </WorkspaceShell>
  );
}
