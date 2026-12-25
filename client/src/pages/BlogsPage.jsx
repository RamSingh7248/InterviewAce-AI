import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  Bookmark,
  CheckCircle2,
  Clock,
  GraduationCap,
  Loader2,
  RotateCcw,
  Search,
  Sparkles
} from 'lucide-react';
import api from '../services/api';
import { useToast } from '../context/ToastContext';
import WorkspaceShell from '../components/WorkspaceShell';
import Button from '../components/ui/Button';
import '../styles/dsa.css';
import '../styles/myspace.css';
import '../styles/gamification.css';

export default function BlogsPage() {
  const { showToast } = useToast();
  const [articles, setArticles] = useState([]);
  const [categories, setCategories] = useState([]);
  const [stats, setStats] = useState({ totalArticles: 0, readCount: 0, bookmarkedCount: 0 });
  const [category, setCategory] = useState('All');
  const [filterMode, setFilterMode] = useState('all'); // 'all' | 'bookmarked' | 'read'
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(searchInput.trim()), 250);
    return () => clearTimeout(t);
  }, [searchInput]);

  const loadBlogs = useCallback(async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const params = {};
      if (category !== 'All') params.category = category;
      if (debouncedSearch) params.search = debouncedSearch;
      if (filterMode === 'bookmarked') params.bookmarked = 'true';
      if (filterMode === 'read') params.read = 'true';
      const res = await api.get('/blogs', { params });
      const data = res.data?.data || {};
      setArticles(data.articles || []);
      setCategories(data.categories || []);
      setStats(data.stats || { totalArticles: 0, readCount: 0, bookmarkedCount: 0 });
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Unable to load articles.');
    } finally {
      setLoading(false);
    }
  }, [category, debouncedSearch, filterMode]);

  useEffect(() => {
    loadBlogs();
  }, [loadBlogs]);

  const toggleFlag = async (slug, field, nextVal) => {
    try {
      await api.patch(`/blogs/${encodeURIComponent(slug)}/progress`, { [field]: nextVal });
      showToast(
        field === 'bookmarked'
          ? nextVal
            ? 'Article bookmarked.'
            : 'Bookmark removed.'
          : nextVal
          ? 'Marked as read (+10 XP).'
          : 'Marked as unread.',
        'success'
      );
      await loadBlogs();
    } catch (err) {
      showToast(err.response?.data?.message || 'Could not update article progress.', 'error');
    }
  };

  return (
    <WorkspaceShell mainClassName="dsa-main" searchInputId="blogs-nav-search">
      <div className="dsa-container">
        <section className="gam-hero">
          <div className="gam-hero-copy">
            <span className="dsa-eyebrow">
              <Sparkles size={13} /> Original Engineering Guides
            </span>
            <h1>InterviewAce Blogs</h1>
            <p>
              Concise, original guides covering DSA patterns, SQL window functions, indexing, distributed system design,
              Core CS, and behavioral storytelling. Each article you finish earns +10 XP.
            </p>
          </div>
          <div className="gam-level-box">
            <div className="gam-level-head">
              <strong>{stats.readCount} / {stats.totalArticles} Read</strong>
              <span>{stats.bookmarkedCount} Saved</span>
            </div>
            <div className="gam-track">
              <div
                className="gam-fill"
                style={{
                  width: `${stats.totalArticles ? Math.round((stats.readCount / stats.totalArticles) * 100) : 0}%`
                }}
              />
            </div>
            <span className="ms-small">Track reading progress and revisit saved guides anytime.</span>
          </div>
        </section>

        <div className="ms-toolbar">
          <div className="ms-search-wrap">
            <Search size={15} aria-hidden="true" />
            <input
              id="blogs-search-input"
              name="blogsSearch"
              className="ms-input"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search articles, patterns, or tags..."
              aria-label="Search blog articles"
            />
          </div>
          <select
            id="blogs-category-select"
            name="blogsCategory"
            className="ms-select"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            aria-label="Filter articles by category"
          >
            <option value="All">All Categories</option>
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
          <select
            id="blogs-filter-mode"
            name="blogsFilterMode"
            className="ms-select"
            value={filterMode}
            onChange={(e) => setFilterMode(e.target.value)}
            aria-label="Filter by reading status"
          >
            <option value="all">All Articles</option>
            <option value="bookmarked">Bookmarked</option>
            <option value="read">Completed (Read)</option>
          </select>
          {(category !== 'All' || filterMode !== 'all' || searchInput) && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              fullWidth={false}
              icon={<RotateCcw size={14} />}
              onClick={() => {
                setCategory('All');
                setFilterMode('all');
                setSearchInput('');
              }}
            >
              Reset
            </Button>
          )}
        </div>

        {errorMsg && (
          <div className="ms-alert-error" role="alert">
            <AlertTriangle size={16} />
            <span>{errorMsg}</span>
          </div>
        )}

        {loading ? (
          <div className="ms-empty">
            <Loader2 size={24} className="animate-spin" />
            <p>Loading articles...</p>
          </div>
        ) : articles.length === 0 ? (
          <div className="ms-empty">
            <GraduationCap size={28} />
            <h3>No matching articles</h3>
            <p>Try clearing your filters or searching for another topic like SQL, sliding window, or rate limiter.</p>
          </div>
        ) : (
          <div className="blog-grid">
            {articles.map((article) => (
              <article key={article.slug} className="blog-card">
                <div className="ms-badge-row">
                  <span className="ms-badge ms-badge-primary">{article.category}</span>
                  <span className="ms-badge">{article.difficulty}</span>
                  <span className="ms-small" style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                    <Clock size={12} /> {article.readMinutes} min read
                  </span>
                  {article.isRead && (
                    <span className="ms-badge ms-badge-success">
                      <CheckCircle2 size={11} /> Read
                    </span>
                  )}
                </div>
                <Link to={`/blogs/${article.slug}`} className="blog-card-title">
                  {article.title}
                </Link>
                <p className="blog-card-summary">{article.summary}</p>
                {article.tags?.length > 0 && (
                  <div className="ms-badge-row">
                    {article.tags.map((tag) => (
                      <span key={tag} className="ms-badge">
                        #{tag}
                      </span>
                    ))}
                  </div>
                )}
                <div className="blog-card-foot">
                  <div className="ms-btn-group">
                    <button
                      type="button"
                      className={`ms-icon-btn${article.bookmarked ? ' is-active' : ''}`}
                      onClick={() => toggleFlag(article.slug, 'bookmarked', !article.bookmarked)}
                      aria-label={article.bookmarked ? 'Remove bookmark' : 'Bookmark article'}
                    >
                      <Bookmark size={13} />
                      {article.bookmarked ? 'Saved' : 'Save'}
                    </button>
                    <button
                      type="button"
                      className={`ms-icon-btn${article.isRead ? ' is-active' : ''}`}
                      onClick={() => toggleFlag(article.slug, 'isRead', !article.isRead)}
                    >
                      <CheckCircle2 size={13} />
                      {article.isRead ? 'Completed' : 'Mark Read'}
                    </button>
                  </div>
                  <Link to={`/blogs/${article.slug}`} className="ms-icon-btn">
                    Read Guide <ArrowRight size={13} />
                  </Link>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </WorkspaceShell>
  );
}
