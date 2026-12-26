import React, { useState, useEffect, useCallback } from 'react';
import {
  AlertTriangle,
  ChevronDown,
  HelpCircle,
  Loader2,
  MessageSquare,
  Search,
  Send,
  Sparkles,
  Trash2
} from 'lucide-react';
import api from '../services/api';
import { useToast } from '../context/ToastContext';
import WorkspaceShell from '../components/WorkspaceShell';
import Button from '../components/ui/Button';
import '../styles/dsa.css';
import '../styles/myspace.css';
import '../styles/settings.css';

const FAQ_ITEMS = [
  {
    category: 'Code Execution',
    q: 'How does Run Code work in DSA Practice and CodeSpace / Online IDE?',
    a: 'All code runs in an isolated remote sandbox (currently Codapi Remote Sandbox) — never on your machine or the InterviewAce backend server. If the remote sandbox is temporarily busy or rate-limited, draft saving, notes, bookmarks, and self-verified Solved tracking keep working normally.'
  },
  {
    category: 'SQL Practice',
    q: 'How are SQL queries evaluated safely?',
    a: 'SQL Studio runs your queries inside a read-only in-memory SQLite sandbox populated with clean sample tables. Destructive statements (DROP, DELETE, UPDATE, ATTACH) are blocked automatically.'
  },
  {
    category: 'AI Mock Interview',
    q: 'Are mock interview scores and feedback real?',
    a: 'Yes. Evaluations are generated live by Google Gemini when you submit an answer. If the AI service fails or times out, InterviewAce clearly alerts you instead of fabricating fake scores.'
  },
  {
    category: 'Gamification',
    q: 'How are XP points, streaks, and leaderboard rankings calculated?',
    a: 'XP is computed strictly from completed DB activity: DSA problems solved (Easy +20, Medium +40, Hard +70), SQL solved (+25), Mock Interviews (+50, +20 bonus >=75%), Aptitude mocks (+30, +15 bonus >=80%), Prep Hub topics (+15), Community posts (+20), Planner tasks (+10), and Blogs read (+10). You can hide yourself from the leaderboard anytime in Settings -> Privacy Controls.'
  },
  {
    category: 'Privacy & Security',
    q: 'Can other users see my email address, private notes, or saved snippets?',
    a: 'No. Your email address is never exposed on Community profiles or the Gamification leaderboard. Notes, Saved Lists, CodeSpace snippets, Bookmarks, and Support Tickets are strictly scoped to your authenticated account.'
  },
  {
    category: 'Account',
    q: 'How do I update my target role or change my password?',
    a: 'Go to Profile to edit your personal details, target job role, difficulty, subjects, and resume context. Go to Settings to upload a profile photo, configure notifications/privacy, change your password, or switch themes.'
  }
];

const CATEGORIES = [
  'General',
  'Technical Bug',
  'Account & Auth',
  'DSA / SQL Runner',
  'AI Mock Interview',
  'Feature Request'
];
const PRIORITIES = ['Low', 'Medium', 'High'];

const STATUS_LABEL = { open: 'Open', in_review: 'In Review', resolved: 'Resolved' };

