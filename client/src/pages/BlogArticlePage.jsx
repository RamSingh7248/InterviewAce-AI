import React, { useState, useEffect, useCallback } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  Bookmark,
  CheckCircle2,
  Clock,
  Loader2,
  UserRound
} from 'lucide-react';
import api from '../services/api';
import { useToast } from '../context/ToastContext';
import WorkspaceShell from '../components/WorkspaceShell';
import Button from '../components/ui/Button';
import '../styles/dsa.css';
import '../styles/myspace.css';
import '../styles/gamification.css';

export default function BlogArticlePage() {
  const { slug } = useParams();
  const { showToast } = useToast();
  const [article, setArticle] = useState(null);
  const [related, setRelated] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [updating, setUpdating] = useState(false);

  const loadArticle = useCallback(async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const res = await api.get(`/blogs/${encodeURIComponent(slug)}`);
      setArticle(res.data?.data?.article || null);
      setRelated(res.data?.data?.related || []);
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Unable to load article.');
    } finally {
      setLoading(false);
    }
  }, [slug]);

  useEffect(() => {
    loadArticle();
  }, [loadArticle]);

  const toggleFlag = async (field, nextVal) => {
    if (!article) return;
    setUpdating(true);
    try {
      const res = await api.patch(`/blogs/${encodeURIComponent(slug)}/progress`, { [field]: nextVal });
      const prog = res.data?.data?.progress || {};
      setArticle((prev) => ({
        ...prev,
        isRead: Boolean(prog.isRead),
        readAt: prog.readAt || null,
        bookmarked: Boolean(prog.bookmarked)
      }));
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
    } catch (err) {
      showToast(err.response?.data?.message || 'Could not update article progress.', 'error');
    } finally {
      setUpdating(false);
    }
  };

  return (
    <WorkspaceShell mainClassName="dsa-main" searchInputId="blog-reader-nav-search">
      <div className="dsa-container">
        <div className="blog-reader-wrap" style={{ marginBottom: 0 }}>
          <div>
            <Link to="/blogs" className="ms-icon-btn">
              <ArrowLeft size={14} /> Back to Blogs
            </Link>
          </div>
        </div>

        {loading ? (
          <div className="ms-empty">
            <Loader2 size={24} className="animate-spin" />
            <p>Loading guide...</p>
          </div>
        ) : errorMsg || !article ? (
          <div className="ms-alert-error" role="alert">
            <AlertTriangle size={16} />
            <span>{errorMsg || 'Article not found.'}</span>
          </div>
        ) : (
          <>
            <article className="blog-reader">
              <div className="ms-badge-row">
                <span className="ms-badge ms-badge-primary">{article.category}</span>
                <span className="ms-badge">{article.difficulty}</span>
                <span className="ms-small" style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                  <Clock size={12} /> {article.readMinutes} min read
                </span>
                <span className="ms-small" style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                  <UserRound size={12} /> {article.author}
                </span>
                <span className="ms-small">{article.publishedAt}</span>
              </div>

              <h1>{article.title}</h1>
              <p className="ms-muted" style={{ fontSize: '1rem', margin: 0, lineHeight: 1.6 }}>
                {article.summary}
              </p>

              <div className="ms-btn-group">
                <Button
                  type="button"
                  variant={article.isRead ? 'outline' : 'primary'}
                  size="sm"
                  fullWidth={false}
                  disabled={updating}
                  className={article.isRead ? 'blog-btn-read-active' : ''}
                  icon={<CheckCircle2 size={14} />}
                  onClick={() => toggleFlag('isRead', !article.isRead)}
                >
                  {article.isRead ? 'Completed (Read)' : 'Mark as Read (+10 XP)'}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  fullWidth={false}
                  disabled={updating}
                  className={article.bookmarked ? 'blog-btn-saved-active' : ''}
                  icon={<Bookmark size={14} />}
                  onClick={() => toggleFlag('bookmarked', !article.bookmarked)}
                >
                  {article.bookmarked ? 'Saved' : 'Bookmark Guide'}
                </Button>
              </div>

              {article.keyTakeaways?.length > 0 && (
                <section className="blog-takeaways">
                  <h2>Key Takeaways</h2>
                  <ul>
                    {article.keyTakeaways.map((tip) => (
                      <li key={tip}>{tip}</li>
                    ))}
                  </ul>
                </section>
              )}

              {article.sections?.map((sec) => (
                <section key={sec.heading} className="blog-section">
                  <h2>{sec.heading}</h2>
                  <p>{sec.body}</p>
                  {sec.code && (
                    <pre className="blog-code-block">
                      <code>{sec.code}</code>
                    </pre>
                  )}
                </section>
              ))}

              {article.tags?.length > 0 && (
                <div className="ms-badge-row" style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: '14px' }}>
                  {article.tags.map((tag) => (
                    <span key={tag} className="ms-badge">
                      #{tag}
                    </span>
                  ))}
                </div>
              )}
            </article>

            {related.length > 0 && (
              <section className="blog-reader-wrap">
                <h2 style={{ margin: 0, fontSize: '1.08rem', color: 'var(--text-primary)' }}>Related Guides</h2>
                <div className="blog-related-grid">
                  {related.map((r) => (
                    <Link key={r.slug} to={`/blogs/${r.slug}`} className="blog-related-card">
                      <div className="ms-badge-row">
                        <span className="ms-badge ms-badge-primary">{r.category}</span>
                        <span className="ms-small">{r.readMinutes} min</span>
                      </div>
                      <strong style={{ color: 'var(--text-primary)', fontSize: '0.92rem', lineHeight: 1.35 }}>
                        {r.title}
                      </strong>
                    </Link>
                  ))}
                </div>
              </section>
            )}
          </>
        )}
      </div>
    </WorkspaceShell>
  );
}
