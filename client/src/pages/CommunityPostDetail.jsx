import React, { useState, useEffect, useCallback } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowBigUp,
  ArrowLeft,
  Flag,
  Loader2,
  MessageSquare,
  Pencil,
  Reply,
  Send,
  Trash2,
  X
} from 'lucide-react';
import api from '../services/api';
import { useToast } from '../context/ToastContext';
import WorkspaceShell from '../components/WorkspaceShell';
import Button from '../components/ui/Button';
import '../styles/dsa.css';
import '../styles/community.css';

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

export default function CommunityPostDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [post, setPost] = useState(null);
  const [comments, setComments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  const [commentText, setCommentText] = useState('');
  const [submittingComment, setSubmittingComment] = useState(false);

  const [replyingToId, setReplyingToId] = useState('');
  const [replyText, setReplyText] = useState('');
  const [submittingReply, setSubmittingReply] = useState(false);

  const [editing, setEditing] = useState(false);
  const [editTitle, setEditTitle] = useState('');
  const [editContent, setEditContent] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);

  const [reportTarget, setReportTarget] = useState(null); // { targetType, targetId }
  const [reportReason, setReportReason] = useState('spam');
  const [reportDetails, setReportDetails] = useState('');
  const [reporting, setReporting] = useState(false);

  const fetchDetail = useCallback(async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const res = await api.get(`/community/posts/${id}`);
      if (res.data?.status === 'success') {
        setPost(res.data.data.post);
        setComments(res.data.data.comments || []);
        setEditTitle(res.data.data.post.title);
        setEditContent(res.data.data.post.content);
      }
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Unable to load this post.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchDetail();
  }, [fetchDetail]);

  const handleTogglePostUpvote = async () => {
    try {
      const res = await api.post(`/community/posts/${id}/upvote`);
      if (res.data?.status === 'success') {
        setPost((prev) =>
          prev ? { ...prev, upvoteCount: res.data.data.upvoteCount, hasUpvoted: res.data.data.hasUpvoted } : prev
        );
      }
    } catch (err) {
      showToast(err.response?.data?.message || 'Could not update upvote.', 'error');
    }
  };

  const handleAddComment = async (e) => {
    e.preventDefault();
    if (!commentText.trim()) return;
    setSubmittingComment(true);
    try {
      const res = await api.post(`/community/posts/${id}/comments`, { content: commentText.trim() });
      if (res.data?.status === 'success') {
        setCommentText('');
        showToast('Comment posted.', 'success');
        fetchDetail();
      }
    } catch (err) {
      showToast(err.response?.data?.message || 'Could not post comment.', 'error');
    } finally {
      setSubmittingComment(false);
    }
  };

  const handleAddReply = async (e, parentCommentId) => {
    e.preventDefault();
    if (!replyText.trim()) return;
    setSubmittingReply(true);
    try {
      const res = await api.post(`/community/posts/${id}/comments`, {
        content: replyText.trim(),
        parentCommentId
      });
      if (res.data?.status === 'success') {
        setReplyText('');
        setReplyingToId('');
        showToast('Reply added.', 'success');
        fetchDetail();
      }
    } catch (err) {
      showToast(err.response?.data?.message || 'Could not post reply.', 'error');
    } finally {
      setSubmittingReply(false);
    }
  };

  const handleCommentUpvote = async (commentId) => {
    try {
      const res = await api.post(`/community/comments/${commentId}/upvote`);
      if (res.data?.status === 'success') {
        fetchDetail();
      }
    } catch (err) {
      showToast(err.response?.data?.message || 'Could not upvote comment.', 'error');
    }
  };

  const handleDeleteComment = async (commentId) => {
    if (!window.confirm('Remove this comment?')) return;
    try {
      const res = await api.delete(`/community/comments/${commentId}`);
      if (res.data?.status === 'success') {
        showToast('Comment removed.', 'success');
        fetchDetail();
      }
    } catch (err) {
      showToast(err.response?.data?.message || 'Could not delete comment.', 'error');
    }
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    setSavingEdit(true);
    try {
      const res = await api.patch(`/community/posts/${id}`, {
        title: editTitle.trim(),
        content: editContent.trim()
      });
      if (res.data?.status === 'success') {
        setPost(res.data.data.post);
        setEditing(false);
        showToast('Post updated.', 'success');
      }
    } catch (err) {
      showToast(err.response?.data?.message || 'Could not update post.', 'error');
    } finally {
      setSavingEdit(false);
    }
  };

  const handleDeletePost = async () => {
    if (!window.confirm('Delete this post permanently from the community feed?')) return;
    try {
      await api.delete(`/community/posts/${id}`);
      showToast('Post removed.', 'success');
      navigate('/community');
    } catch (err) {
      showToast(err.response?.data?.message || 'Could not delete post.', 'error');
    }
  };

  const handleSubmitReport = async (e) => {
    e.preventDefault();
    if (!reportTarget) return;
    setReporting(true);
    try {
      const res = await api.post('/community/reports', {
        targetType: reportTarget.targetType,
        targetId: reportTarget.targetId,
        reason: reportReason,
        details: reportDetails.trim()
      });
      if (res.data?.status === 'success') {
        showToast('Report submitted for moderation review.', 'success');
        setReportTarget(null);
        setReportDetails('');
        fetchDetail();
      }
    } catch (err) {
      showToast(err.response?.data?.message || 'Could not submit report.', 'error');
    } finally {
      setReporting(false);
    }
  };

  const badge = post ? TYPE_BADGE[post.type] || TYPE_BADGE.discussion : TYPE_BADGE.discussion;

  return (
    <WorkspaceShell mainClassName="dsa-main" searchInputId="community-detail-search">
      <div className="dsa-container" style={{ maxWidth: '920px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <Link to={post?.type === 'interview_experience' ? '/interview-experiences' : '/community'} className="dsa-chip" style={{ textDecoration: 'none' }}>
            <ArrowLeft size={14} /> Back to Feed
          </Link>
        </div>

        {loading ? (
          <div className="dsa-section-card" style={{ alignItems: 'center', padding: '56px 20px' }}>
            <Loader2 size={24} className="animate-spin" style={{ color: 'var(--primary)' }} />
            <span style={{ color: 'var(--text-secondary)' }}>Loading discussion...</span>
          </div>
        ) : errorMsg || !post ? (
          <div className="dsa-section-card" style={{ alignItems: 'center', padding: '48px 20px', textAlign: 'center' }}>
            <strong>{errorMsg || 'Post not found.'}</strong>
            <Link to="/community" className="dsa-chip" style={{ textDecoration: 'none' }}>Return to Community</Link>
          </div>
        ) : (
          <>
            <article className="com-post-card" style={{ gap: '16px' }}>
              <div className="com-post-meta-row">
                <div className="dsa-tag-row">
                  <span className={badge.cls}>{badge.label}</span>
                  {post.company && <span className="dsa-mini-tag">{post.company}</span>}
                  {post.role && <span className="dsa-mini-tag">{post.role}</span>}
                  {post.difficulty && <span className="dsa-mini-tag">{post.difficulty}</span>}
                  {post.roundsCount && <span className="dsa-mini-tag">{post.roundsCount} Rounds</span>}
                  {post.outcome && (
                    <span className={OUTCOME_BADGE[post.outcome] || 'dsa-mini-tag'}>{post.outcome}</span>
                  )}
                  {post.moderationStatus === 'flagged' && (
                    <span className="dsa-runner-pill is-offline">Under Review</span>
                  )}
                </div>

                {post.isOwner && !editing && (
                  <div style={{ display: 'flex', gap: '8px' }}>
                    <button type="button" className="com-action-btn" onClick={() => setEditing(true)}>
                      <Pencil size={13} /> Edit
                    </button>
                    <button type="button" className="com-action-btn is-danger" onClick={handleDeletePost}>
                      <Trash2 size={13} /> Delete
                    </button>
                  </div>
                )}
              </div>

              {editing ? (
                <form onSubmit={handleSaveEdit} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  <input
                    id="edit-post-title"
                    aria-label="Edit post title"
                    type="text"
                    className="planner-input"
                    value={editTitle}
                    onChange={(e) => setEditTitle(e.target.value)}
                    minLength={5}
                    maxLength={140}
                    required
                  />
                  <textarea
                    id="edit-post-content"
                    aria-label="Edit post content"
                    className="com-textarea"
                    style={{ minHeight: '180px' }}
                    value={editContent}
                    onChange={(e) => setEditContent(e.target.value)}
                    minLength={20}
                    maxLength={8000}
                    required
                  />
                  <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
                    <Button variant="secondary" size="sm" fullWidth={false} onClick={() => setEditing(false)}>Cancel</Button>
                    <Button type="submit" variant="primary" size="sm" fullWidth={false} disabled={savingEdit}>
                      {savingEdit ? <Loader2 size={14} className="animate-spin" /> : null} Save Changes
                    </Button>
                  </div>
                </form>
              ) : (
                <>
                  <h1 style={{ margin: 0, fontSize: '1.55rem', fontWeight: 800, color: 'var(--text-primary)', lineHeight: 1.3 }}>
                    {post.title}
                  </h1>
                  <div style={{ fontSize: '0.95rem', lineHeight: 1.7, color: 'var(--text-primary)', whiteSpace: 'pre-wrap' }}>
                    {post.content}
                  </div>
                </>
              )}

              {post.tags?.length > 0 && (
                <div className="dsa-tag-row">
                  {post.tags.map((t) => (
                    <span key={t} className="dsa-mini-tag">#{t}</span>
                  ))}
                </div>
              )}

              <div className="com-post-footer">
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                  <span className="com-avatar">{initials(post.author?.name)}</span>
                  <div>
                    <strong style={{ color: 'var(--text-primary)' }}>{post.author?.name}</strong>
                    <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                      {new Date(post.createdAt).toLocaleString()}
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <button
                    type="button"
                    className={`com-action-btn ${post.hasUpvoted ? 'is-active' : ''}`}
                    onClick={handleTogglePostUpvote}
                  >
                    <ArrowBigUp size={16} /> {post.upvoteCount} {post.upvoteCount === 1 ? 'Upvote' : 'Upvotes'}
                  </button>
                  <span className="com-action-btn" style={{ cursor: 'default' }}>
                    <MessageSquare size={14} /> {post.commentCount} {post.commentCount === 1 ? 'Comment' : 'Comments'}
                  </span>
                  {!post.isOwner && (
                    <button
                      type="button"
                      className="com-action-btn is-danger"
                      disabled={post.hasReported}
                      onClick={() => {
                        setReportTarget({ targetType: 'post', targetId: post.id });
                        setReportReason('spam');
                        setReportDetails('');
                      }}
                    >
                      <Flag size={13} /> {post.hasReported ? 'Reported' : 'Report'}
                    </button>
                  )}
                </div>
              </div>
            </article>

            {/* Comments & Replies */}
            <section className="dsa-section-card" style={{ gap: '16px' }}>
              <h2>Comments & Discussion ({post.commentCount})</h2>

              <form onSubmit={handleAddComment} style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                <textarea
                  id="new-comment-input"
                  aria-label="Write a comment"
                  className="com-textarea"
                  style={{ minHeight: '88px' }}
                  value={commentText}
                  onChange={(e) => setCommentText(e.target.value)}
                  maxLength={2000}
                  placeholder="Add a thoughtful comment, question, or takeaway..."
                  required
                />
                <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                  <Button type="submit" variant="primary" size="sm" fullWidth={false} disabled={submittingComment}>
                    {submittingComment ? <Loader2 size={14} className="animate-spin" /> : <Send size={13} />}
                    Post Comment
                  </Button>
                </div>
              </form>

              {comments.length === 0 ? (
                <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.88rem' }}>
                  No comments yet. Start the discussion above!
                </p>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  {comments.map((c) => (
                    <div key={c.id} className="com-comment-card">
                      <div className="com-post-meta-row">
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.82rem' }}>
                          <span className="com-avatar">{initials(c.author?.name)}</span>
                          <strong style={{ color: 'var(--text-primary)' }}>{c.author?.name}</strong>
                          <span style={{ color: 'var(--text-muted)', fontSize: '0.74rem' }}>
                            {new Date(c.createdAt).toLocaleString()}
                          </span>
                        </div>
                        {c.isOwner && (
                          <button type="button" className="com-action-btn is-danger" onClick={() => handleDeleteComment(c.id)}>
                            <Trash2 size={12} /> Delete
                          </button>
                        )}
                      </div>

                      <div style={{ fontSize: '0.9rem', lineHeight: 1.55, color: 'var(--text-primary)', whiteSpace: 'pre-wrap' }}>
                        {c.content}
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                        <button
                          type="button"
                          className={`com-action-btn ${c.hasUpvoted ? 'is-active' : ''}`}
                          onClick={() => handleCommentUpvote(c.id)}
                        >
                          <ArrowBigUp size={15} /> {c.upvoteCount}
                        </button>
                        <button
                          type="button"
                          className="com-action-btn"
                          onClick={() => {
                            setReplyingToId(replyingToId === c.id ? '' : c.id);
                            setReplyText('');
                          }}
                        >
                          <Reply size={13} /> Reply
                        </button>
                        <button
                          type="button"
                          className="com-action-btn is-danger"
                          disabled={c.hasReported}
                          onClick={() => {
                            setReportTarget({ targetType: 'comment', targetId: c.id });
                            setReportReason('spam');
                            setReportDetails('');
                          }}
                        >
                          <Flag size={12} /> {c.hasReported ? 'Reported' : 'Report'}
                        </button>
                      </div>

                      {replyingToId === c.id && (
                        <form onSubmit={(e) => handleAddReply(e, c.id)} style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginTop: '4px' }}>
                          <textarea
                            aria-label="Write a reply"
                            className="com-textarea"
                            style={{ minHeight: '68px' }}
                            value={replyText}
                            onChange={(e) => setReplyText(e.target.value)}
                            maxLength={2000}
                            placeholder={`Reply to ${c.author?.name}...`}
                            required
                          />
                          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
                            <Button variant="secondary" size="sm" fullWidth={false} onClick={() => setReplyingToId('')}>Cancel</Button>
                            <Button type="submit" variant="primary" size="sm" fullWidth={false} disabled={submittingReply}>
                              {submittingReply ? <Loader2 size={13} className="animate-spin" /> : null} Post Reply
                            </Button>
                          </div>
                        </form>
                      )}

                      {c.replies?.length > 0 && (
                        <div className="com-reply-list">
                          {c.replies.map((r) => (
                            <div key={r.id} className="com-comment-card" style={{ background: 'var(--bg-surface)' }}>
                              <div className="com-post-meta-row">
                                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.8rem' }}>
                                  <span className="com-avatar">{initials(r.author?.name)}</span>
                                  <strong style={{ color: 'var(--text-primary)' }}>{r.author?.name}</strong>
                                  <span style={{ color: 'var(--text-muted)', fontSize: '0.72rem' }}>
                                    {new Date(r.createdAt).toLocaleString()}
                                  </span>
                                </div>
                                {r.isOwner && (
                                  <button type="button" className="com-action-btn is-danger" onClick={() => handleDeleteComment(r.id)}>
                                    <Trash2 size={12} /> Delete
                                  </button>
                                )}
                              </div>
                              <div style={{ fontSize: '0.88rem', lineHeight: 1.5, color: 'var(--text-primary)', whiteSpace: 'pre-wrap' }}>
                                {r.content}
                              </div>
                              <div style={{ display: 'flex', gap: '8px' }}>
                                <button
                                  type="button"
                                  className={`com-action-btn ${r.hasUpvoted ? 'is-active' : ''}`}
                                  onClick={() => handleCommentUpvote(r.id)}
                                >
                                  <ArrowBigUp size={14} /> {r.upvoteCount}
                                </button>
                                <button
                                  type="button"
                                  className="com-action-btn is-danger"
                                  disabled={r.hasReported}
                                  onClick={() => {
                                    setReportTarget({ targetType: 'comment', targetId: r.id });
                                    setReportReason('spam');
                                    setReportDetails('');
                                  }}
                                >
                                  <Flag size={12} /> {r.hasReported ? 'Reported' : 'Report'}
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </section>
          </>
        )}
      </div>

      {reportTarget && (
        <div className="com-modal-backdrop" role="dialog" aria-modal="true" aria-label="Report content">
          <div className="com-modal-card" style={{ maxWidth: '460px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h2 style={{ margin: 0, fontSize: '1.1rem', color: 'var(--text-primary)' }}>
                Report {reportTarget.targetType === 'comment' ? 'Comment' : 'Post'}
              </h2>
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
                <label htmlFor="detail-report-reason">Reason</label>
                <select
                  id="detail-report-reason"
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
                <label htmlFor="detail-report-details">Optional details</label>
                <textarea
                  id="detail-report-details"
                  className="com-textarea"
                  style={{ minHeight: '90px' }}
                  maxLength={500}
                  value={reportDetails}
                  onChange={(e) => setReportDetails(e.target.value)}
                  placeholder="Share brief context for moderators..."
                />
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
                <Button variant="secondary" size="sm" fullWidth={false} onClick={() => setReportTarget(null)}>Cancel</Button>
                <Button type="submit" variant="primary" size="sm" fullWidth={false} disabled={reporting}>
                  {reporting ? <Loader2 size={14} className="animate-spin" /> : <Flag size={14} />}
                  Submit Report
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </WorkspaceShell>
  );
}