export default function HelpSupportPage() {
  const { showToast } = useToast();
  const [faqQuery, setFaqQuery] = useState('');
  const [openFaqIdx, setOpenFaqIdx] = useState(0);

  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  const [subject, setSubject] = useState('');
  const [category, setCategory] = useState('General');
  const [priority, setPriority] = useState('Medium');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);

  const loadTickets = useCallback(async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const res = await api.get('/support/tickets');
      setTickets(res.data?.data?.tickets || []);
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Unable to load support requests.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadTickets();
  }, [loadTickets]);

  const filteredFaqs = FAQ_ITEMS.filter((item) =>
    `${item.category} ${item.q} ${item.a}`.toLowerCase().includes(faqQuery.trim().toLowerCase())
  );

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (subject.trim().length < 4) {
      showToast('Please enter a subject of at least 4 characters.', 'error');
      return;
    }
    if (message.trim().length < 15) {
      showToast('Please describe your issue in at least 15 characters.', 'error');
      return;
    }
    setSubmitting(true);
    try {
      await api.post('/support/tickets', {
        subject: subject.trim(),
        category,
        priority,
        message: message.trim()
      });
      setSubject('');
      setMessage('');
      setCategory('General');
      setPriority('Medium');
      showToast('Support request submitted.', 'success');
      await loadTickets();
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to submit support request.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id) => {
    try {
      await api.delete(`/support/tickets/${id}`);
      setConfirmDeleteId(null);
      showToast('Support request withdrawn.', 'success');
      await loadTickets();
    } catch (err) {
      showToast(err.response?.data?.message || 'Could not withdraw request.', 'error');
    }
  };

  return (
    <WorkspaceShell mainClassName="dsa-main" searchInputId="support-nav-search">
      <div className="dsa-container">
        <section className="ms-hero">
          <div className="ms-hero-copy">
            <span className="dsa-eyebrow">
              <Sparkles size={13} /> Help Center
            </span>
            <h1>Help &amp; Support</h1>
            <p>
              Search quick answers to common InterviewAce AI questions or submit a private support request directly to
              your tracked ticket queue.
            </p>
          </div>
        </section>

        <div className="set-grid">
          <section className="set-card">
            <h2>
              <HelpCircle size={18} style={{ color: 'var(--primary)' }} /> Frequently Asked Questions
            </h2>
            <div className="ms-search-wrap" style={{ flex: 'none' }}>
              <Search size={15} aria-hidden="true" />
              <input
                id="faq-search-input"
                name="faqSearch"
                className="ms-input"
                value={faqQuery}
                onChange={(e) => setFaqQuery(e.target.value)}
                placeholder="Search FAQ topics..."
                aria-label="Search frequently asked questions"
              />
            </div>

            {filteredFaqs.length === 0 ? (
              <p className="ms-muted" style={{ margin: 0 }}>
                No matching FAQ items. Try another keyword or submit a support ticket.
              </p>
            ) : (
              <div className="faq-list">
                {filteredFaqs.map((item, idx) => {
                  const isOpen = openFaqIdx === idx;
                  return (
                    <div key={item.q} className="faq-item">
                      <button
                        type="button"
                        className="faq-trigger"
                        aria-expanded={isOpen}
                        onClick={() => setOpenFaqIdx(isOpen ? -1 : idx)}
                      >
                        <span>
                          <span className="ms-badge ms-badge-primary" style={{ marginRight: '8px' }}>
                            {item.category}
                          </span>
                          {item.q}
                        </span>
                        <ChevronDown
                          size={16}
                          style={{
                            transform: isOpen ? 'rotate(180deg)' : 'rotate(0deg)',
                            transition: 'transform 0.15s ease',
                            flexShrink: 0
                          }}
                        />
                      </button>
                      {isOpen && <div className="faq-answer">{item.a}</div>}
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          <section className="set-card">
            <h2>
              <MessageSquare size={18} style={{ color: '#10b981' }} /> Submit a Support Request
            </h2>
            <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div className="ms-field">
                <label htmlFor="support-subject">Subject</label>
                <input
                  id="support-subject"
                  name="supportSubject"
                  className="ms-input"
                  maxLength={120}
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="Brief summary of your question or issue"
                  required
                />
              </div>
              <div className="ms-form-row">
                <div className="ms-field">
                  <label htmlFor="support-category">Category</label>
                  <select
                    id="support-category"
                    name="supportCategory"
                    className="ms-select"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="ms-field">
                  <label htmlFor="support-priority">Priority</label>
                  <select
                    id="support-priority"
                    name="supportPriority"
                    className="ms-select"
                    value={priority}
                    onChange={(e) => setPriority(e.target.value)}
                  >
                    {PRIORITIES.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="ms-field">
                <label htmlFor="support-message">Details</label>
                <textarea
                  id="support-message"
                  name="supportMessage"
                  className="ms-textarea"
                  maxLength={3000}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Describe what happened, steps to reproduce, or what you'd like help with..."
                  required
                />
              </div>
              <div>
                <Button
                  type="submit"
                  variant="primary"
                  size="sm"
                  fullWidth={false}
                  icon={<Send size={14} />}
                  loading={submitting}
                >
                  {submitting ? 'Submitting...' : 'Submit Ticket'}
                </Button>
              </div>
            </form>
          </section>
        </div>

        <section className="set-card">
          <h2>My Support Requests ({tickets.length})</h2>
          {errorMsg && (
            <div className="ms-alert-error" role="alert">
              <AlertTriangle size={16} />
              <span>{errorMsg}</span>
            </div>
          )}
          {loading ? (
            <div className="ms-empty">
              <Loader2 size={22} className="animate-spin" />
              <p>Loading your tickets...</p>
            </div>
          ) : tickets.length === 0 ? (
            <p className="ms-muted" style={{ margin: 0 }}>
              You haven&apos;t submitted any support requests yet.
            </p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {tickets.map((t) => (
                <div key={t.id} className="ms-entry-row">
                  <div className="ms-entry-main">
                    <div className="ms-badge-row">
                      <strong style={{ color: 'var(--text-primary)' }}>{t.subject}</strong>
                      <span className="ms-badge ms-badge-primary">{t.category}</span>
                      <span className="ms-badge">{t.priority}</span>
                      <span
                        className={`ms-badge ${
                          t.status === 'resolved' ? 'ms-badge-success' : 'ms-badge-warn'
                        }`}
                      >
                        {STATUS_LABEL[t.status] || t.status}
                      </span>
                    </div>
                    <p className="ms-note-body" style={{ fontSize: '0.84rem' }}>
                      {t.message}
                    </p>
                    <span className="ms-small">
                      Submitted{' '}
                      {new Date(t.createdAt).toLocaleString('en-US', {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit'
                      })}
                    </span>
                  </div>
                  <div className="ms-btn-group">
                    {confirmDeleteId === t.id ? (
                      <>
                        <button
                          type="button"
                          className="ms-icon-btn is-danger"
                          onClick={() => handleDelete(t.id)}
                        >
                          Confirm Withdraw
                        </button>
                        <button
                          type="button"
                          className="ms-icon-btn"
                          onClick={() => setConfirmDeleteId(null)}
                        >
                          Cancel
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        className="ms-icon-btn is-danger"
                        onClick={() => setConfirmDeleteId(t.id)}
                      >
                        <Trash2 size={13} /> Withdraw
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </WorkspaceShell>
  );
}
