import React, { useState, useEffect, useCallback } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ArrowBigUp,
  Briefcase,
  Flag,
  Flame,
  Loader2,
  MessageSquare,
  Plus,
  RotateCcw,
  Search,
  Sparkles,
  Trophy,
  UserRound,
  Users,
  X
} from 'lucide-react';
import api from '../services/api';
import { useToast } from '../context/ToastContext';
import WorkspaceShell from '../components/WorkspaceShell';
import Button from '../components/ui/Button';
import '../styles/dsa.css';
import '../styles/aptitude.css';
import '../styles/community.css';

const TYPE_OPTIONS = [
  { id: 'all', label: 'All Posts', icon: Users },
  { id: 'discussion', label: 'Discussions', icon: MessageSquare },
  { id: 'interview_experience', label: 'Interview Experiences', icon: Briefcase },
  { id: 'success_story', label: 'Success Stories', icon: Trophy }
];

const TYPE_BADGE = {
  discussion: { label: 'Discussion', cls: 'com-type-badge com-type-discussion' },
  interview_experience: { label: 'Interview Experience', cls: 'com-type-badge com-type-experience' },
  success_story: { label: 'Success Story', cls: 'com-type-badge com-type-story' }
};

const OUTCOME_BADGE = {
  Offer: 'com-type-badge com-outcome-offer',
  Rejected: 'com-type-badge com-outcome-rejected',
  Pending: 'com-type-badge com-outcome-pending',
  Withdrew: 'com-type-badge com-outcome-pending'
};

const initials = (name = '') =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('') || 'IA';

const timeAgo = (dateVal) => {
  const diffSec = Math.max(0, Math.floor((Date.now() - new Date(dateVal).getTime()) / 1000));
  if (diffSec < 60) return 'just now';
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
  return new Date(dateVal).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
};

