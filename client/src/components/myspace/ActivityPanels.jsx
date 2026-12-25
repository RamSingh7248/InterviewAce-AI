import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  BookOpen,
  Bookmark,
  Brain,
  Code2,
  Database,
  ExternalLink,
  History,
  Loader2,
  Mic,
  Trash2
} from 'lucide-react';
import api from '../../services/api';
import { useToast } from '../../context/ToastContext';

const formatDateTime = (val) =>
  val
    ? new Date(val).toLocaleString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      })
    : '';

const formatDuration = (sec) => {
  const s = Math.max(0, Math.round(Number(sec) || 0));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${m}m ${String(rem).padStart(2, '0')}s`;
};

const verdictBadgeClass = (verdict = '') => {
  const v = String(verdict).toLowerCase();
  if (v.includes('accept') || v === 'solved') return 'ms-badge ms-badge-success';
  if (v.includes('wrong') || v.includes('error') || v.includes('timeout')) return 'ms-badge ms-badge-danger';
  return 'ms-badge ms-badge-warn';
};

/* ===========================
 * BOOKMARKS PANEL
 * =========================== */
export function BookmarksPanel({ onCountsChange }) {
  const { showToast } = useToast();
  const [filter, setFilter] = useState('all');
  const [data, setData] = useState({ dsa: [], aptitude: [], sql: [] });
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const res = await api.get('/my-space/bookmarks');
      setData(res.data?.data || { dsa: [], aptitude: [], sql: [] });
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Unable to load bookmarks.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleRemove = async (kind, slug) => {
    try {
      await api.delete(`/my-space/bookmarks/${kind}/${encodeURIComponent(slug)}`);
      showToast('Bookmark removed.', 'success');
      await load();
      onCountsChange?.();
    } catch (err) {
      showToast(err.response?.data?.message || 'Could not remove bookmark.', 'error');
    }
  };

  if (loading) {
    return (
      <div className="ms-empty">
        <Loader2 size={24} className="animate-spin" />
        <p>Loading your bookmarks...</p>
      </div>
    );
  }

  const total = data.dsa.length + data.aptitude.length + data.sql.length;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      <div className="ms-badge-row">
        {[
          { id: 'all', label: `All (${total})` },
          { id: 'dsa', label: `DSA (${data.dsa.length})` },
          { id: 'aptitude', label: `Aptitude (${data.aptitude.length})` },
          { id: 'sql', label: `Saved SQL (${data.sql.length})` }
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            className={`ms-tab${filter === tab.id ? ' is-active' : ''}`}
            onClick={() => setFilter(tab.id)}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {errorMsg && (
        <div className="ms-alert-error" role="alert">
          <AlertTriangle size={16} />
          <span>{errorMsg}</span>
        </div>
      )}

      {total === 0 ? (
        <div className="ms-empty">
          <Bookmark size={28} />
          <h3>No bookmarks or saved SQL queries yet</h3>
          <p>Bookmark problems in DSA Practice, Aptitude sections, or save queries in SQL Studio to revisit them here.</p>
          <div className="ms-btn-group">
            <Link to="/dsa" className="ms-icon-btn">Explore DSA</Link>
            <Link to="/sql" className="ms-icon-btn">Explore SQL</Link>
            <Link to="/aptitude/quantitative" className="ms-icon-btn">Explore Aptitude</Link>
          </div>
        </div>
      ) : (
        <>
          {(filter === 'all' || filter === 'dsa') && data.dsa.length > 0 && (
            <section className="ms-card">
              <h2 className="ms-card-title">DSA Bookmarks ({data.dsa.length})</h2>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {data.dsa.map((b) => (
                  <div key={b.slug} className="ms-entry-row">
                    <div className="ms-entry-main">
                      <div className="ms-badge-row">
                        <Link to={b.url} className="ms-entry-link">
                          {b.title}
                        </Link>
                        {b.difficulty && <span className="ms-badge">{b.difficulty}</span>}
                        <span className="ms-badge ms-badge-primary">{b.topic}</span>
                        {b.status === 'solved' && <span className="ms-badge ms-badge-success">Solved</span>}
                      </div>
                      <span className="ms-small">Updated {formatDateTime(b.updatedAt)}</span>
                    </div>
                    <div className="ms-btn-group">
                      <Link to={b.url} className="ms-icon-btn">
                        <ExternalLink size={13} /> Open
                      </Link>
                      <button
                        type="button"
                        className="ms-icon-btn is-danger"
                        onClick={() => handleRemove('dsa', b.slug)}
                      >
                        <Trash2 size={13} /> Remove
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {(filter === 'all' || filter === 'aptitude') && data.aptitude.length > 0 && (
            <section className="ms-card">
              <h2 className="ms-card-title">Aptitude Bookmarks ({data.aptitude.length})</h2>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {data.aptitude.map((b) => (
                  <div key={b.slug} className="ms-entry-row">
                    <div className="ms-entry-main">
                      <div className="ms-badge-row">
                        <span className="ms-badge ms-badge-primary" style={{ textTransform: 'capitalize' }}>
                          {b.section}
                        </span>
                        <span className="ms-badge">{b.topic}</span>
                        {b.difficulty && <span className="ms-badge">{b.difficulty}</span>}
                        {b.status === 'solved' && <span className="ms-badge ms-badge-success">Solved</span>}
                      </div>
                      <Link to={b.url} className="ms-entry-link">
                        {b.title}
                      </Link>
                    </div>
                    <div className="ms-btn-group">
                      <Link to={b.url} className="ms-icon-btn">
                        <ExternalLink size={13} /> Practice
                      </Link>
                      <button
                        type="button"
                        className="ms-icon-btn is-danger"
                        onClick={() => handleRemove('aptitude', b.slug)}
                      >
                        <Trash2 size={13} /> Remove
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {(filter === 'all' || filter === 'sql') && data.sql.length > 0 && (
            <section className="ms-card">
              <h2 className="ms-card-title">Saved SQL Queries ({data.sql.length})</h2>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {data.sql.map((q) => (
                  <div key={`${q.slug}-${q.queryId}`} className="ms-entry-row">
                    <div className="ms-entry-main">
                      <div className="ms-badge-row">
                        <Link to={q.url} className="ms-entry-link">
                          {q.title} — {q.label}
                        </Link>
                        <span className="ms-badge ms-badge-primary">{q.topic}</span>
                      </div>
                      <pre className="ms-sql-preview">{q.sql}</pre>
                    </div>
                    <Link to={q.url} className="ms-icon-btn">
                      <ExternalLink size={13} /> Manage in SQL Studio
                    </Link>
                  </div>
                ))}
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
}

/* ===========================
 * SUBMISSION HISTORY PANEL
 * =========================== */
export function SubmissionsPanel() {
  const [filter, setFilter] = useState('all');
  const [data, setData] = useState({ dsa: [], sql: [], aptitude: [] });
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    api
      .get('/my-space/submissions')
      .then((res) => {
        if (active) setData(res.data?.data || { dsa: [], sql: [], aptitude: [] });
      })
      .catch((err) => {
        if (active) setErrorMsg(err.response?.data?.message || 'Unable to load submission history.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return (
      <div className="ms-empty">
        <Loader2 size={24} className="animate-spin" />
        <p>Loading submission history...</p>
      </div>
    );
  }

  const total = data.dsa.length + data.sql.length + data.aptitude.length;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      <div className="ms-badge-row">
        {[
          { id: 'all', label: `All (${total})` },
          { id: 'dsa', label: `DSA (${data.dsa.length})` },
          { id: 'sql', label: `SQL (${data.sql.length})` },
          { id: 'aptitude', label: `Aptitude (${data.aptitude.length})` }
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            className={`ms-tab${filter === tab.id ? ' is-active' : ''}`}
            onClick={() => setFilter(tab.id)}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {errorMsg && (
        <div className="ms-alert-error" role="alert">
          <AlertTriangle size={16} />
          <span>{errorMsg}</span>
        </div>
      )}

      {total === 0 ? (
        <div className="ms-empty">
          <History size={28} />
          <h3>No submissions recorded yet</h3>
          <p>Submit a DSA solution, check an SQL query, or finish an Aptitude mock test to track your attempts here.</p>
        </div>
      ) : (
        <>
          {(filter === 'all' || filter === 'dsa') && data.dsa.length > 0 && (
            <section className="ms-card">
              <h2 className="ms-card-title">DSA Submissions ({data.dsa.length})</h2>
              <div className="ms-table-wrap">
                <table className="ms-table">
                  <thead>
                    <tr>
                      <th>Problem</th>
                      <th>Language</th>
                      <th>Verdict</th>
                      <th>Tests</th>
                      <th>Runtime</th>
                      <th>Submitted</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.dsa.map((s) => (
                      <tr key={s.id}>
                        <td>
                          <Link to={`/dsa/${s.problemSlug}`} className="ms-entry-link">
                            {s.problemTitle}
                          </Link>
                        </td>
                        <td>
                          <span className="ms-badge">{s.language}</span>
                        </td>
                        <td>
                          <span className={verdictBadgeClass(s.verdict)}>{s.verdict}</span>
                        </td>
                        <td>
                          {s.testsPassed ?? '-'}/{s.totalTests ?? '-'}
                        </td>
                        <td>{typeof s.runtimeMs === 'number' ? `${s.runtimeMs} ms` : '-'}</td>
                        <td className="ms-small">{formatDateTime(s.createdAt)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {(filter === 'all' || filter === 'sql') && data.sql.length > 0 && (
            <section className="ms-card">
              <h2 className="ms-card-title">SQL Progress ({data.sql.length})</h2>
              <div className="ms-table-wrap">
                <table className="ms-table">
                  <thead>
                    <tr>
                      <th>Question</th>
                      <th>Topic</th>
                      <th>Status</th>
                      <th>Saved Queries</th>
                      <th>Last Checked</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.sql.map((r) => (
                      <tr key={r.slug}>
                        <td>
                          <Link to={`/sql/${r.slug}`} className="ms-entry-link">
                            {r.title}
                          </Link>
                        </td>
                        <td>
                          <span className="ms-badge ms-badge-primary">{r.topic}</span>
                        </td>
                        <td>
                          <span className={verdictBadgeClass(r.status)} style={{ textTransform: 'capitalize' }}>
                            {r.status}
                          </span>
                        </td>
                        <td>{r.savedCount}</td>
                        <td className="ms-small">{formatDateTime(r.updatedAt)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {(filter === 'all' || filter === 'aptitude') && data.aptitude.length > 0 && (
            <section className="ms-card">
              <h2 className="ms-card-title">Aptitude Mock Attempts ({data.aptitude.length})</h2>
              <div className="ms-table-wrap">
                <table className="ms-table">
                  <thead>
                    <tr>
                      <th>Section</th>
                      <th>Topic Filter</th>
                      <th>Score</th>
                      <th>Accuracy</th>
                      <th>Duration</th>
                      <th>Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.aptitude.map((a) => (
                      <tr key={a.id}>
                        <td>
                          <Link to={`/aptitude/${a.section}?tab=analytics`} className="ms-entry-link" style={{ textTransform: 'capitalize' }}>
                            {a.section}
                          </Link>
                        </td>
                        <td>{a.topicFilter}</td>
                        <td>
                          {a.score}/{a.totalQuestions}
                        </td>
                        <td>
                          <span className={a.accuracy >= 70 ? 'ms-badge ms-badge-success' : 'ms-badge ms-badge-warn'}>
                            {a.accuracy}%
                          </span>
                        </td>
                        <td>{formatDuration(a.elapsedSeconds)}</td>
                        <td className="ms-small">{formatDateTime(a.createdAt)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
}

/* ===========================
 * LEARNING HISTORY PANEL
 * =========================== */
const KIND_ICON = {
  interview: Mic,
  dsa: Code2,
  sql: Database,
  aptitude: Brain,
  prep_hub: BookOpen
};

export function LearningHistoryPanel() {
  const [filter, setFilter] = useState('all');
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    api
      .get('/my-space/learning-history')
      .then((res) => {
        if (active) setEvents(res.data?.data?.events || []);
      })
      .catch((err) => {
        if (active) setErrorMsg(err.response?.data?.message || 'Unable to load learning history.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return (
      <div className="ms-empty">
        <Loader2 size={24} className="animate-spin" />
        <p>Loading learning history...</p>
      </div>
    );
  }

  const filtered = filter === 'all' ? events : events.filter((ev) => ev.kind === filter);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      <div className="ms-badge-row">
        {[
          { id: 'all', label: `All (${events.length})` },
          { id: 'interview', label: 'Interviews' },
          { id: 'dsa', label: 'DSA' },
          { id: 'sql', label: 'SQL' },
          { id: 'aptitude', label: 'Aptitude' },
          { id: 'prep_hub', label: 'Prep Hub' }
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            className={`ms-tab${filter === tab.id ? ' is-active' : ''}`}
            onClick={() => setFilter(tab.id)}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {errorMsg && (
        <div className="ms-alert-error" role="alert">
          <AlertTriangle size={16} />
          <span>{errorMsg}</span>
        </div>
      )}

      {filtered.length === 0 ? (
        <div className="ms-empty">
          <History size={28} />
          <h3>No matching learning events</h3>
          <p>Complete mock interviews, solve DSA/SQL problems, finish aptitude mocks, or check off Prep Hub topics to build your timeline.</p>
        </div>
      ) : (
        <div className="ms-timeline">
          {filtered.map((ev) => {
            const Icon = KIND_ICON[ev.kind] || History;
            return (
              <Link key={ev.id} to={ev.url} className="ms-timeline-item">
                <div className="ms-timeline-left">
                  <span className="ms-timeline-icon">
                    <Icon size={16} aria-hidden="true" />
                  </span>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontWeight: 700, fontSize: '0.94rem', color: 'var(--text-primary)' }}>
                      {ev.title}
                    </div>
                    <div className="ms-small">{ev.subtitle}</div>
                  </div>
                </div>
                <span className="ms-small">{formatDateTime(ev.timestamp)}</span>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