export default function CommunityPage({ defaultType = 'all' }) {
  const [searchParams, setSearchParams] = useSearchParams();
  const { showToast } = useToast();

  const [activeType, setActiveType] = useState(searchParams.get('type') || defaultType);
  const [sort, setSort] = useState(searchParams.get('sort') || 'recent');
  const [searchInput, setSearchInput] = useState(searchParams.get('search') || '');
  const [debouncedSearch, setDebouncedSearch] = useState(searchParams.get('search') || '');
  const [outcomeFilter, setOutcomeFilter] = useState(searchParams.get('outcome') || '');
  const [difficultyFilter, setDifficultyFilter] = useState(searchParams.get('difficulty') || '');
  const [page, setPage] = useState(1);

  const [posts, setPosts] = useState([]);
  const [stats, setStats] = useState({ totalPosts: 0, experiencesCount: 0, successStoriesCount: 0, companies: [] });
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  // Create Post Modal
  const [showCreate, setShowCreate] = useState(false);
  const [formType, setFormType] = useState(defaultType === 'interview_experience' ? 'interview_experience' : 'discussion');
  const [formTitle, setFormTitle] = useState('');
  const [formContent, setFormContent] = useState('');
  const [formCompany, setFormCompany] = useState('');
  const [formRole, setFormRole] = useState('');
  const [formDifficulty, setFormDifficulty] = useState('Medium');
  const [formOutcome, setFormOutcome] = useState('Offer');
  const [formRounds, setFormRounds] = useState('4');
  const [formTags, setFormTags] = useState('');
  const [creating, setCreating] = useState(false);

  // Report Modal
  const [reportTarget, setReportTarget] = useState(null);
  const [reportReason, setReportReason] = useState('spam');
  const [reportDetails, setReportDetails] = useState('');
  const [reporting, setReporting] = useState(false);

  // Public Profile Modal
  const [profileModal, setProfileModal] = useState(null);
  const [loadingProfile, setLoadingProfile] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(searchInput), 220);
    return () => clearTimeout(t);
  }, [searchInput]);

  useEffect(() => {
    const next = new URLSearchParams();
    if (activeType !== defaultType) next.set('type', activeType);
    if (sort !== 'recent') next.set('sort', sort);
    if (debouncedSearch.trim()) next.set('search', debouncedSearch.trim());
    if (outcomeFilter) next.set('outcome', outcomeFilter);
    if (difficultyFilter) next.set('difficulty', difficultyFilter);
    setSearchParams(next, { replace: true });
  }, [activeType, defaultType, sort, debouncedSearch, outcomeFilter, difficultyFilter, setSearchParams]);

  const fetchPosts = useCallback(async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const params = { type: activeType, sort, page, limit: 12 };
      if (debouncedSearch.trim()) params.search = debouncedSearch.trim();
      if (outcomeFilter) params.outcome = outcomeFilter;
      if (difficultyFilter) params.difficulty = difficultyFilter;
      const res = await api.get('/community/posts', { params });
      if (res.data?.status === 'success') {
        setPosts(res.data.data.posts || []);
        setPagination(res.data.data.pagination || { page: 1, totalPages: 1, total: 0 });
        setStats(res.data.data.stats || { totalPosts: 0, experiencesCount: 0, successStoriesCount: 0, companies: [] });
      }
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Unable to load community posts.');
    } finally {
      setLoading(false);
    }
  }, [activeType, sort, page, debouncedSearch, outcomeFilter, difficultyFilter]);

  useEffect(() => {
    fetchPosts();
  }, [fetchPosts]);

  const handleUpvote = async (postId) => {
    try {
      const res = await api.post(`/community/posts/${postId}/upvote`);
      if (res.data?.status === 'success') {
        setPosts((prev) =>
          prev.map((p) =>
            p.id === postId
              ? { ...p, upvoteCount: res.data.data.upvoteCount, hasUpvoted: res.data.data.hasUpvoted }
              : p
          )
        );
      }
    } catch (err) {
      showToast(err.response?.data?.message || 'Could not update upvote.', 'error');
    }
  };

  const handleCreatePost = async (e) => {
    e.preventDefault();
    setCreating(true);
    try {
      const payload = {
        type: formType,
        title: formTitle.trim(),
        content: formContent.trim(),
        company: formCompany.trim(),
        role: formRole.trim(),
        difficulty: formType === 'interview_experience' ? formDifficulty : '',
        outcome: formType === 'interview_experience' ? formOutcome : '',
        roundsCount: formType === 'interview_experience' && formRounds ? Number(formRounds) : null,
        tags: formTags
      };
      const res = await api.post('/community/posts', payload);
      if (res.data?.status === 'success') {
        showToast('Published to community feed.', 'success');
        setShowCreate(false);
        setFormTitle('');
        setFormContent('');
        setFormCompany('');
        setFormRole('');
        setFormTags('');
        setPage(1);
        fetchPosts();
      }
    } catch (err) {
      showToast(err.response?.data?.message || 'Could not publish post.', 'error');
    } finally {
      setCreating(false);
    }
  };

  const handleSubmitReport = async (e) => {
    e.preventDefault();
    if (!reportTarget) return;
    setReporting(true);
    try {
      const res = await api.post('/community/reports', {
        targetType: 'post',
        targetId: reportTarget.id,
        reason: reportReason,
        details: reportDetails.trim()
      });
      if (res.data?.status === 'success') {
        setPosts((prev) => prev.map((p) => (p.id === reportTarget.id ? { ...p, hasReported: true } : p)));
        showToast('Report submitted for moderation review.', 'success');
        setReportTarget(null);
        setReportDetails('');
      }
    } catch (err) {
      showToast(err.response?.data?.message || 'Could not submit report.', 'error');
    } finally {
      setReporting(false);
    }
  };

  const openAuthorProfile = async (userId) => {
    if (!userId) return;
    setLoadingProfile(true);
    setProfileModal({ loading: true });
    try {
      const res = await api.get(`/community/users/${userId}`);
      if (res.data?.status === 'success') {
        setProfileModal(res.data.data);
      }
    } catch (err) {
      setProfileModal(null);
      showToast(err.response?.data?.message || 'Could not load profile.', 'error');
    } finally {
      setLoadingProfile(false);
    }
  };

  const resetFilters = () => {
    setSearchInput('');
    setDebouncedSearch('');
    setOutcomeFilter('');
    setDifficultyFilter('');
    setSort('recent');
    setPage(1);
  };

  const isExperienceView = defaultType === 'interview_experience';
  const hasFilters = Boolean(debouncedSearch.trim() || outcomeFilter || difficultyFilter || sort !== 'recent');

  return (
    <WorkspaceShell mainClassName="dsa-main" searchInputId="community-nav-search">
      <div className="dsa-container">
        {/* Hero */}
        <section className="dsa-hero">
          <div className="dsa-hero-copy">
            <span className="dsa-eyebrow">
              {isExperienceView ? <Briefcase size={14} /> : <Users size={14} />}
              {isExperienceView ? 'Candidate Stories' : 'Peer Community'}
            </span>
            <h1>{isExperienceView ? 'Interview Experiences' : 'Community & Discussions'}</h1>
            <p>
              {isExperienceView
                ? 'Browse real interview breakdowns, round details, difficulty, and outcomes shared by authenticated InterviewAce candidates.'
                : 'Share interview experiences, celebrate offers, ask preparation questions, and discuss solutions with peers.'}
            </p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginTop: '14px' }}>
              <Button
                variant="primary"
                size="sm"
                fullWidth={false}
                onClick={() => {
                  setFormType(isExperienceView ? 'interview_experience' : 'discussion');
                  setShowCreate(true);
                }}
              >
                <Plus size={15} /> {isExperienceView ? 'Share Experience' : 'Create Post'}
              </Button>
              <Link
                to={isExperienceView ? '/community' : '/interview-experiences'}
                className="apt-section-pill"
              >
                {isExperienceView ? <Users size={14} /> : <Briefcase size={14} />}
                {isExperienceView ? 'All Community Posts' : 'Interview Experiences'}
              </Link>
            </div>
          </div>

          <div className="apt-metrics-grid" style={{ flex: '0 1 390px', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))' }}>
            <div className="apt-metric-card">
              <small>Posts</small>
              <strong>{stats.totalPosts}</strong>
              <span>Live feed</span>
            </div>
            <div className="apt-metric-card">
              <small>Experiences</small>
              <strong>{stats.experiencesCount}</strong>
              <span>Real rounds</span>
            </div>
            <div className="apt-metric-card">
              <small>Stories</small>
              <strong>{stats.successStoriesCount}</strong>
              <span>Offers & wins</span>
            </div>
          </div>
        </section>

        {/* Category Tabs */}
        <div className="apt-mode-tabs" role="tablist" aria-label="Community feed filters">
          {TYPE_OPTIONS.map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={activeType === t.id}
                className={`apt-mode-tab ${activeType === t.id ? 'is-active' : ''}`}
                onClick={() => {
                  setActiveType(t.id);
                  setPage(1);
                }}
              >
                <Icon size={15} /> {t.label}
              </button>
            );
          })}
        </div>

        {/* Search & Filter Toolbar */}
        <section className="com-toolbar" aria-label="Filter community posts">
          <div className="dsa-search-field">
            <Search size={16} style={{ color: 'var(--text-muted)' }} />
            <input
              id="community-search"
              name="communitySearch"
              aria-label="Search posts, companies, roles, or tags"
              type="text"
              value={searchInput}
              onChange={(e) => {
                setSearchInput(e.target.value);
                setPage(1);
              }}
              placeholder="Search title, company, role, or tag..."
            />
          </div>

          <select
            id="community-sort"
            name="communitySort"
            aria-label="Sort posts"
            className="dsa-select"
            value={sort}
            onChange={(e) => {
              setSort(e.target.value);
              setPage(1);
            }}
          >
            <option value="recent">Recent Posts</option>
            <option value="trending">Trending</option>
          </select>

          <select
            id="community-difficulty"
            name="communityDifficulty"
            aria-label="Filter by difficulty"
            className="dsa-select"
            value={difficultyFilter}
            onChange={(e) => {
              setDifficultyFilter(e.target.value);
              setPage(1);
            }}
          >
            <option value="">All Difficulties</option>
            <option value="Easy">Easy</option>
            <option value="Medium">Medium</option>
            <option value="Hard">Hard</option>
          </select>

          <select
            id="community-outcome"
            name="communityOutcome"
            aria-label="Filter by outcome"
            className="dsa-select"
            value={outcomeFilter}
            onChange={(e) => {
              setOutcomeFilter(e.target.value);
              setPage(1);
            }}
          >
            <option value="">All Outcomes</option>
            <option value="Offer">Offer</option>
            <option value="Pending">Pending</option>
            <option value="Rejected">Rejected</option>
            <option value="Withdrew">Withdrew</option>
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

        {/* Feed */}
        {loading ? (
          <div className="dsa-section-card" style={{ alignItems: 'center', padding: '56px 20px' }}>
            <Loader2 size={24} className="animate-spin" style={{ color: 'var(--primary)' }} />
            <span style={{ color: 'var(--text-secondary)' }}>Loading community feed...</span>
          </div>
        ) : posts.length === 0 ? (
          <div className="dsa-section-card" style={{ alignItems: 'center', padding: '56px 20px', textAlign: 'center' }}>
            <Sparkles size={26} style={{ color: 'var(--primary)' }} />
            <strong style={{ color: 'var(--text-primary)', fontSize: '1.05rem' }}>
              {hasFilters ? 'No posts match your filters' : 'No community posts yet'}
            </strong>
            <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.88rem', maxWidth: '420px' }}>
              {hasFilters
                ? 'Try clearing your search or switching post categories.'
                : 'Be the first member to share an interview experience, success story, or technical question.'}
            </p>
            <Button
              variant="primary"
              size="sm"
              fullWidth={false}
              onClick={() => {
                setFormType(isExperienceView ? 'interview_experience' : 'discussion');
                setShowCreate(true);
              }}
            >
              <Plus size={14} /> Create First Post
            </Button>
          </div>
        ) : (
          <div className="com-feed-list">
            {posts.map((post) => {
              const badge = TYPE_BADGE[post.type] || TYPE_BADGE.discussion;
              return (
                <article key={post.id} className="com-post-card">
                  <div className="com-post-meta-row">
                    <div className="dsa-tag-row">
                      <span className={badge.cls}>{badge.label}</span>
                      {post.company && <span className="dsa-mini-tag">{post.company}</span>}
                      {post.role && <span className="dsa-mini-tag">{post.role}</span>}
                      {post.difficulty && <span className="dsa-mini-tag">{post.difficulty}</span>}
                      {post.outcome && (
                        <span className={OUTCOME_BADGE[post.outcome] || 'dsa-mini-tag'}>{post.outcome}</span>
                      )}
                      {post.moderationStatus === 'flagged' && (
                        <span className="dsa-runner-pill is-offline">Under Review</span>
                      )}
                    </div>
                    <span style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                      {timeAgo(post.createdAt)}
                    </span>
                  </div>

                  <Link to={`/community/posts/${post.id}`} className="com-post-title-link">
                    {post.title}
                  </Link>

                  <p className="com-post-excerpt">{post.content}</p>

                  {post.tags?.length > 0 && (
                    <div className="dsa-tag-row">
                      {post.tags.map((t) => (
                        <button
                          key={t}
                          type="button"
                          className="dsa-mini-tag"
                          style={{ cursor: 'pointer' }}
                          onClick={() => {
                            setSearchInput(t);
                            setPage(1);
                          }}
                        >
                          #{t}
                        </button>
                      ))}
                    </div>
                  )}

                  <div className="com-post-footer">
                    <button
                      type="button"
                      className="com-author-btn"
                      onClick={() => openAuthorProfile(post.author?.id)}
                    >
                      <span className="com-avatar">{initials(post.author?.name)}</span>
                      <span>{post.author?.name}</span>
                      {post.author?.targetRole && (
                        <span style={{ fontSize: '0.74rem', color: 'var(--text-muted)', fontWeight: 500 }}>
                          • {post.author.targetRole}
                        </span>
                      )}
                    </button>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                      <button
                        type="button"
                        className={`com-action-btn ${post.hasUpvoted ? 'is-active' : ''}`}
                        onClick={() => handleUpvote(post.id)}
                        aria-label={`Upvote ${post.title}`}
                      >
                        <ArrowBigUp size={16} /> {post.upvoteCount}
                      </button>
                      <Link
                        to={`/community/posts/${post.id}`}
                        className="com-action-btn"
                        style={{ textDecoration: 'none' }}
                      >
                        <MessageSquare size={14} /> {post.commentCount}
                      </Link>
                      <button
                        type="button"
                        className="com-action-btn is-danger"
                        disabled={post.hasReported}
                        onClick={() => {
                          setReportTarget(post);
                          setReportReason('spam');
                          setReportDetails('');
                        }}
                        aria-label="Report post"
                      >
                        <Flag size={13} /> {post.hasReported ? 'Reported' : 'Report'}
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {pagination.totalPages > 1 && (
          <div className="dsa-section-card" style={{ padding: '12px 16px' }}>
            <div className="dsa-pagination" style={{ border: 'none', padding: 0, background: 'transparent' }}>
              <span style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                Page {pagination.page} of {pagination.totalPages} ({pagination.total} posts)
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
      </div>

      {/* Create Post Modal */}
      {showCreate && (
        <div className="com-modal-backdrop" role="dialog" aria-modal="true" aria-label="Create community post">
          <div className="com-modal-card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h2 style={{ margin: 0, fontSize: '1.2rem', color: 'var(--text-primary)' }}>
                {formType === 'interview_experience' ? 'Share Interview Experience' : formType === 'success_story' ? 'Share Success Story' : 'Create Community Post'}
              </h2>
              <button
                type="button"
                aria-label="Close modal"
                onClick={() => setShowCreate(false)}
                style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleCreatePost} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div className="apt-field">
                <label htmlFor="post-type">Category</label>
                <select
                  id="post-type"
                  className="dsa-select"
                  value={formType}
                  onChange={(e) => setFormType(e.target.value)}
                >
                  <option value="discussion">Discussion / Question</option>
                  <option value="interview_experience">Interview Experience</option>
                  <option value="success_story">Success Story</option>
                </select>
              </div>

              <div className="apt-field">
                <label htmlFor="post-title">Title (5–140 chars)</label>
                <input
                  id="post-title"
                  type="text"
                  className="planner-input"
                  value={formTitle}
                  onChange={(e) => setFormTitle(e.target.value)}
                  minLength={5}
                  maxLength={140}
                  placeholder="e.g., SDE-1 Backend Interview — 4 Rounds & Tips"
                  required
                />
              </div>

              {formType === 'interview_experience' && (
                <div className="com-form-grid">
                  <div className="apt-field">
                    <label htmlFor="post-company">Company</label>
                    <input
                      id="post-company"
                      type="text"
                      className="planner-input"
                      value={formCompany}
                      onChange={(e) => setFormCompany(e.target.value)}
                      placeholder="e.g., Acme Cloud"
                    />
                  </div>
                  <div className="apt-field">
                    <label htmlFor="post-role">Role</label>
                    <input
                      id="post-role"
                      type="text"
                      className="planner-input"
                      value={formRole}
                      onChange={(e) => setFormRole(e.target.value)}
                      placeholder="e.g., SDE-1"
                    />
                  </div>
                  <div className="apt-field">
                    <label htmlFor="post-difficulty">Difficulty</label>
                    <select
                      id="post-difficulty"
                      className="dsa-select"
                      value={formDifficulty}
                      onChange={(e) => setFormDifficulty(e.target.value)}
                    >
                      <option value="Easy">Easy</option>
                      <option value="Medium">Medium</option>
                      <option value="Hard">Hard</option>
                    </select>
                  </div>
                  <div className="apt-field">
                    <label htmlFor="post-outcome">Outcome</label>
                    <select
                      id="post-outcome"
                      className="dsa-select"
                      value={formOutcome}
                      onChange={(e) => setFormOutcome(e.target.value)}
                    >
                      <option value="Offer">Offer</option>
                      <option value="Pending">Pending</option>
                      <option value="Rejected">Rejected</option>
                      <option value="Withdrew">Withdrew</option>
                    </select>
                  </div>
                  <div className="apt-field">
                    <label htmlFor="post-rounds">Rounds Count</label>
                    <input
                      id="post-rounds"
                      type="number"
                      min={1}
                      max={12}
                      className="planner-input"
                      value={formRounds}
                      onChange={(e) => setFormRounds(e.target.value)}
                    />
                  </div>
                </div>
              )}

              <div className="apt-field">
                <label htmlFor="post-content">Details (20–8,000 chars)</label>
                <textarea
                  id="post-content"
                  className="com-textarea"
                  value={formContent}
                  onChange={(e) => setFormContent(e.target.value)}
                  minLength={20}
                  maxLength={8000}
                  placeholder="Share round breakdown, key questions, preparation tips, and takeaways..."
                  required
                />
              </div>

              <div className="apt-field">
                <label htmlFor="post-tags">Tags (comma-separated, up to 6)</label>
                <input
                  id="post-tags"
                  type="text"
                  className="planner-input"
                  value={formTags}
                  onChange={(e) => setFormTags(e.target.value)}
                  placeholder="dsa, sql, system-design"
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
                <Button variant="secondary" size="sm" fullWidth={false} onClick={() => setShowCreate(false)}>
                  Cancel
                </Button>
                <Button type="submit" variant="primary" size="sm" fullWidth={false} disabled={creating}>
                  {creating ? <Loader2 size={14} className="animate-spin" /> : <Flame size={14} />}
                  Publish Post
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Report Modal */}
      {reportTarget && (
        <div className="com-modal-backdrop" role="dialog" aria-modal="true" aria-label="Report inappropriate content">
          <div className="com-modal-card" style={{ maxWidth: '460px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h2 style={{ margin: 0, fontSize: '1.1rem', color: 'var(--text-primary)' }}>Report Post</h2>
              <button
                type="button"
                aria-label="Close report modal"
                onClick={() => setReportTarget(null)}
                style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}
              >
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleSubmitReport} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div className="apt-field">
                <label htmlFor="report-reason">Reason</label>
                <select
                  id="report-reason"
                  className="dsa-select"
                  value={reportReason}
                  onChange={(e) => setReportReason(e.target.value)}
                >
                  <option value="spam">Spam or self-promotion</option>
                  <option value="harassment">Harassment or abusive language</option>
                  <option value="inappropriate">Inappropriate content</option>
                  <option value="misinformation">Misleading or fabricated claims</option>
                  <option value="other">Other</option>
                </select>
              </div>
              <div className="apt-field">
                <label htmlFor="report-details">Optional details</label>
                <textarea
                  id="report-details"
                  className="com-textarea"
                  style={{ minHeight: '90px' }}
                  maxLength={500}
                  value={reportDetails}
                  onChange={(e) => setReportDetails(e.target.value)}
                  placeholder="Share brief context for moderators..."
                />
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
                <Button variant="secondary" size="sm" fullWidth={false} onClick={() => setReportTarget(null)}>
                  Cancel
                </Button>
                <Button type="submit" variant="primary" size="sm" fullWidth={false} disabled={reporting}>
                  {reporting ? <Loader2 size={14} className="animate-spin" /> : <Flag size={14} />}
                  Submit Report
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Public Profile Modal */}
      {profileModal && (
        <div className="com-modal-backdrop" role="dialog" aria-modal="true" aria-label="Member public profile">
          <div className="com-modal-card" style={{ maxWidth: '520px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h2 style={{ margin: 0, fontSize: '1.1rem', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <UserRound size={18} /> Member Profile
              </h2>
              <button
                type="button"
                aria-label="Close profile modal"
                onClick={() => setProfileModal(null)}
                style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}
              >
                <X size={18} />
              </button>
            </div>
            {loadingProfile || profileModal.loading ? (
              <div style={{ padding: '24px', textAlign: 'center', color: 'var(--text-secondary)' }}>
                <Loader2 size={20} className="animate-spin" />
              </div>
            ) : (
              <>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <span className="com-avatar" style={{ width: '44px', height: '44px', fontSize: '1rem' }}>
                    {initials(profileModal.profile?.name)}
                  </span>
                  <div>
                    <strong style={{ fontSize: '1.05rem', color: 'var(--text-primary)' }}>
                      {profileModal.profile?.name}
                    </strong>
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                      {profileModal.profile?.targetRole || 'InterviewAce Candidate'}
                    </div>
                  </div>
                </div>
                <div className="apt-metrics-grid" style={{ gridTemplateColumns: 'repeat(3, minmax(0, 1fr))' }}>
                  <div className="apt-metric-card">
                    <small>Posts</small>
                    <strong>{profileModal.profile?.postsCount || 0}</strong>
                  </div>
                  <div className="apt-metric-card">
                    <small>Experiences</small>
                    <strong>{profileModal.profile?.experiencesCount || 0}</strong>
                  </div>
                  <div className="apt-metric-card">
                    <small>Upvotes</small>
                    <strong>{profileModal.profile?.totalUpvotes || 0}</strong>
                  </div>
                </div>
                {profileModal.posts?.length > 0 && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    <strong style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>Recent Contributions</strong>
                    {profileModal.posts.slice(0, 4).map((p) => (
                      <Link
                        key={p.id}
                        to={`/community/posts/${p.id}`}
                        onClick={() => setProfileModal(null)}
                        style={{ color: 'var(--primary-text)', fontSize: '0.86rem', fontWeight: 600 }}
                      >
                        {p.title}
                      </Link>
                    ))}
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      )}
    </WorkspaceShell>
  );
}
