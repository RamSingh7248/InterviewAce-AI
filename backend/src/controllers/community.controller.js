import mongoose from 'mongoose';
import CommunityPost from '../models/CommunityPost.js';
import CommunityComment from '../models/CommunityComment.js';
import ContentReport from '../models/ContentReport.js';
import User from '../models/User.js';

const VALID_TYPES = new Set(['discussion', 'interview_experience', 'success_story']);
const VALID_DIFFICULTIES = new Set(['', 'Easy', 'Medium', 'Hard']);
const VALID_OUTCOMES = new Set(['', 'Offer', 'Rejected', 'Pending', 'Withdrew']);
const VALID_REASONS = new Set(['spam', 'harassment', 'inappropriate', 'misinformation', 'other']);
const FLAG_THRESHOLD = 3;

const escapeRegex = (str) => String(str || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const hasUnsafeContent = (text = '') => {
  if (/<\s*script\b/i.test(text) || /javascript:/i.test(text) || /\bon\w+\s*=/i.test(text)) {
    return true;
  }
  return false;
};

const hasExcessiveLinks = (text = '') => {
  const matches = text.match(/https?:\/\/[^\s]+/gi) || [];
  return matches.length > 6;
};

const normalizeTags = (raw) => {
  const list = Array.isArray(raw)
    ? raw
    : typeof raw === 'string'
    ? raw.split(',')
    : [];
  const cleaned = list
    .map((t) => String(t || '').trim().toLowerCase().replace(/[^a-z0-9+#._-]/g, '').slice(0, 24))
    .filter(Boolean);
  return [...new Set(cleaned)].slice(0, 6);
};

const serializeAuthor = (authorDoc) => {
  if (!authorDoc) {
    return { id: null, name: 'InterviewAce Member', targetRole: '', memberSince: null };
  }
  return {
    id: String(authorDoc._id || authorDoc.id),
    name: authorDoc.name || 'InterviewAce Member',
    targetRole: authorDoc.preferences?.targetRole || '',
    memberSince: authorDoc.createdAt || null
  };
};

const serializePost = (post, userId, reportedPostIds = new Set()) => {
  const uid = String(userId);
  const upvotes = Array.isArray(post.upvotes) ? post.upvotes : [];
  const authorObj = post.authorId && typeof post.authorId === 'object' ? post.authorId : null;
  const authorIdStr = authorObj ? String(authorObj._id) : String(post.authorId);

  return {
    id: String(post._id),
    type: post.type,
    title: post.title,
    content: post.content,
    company: post.company || '',
    role: post.role || '',
    difficulty: post.difficulty || '',
    outcome: post.outcome || '',
    roundsCount: post.roundsCount ?? null,
    tags: post.tags || [],
    author: serializeAuthor(authorObj),
    isOwner: authorIdStr === uid,
    upvoteCount: post.upvoteCount ?? upvotes.length,
    hasUpvoted: upvotes.some((id) => String(id) === uid),
    hasReported: reportedPostIds.has(String(post._id)),
    commentCount: post.commentCount || 0,
    moderationStatus: post.moderationStatus,
    reportCount: post.reportCount || 0,
    createdAt: post.createdAt,
    updatedAt: post.updatedAt
  };
};

const serializeComment = (comment, userId, reportedCommentIds = new Set()) => {
  const uid = String(userId);
  const upvotes = Array.isArray(comment.upvotes) ? comment.upvotes : [];
  const authorObj = comment.authorId && typeof comment.authorId === 'object' ? comment.authorId : null;
  const authorIdStr = authorObj ? String(authorObj._id) : String(comment.authorId);

  return {
    id: String(comment._id),
    postId: String(comment.postId),
    parentCommentId: comment.parentCommentId ? String(comment.parentCommentId) : null,
    content: comment.content,
    author: serializeAuthor(authorObj),
    isOwner: authorIdStr === uid,
    upvoteCount: comment.upvoteCount ?? upvotes.length,
    hasUpvoted: upvotes.some((id) => String(id) === uid),
    hasReported: reportedCommentIds.has(String(comment._id)),
    moderationStatus: comment.moderationStatus,
    createdAt: comment.createdAt,
    replies: []
  };
};

/**
 * GET /api/community/posts
 */
export const listPosts = async (req, res, next) => {
  try {
    const {
      type = 'all',
      sort = 'recent',
      search = '',
      company = '',
      outcome = '',
      difficulty = '',
      tag = '',
      authorId = '',
      page = '1',
      limit = '12'
    } = req.query;

    const filter = { moderationStatus: { $ne: 'removed' } };

    if (type && type !== 'all') {
      if (!VALID_TYPES.has(type)) {
        return res.status(400).json({ status: 'error', message: 'Invalid post type.' });
      }
      filter.type = type;
    }

    if (company.trim()) {
      filter.company = new RegExp(escapeRegex(company.trim()), 'i');
    }
    if (outcome.trim() && VALID_OUTCOMES.has(outcome.trim())) {
      filter.outcome = outcome.trim();
    }
    if (difficulty.trim() && VALID_DIFFICULTIES.has(difficulty.trim())) {
      filter.difficulty = difficulty.trim();
    }
    if (tag.trim()) {
      filter.tags = tag.trim().toLowerCase();
    }
    if (authorId.trim()) {
      if (!mongoose.Types.ObjectId.isValid(authorId.trim())) {
        return res.status(400).json({ status: 'error', message: 'Invalid author ID.' });
      }
      filter.authorId = authorId.trim();
    }
    if (search.trim()) {
      const rx = new RegExp(escapeRegex(search.trim()), 'i');
      filter.$or = [{ title: rx }, { content: rx }, { company: rx }, { role: rx }, { tags: rx }];
    }

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(30, Math.max(1, parseInt(limit, 10) || 12));
    const skip = (pageNum - 1) * limitNum;

    const total = await CommunityPost.countDocuments(filter);
    let posts;

    if (sort === 'trending') {
      const raw = await CommunityPost.aggregate([
        { $match: filter },
        {
          $addFields: {
            trendScore: {
              $add: [{ $multiply: ['$upvoteCount', 2] }, '$commentCount']
            }
          }
        },
        { $sort: { trendScore: -1, createdAt: -1 } },
        { $skip: skip },
        { $limit: limitNum }
      ]);
      const populated = await CommunityPost.populate(raw, {
        path: 'authorId',
        select: 'name preferences.targetRole createdAt'
      });
      posts = populated;
    } else {
      posts = await CommunityPost.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limitNum)
        .populate('authorId', 'name preferences.targetRole createdAt')
        .lean();
    }

    const postIds = posts.map((p) => p._id);
    const myReports = await ContentReport.find({
      reporterId: req.user._id,
      targetType: 'post',
      targetId: { $in: postIds }
    })
      .select('targetId')
      .lean();
    const reportedSet = new Set(myReports.map((r) => String(r.targetId)));

    // Real category/company facets from existing visible posts
    const [totalAll, totalExp, totalStories, companies] = await Promise.all([
      CommunityPost.countDocuments({ moderationStatus: { $ne: 'removed' } }),
      CommunityPost.countDocuments({ moderationStatus: { $ne: 'removed' }, type: 'interview_experience' }),
      CommunityPost.countDocuments({ moderationStatus: { $ne: 'removed' }, type: 'success_story' }),
      CommunityPost.distinct('company', { moderationStatus: { $ne: 'removed' }, company: { $ne: '' } })
    ]);

    return res.status(200).json({
      status: 'success',
      data: {
        posts: posts.map((p) => serializePost(p, req.user._id, reportedSet)),
        pagination: {
          page: pageNum,
          limit: limitNum,
          total,
          totalPages: Math.max(1, Math.ceil(total / limitNum))
        },
        stats: {
          totalPosts: totalAll,
          experiencesCount: totalExp,
          successStoriesCount: totalStories,
          companies: companies.sort()
        }
      }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/community/posts/:id
 */
export const getPostDetail = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ status: 'error', message: 'Invalid post ID.' });
    }

    const post = await CommunityPost.findOne({ _id: id, moderationStatus: { $ne: 'removed' } })
      .populate('authorId', 'name preferences.targetRole createdAt')
      .lean();
    if (!post) {
      return res.status(404).json({ status: 'error', message: 'Post not found.' });
    }

    const comments = await CommunityComment.find({
      postId: post._id,
      moderationStatus: { $ne: 'removed' }
    })
      .sort({ createdAt: 1 })
      .populate('authorId', 'name preferences.targetRole createdAt')
      .lean();

    const [postReport, commentReports] = await Promise.all([
      ContentReport.exists({ reporterId: req.user._id, targetType: 'post', targetId: post._id }),
      ContentReport.find({
        reporterId: req.user._id,
        targetType: 'comment',
        targetId: { $in: comments.map((c) => c._id) }
      })
        .select('targetId')
        .lean()
    ]);

    const reportedPostIds = postReport ? new Set([String(post._id)]) : new Set();
    const reportedCommentIds = new Set(commentReports.map((r) => String(r.targetId)));

    // Build 1-level threaded comment tree
    const topLevel = [];
    const byId = new Map();
    for (const raw of comments) {
      const serialized = serializeComment(raw, req.user._id, reportedCommentIds);
      byId.set(serialized.id, serialized);
    }
    for (const serialized of byId.values()) {
      if (serialized.parentCommentId && byId.has(serialized.parentCommentId)) {
        byId.get(serialized.parentCommentId).replies.push(serialized);
      } else {
        topLevel.push(serialized);
      }
    }

    return res.status(200).json({
      status: 'success',
      data: {
        post: serializePost(post, req.user._id, reportedPostIds),
        comments: topLevel
      }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/community/posts
 */
export const createPost = async (req, res, next) => {
  try {
    const {
      type = 'discussion',
      title = '',
      content = '',
      company = '',
      role = '',
      difficulty = '',
      outcome = '',
      roundsCount = null,
      tags = []
    } = req.body || {};

    if (!VALID_TYPES.has(type)) {
      return res.status(400).json({ status: 'error', message: 'Invalid post category.' });
    }
    const cleanTitle = String(title || '').trim();
    const cleanContent = String(content || '').trim();

    if (cleanTitle.length < 5 || cleanTitle.length > 140) {
      return res.status(400).json({ status: 'error', message: 'Title must be between 5 and 140 characters.' });
    }
    if (cleanContent.length < 20 || cleanContent.length > 8000) {
      return res.status(400).json({ status: 'error', message: 'Content must be between 20 and 8,000 characters.' });
    }
    if (hasUnsafeContent(cleanTitle) || hasUnsafeContent(cleanContent)) {
      return res.status(400).json({ status: 'error', message: 'Post contains disallowed script or HTML markup.' });
    }
    if (hasExcessiveLinks(cleanContent)) {
      return res.status(400).json({ status: 'error', message: 'Posts may include at most 6 external links.' });
    }

    const cleanDifficulty = VALID_DIFFICULTIES.has(String(difficulty || '').trim()) ? String(difficulty || '').trim() : '';
    const cleanOutcome = VALID_OUTCOMES.has(String(outcome || '').trim()) ? String(outcome || '').trim() : '';
    const parsedRounds = roundsCount !== null && roundsCount !== '' && Number.isFinite(Number(roundsCount))
      ? Math.min(12, Math.max(1, Math.round(Number(roundsCount))))
      : null;

    const created = await CommunityPost.create({
      authorId: req.user._id,
      type,
      title: cleanTitle,
      content: cleanContent,
      company: String(company || '').trim().slice(0, 80),
      role: String(role || '').trim().slice(0, 80),
      difficulty: cleanDifficulty,
      outcome: cleanOutcome,
      roundsCount: parsedRounds,
      tags: normalizeTags(tags)
    });

    const populated = await CommunityPost.findById(created._id)
      .populate('authorId', 'name preferences.targetRole createdAt')
      .lean();

    return res.status(201).json({
      status: 'success',
      data: { post: serializePost(populated, req.user._id) }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * PATCH /api/community/posts/:id
 */
export const updatePost = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ status: 'error', message: 'Invalid post ID.' });
    }

    const post = await CommunityPost.findOne({ _id: id, moderationStatus: { $ne: 'removed' } });
    if (!post) {
      return res.status(404).json({ status: 'error', message: 'Post not found.' });
    }
    if (String(post.authorId) !== String(req.user._id)) {
      return res.status(403).json({ status: 'error', message: 'You can only edit your own posts.' });
    }

    const { title, content, company, role, difficulty, outcome, roundsCount, tags } = req.body || {};

    if (typeof title === 'string') {
      const cleanTitle = title.trim();
      if (cleanTitle.length < 5 || cleanTitle.length > 140) {
        return res.status(400).json({ status: 'error', message: 'Title must be between 5 and 140 characters.' });
      }
      if (hasUnsafeContent(cleanTitle)) {
        return res.status(400).json({ status: 'error', message: 'Title contains disallowed markup.' });
      }
      post.title = cleanTitle;
    }

    if (typeof content === 'string') {
      const cleanContent = content.trim();
      if (cleanContent.length < 20 || cleanContent.length > 8000) {
        return res.status(400).json({ status: 'error', message: 'Content must be between 20 and 8,000 characters.' });
      }
      if (hasUnsafeContent(cleanContent) || hasExcessiveLinks(cleanContent)) {
        return res.status(400).json({ status: 'error', message: 'Content failed safety or link-limit validation.' });
      }
      post.content = cleanContent;
    }

    if (typeof company === 'string') post.company = company.trim().slice(0, 80);
    if (typeof role === 'string') post.role = role.trim().slice(0, 80);
    if (typeof difficulty === 'string' && VALID_DIFFICULTIES.has(difficulty.trim())) {
      post.difficulty = difficulty.trim();
    }
    if (typeof outcome === 'string' && VALID_OUTCOMES.has(outcome.trim())) {
      post.outcome = outcome.trim();
    }
    if (roundsCount !== undefined) {
      post.roundsCount = roundsCount === null || roundsCount === ''
        ? null
        : Math.min(12, Math.max(1, Math.round(Number(roundsCount) || 1)));
    }
    if (tags !== undefined) post.tags = normalizeTags(tags);

    await post.save();
    const populated = await CommunityPost.findById(post._id)
      .populate('authorId', 'name preferences.targetRole createdAt')
      .lean();

    return res.status(200).json({
      status: 'success',
      data: { post: serializePost(populated, req.user._id) }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * DELETE /api/community/posts/:id
 */
export const deletePost = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ status: 'error', message: 'Invalid post ID.' });
    }

    const post = await CommunityPost.findOne({ _id: id, moderationStatus: { $ne: 'removed' } });
    if (!post) {
      return res.status(404).json({ status: 'error', message: 'Post not found.' });
    }
    if (String(post.authorId) !== String(req.user._id)) {
      return res.status(403).json({ status: 'error', message: 'You can only delete your own posts.' });
    }

    post.moderationStatus = 'removed';
    await post.save();

    return res.status(200).json({
      status: 'success',
      message: 'Post removed.'
    });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/community/posts/:id/upvote
 */
export const togglePostUpvote = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ status: 'error', message: 'Invalid post ID.' });
    }

    const post = await CommunityPost.findOne({ _id: id, moderationStatus: { $ne: 'removed' } });
    if (!post) {
      return res.status(404).json({ status: 'error', message: 'Post not found.' });
    }

    const uid = String(req.user._id);
    const existingIdx = post.upvotes.findIndex((x) => String(x) === uid);
    let hasUpvoted;

    if (existingIdx !== -1) {
      post.upvotes.splice(existingIdx, 1);
      hasUpvoted = false;
    } else {
      post.upvotes.push(req.user._id);
      hasUpvoted = true;
    }
    post.upvoteCount = post.upvotes.length;
    await post.save();

    return res.status(200).json({
      status: 'success',
      data: {
        postId: String(post._id),
        upvoteCount: post.upvoteCount,
        hasUpvoted
      }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/community/posts/:id/comments
 */
export const addComment = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ status: 'error', message: 'Invalid post ID.' });
    }

    const post = await CommunityPost.findOne({ _id: id, moderationStatus: { $ne: 'removed' } });
    if (!post) {
      return res.status(404).json({ status: 'error', message: 'Post not found.' });
    }

    const { content = '', parentCommentId = null } = req.body || {};
    const cleanContent = String(content || '').trim();
    if (cleanContent.length < 1 || cleanContent.length > 2000) {
      return res.status(400).json({ status: 'error', message: 'Comment must be between 1 and 2,000 characters.' });
    }
    if (hasUnsafeContent(cleanContent)) {
      return res.status(400).json({ status: 'error', message: 'Comment contains disallowed markup.' });
    }

    let resolvedParent = null;
    if (parentCommentId) {
      if (!mongoose.Types.ObjectId.isValid(parentCommentId)) {
        return res.status(400).json({ status: 'error', message: 'Invalid parent comment ID.' });
      }
      const parentDoc = await CommunityComment.findOne({
        _id: parentCommentId,
        postId: post._id,
        moderationStatus: { $ne: 'removed' }
      }).lean();
      if (!parentDoc) {
        return res.status(404).json({ status: 'error', message: 'Parent comment not found.' });
      }
      // Keep threads capped to 1 level of replies for clean readability
      resolvedParent = parentDoc.parentCommentId ? parentDoc.parentCommentId : parentDoc._id;
    }

    const comment = await CommunityComment.create({
      postId: post._id,
      authorId: req.user._id,
      parentCommentId: resolvedParent,
      content: cleanContent
    });

    post.commentCount = await CommunityComment.countDocuments({
      postId: post._id,
      moderationStatus: { $ne: 'removed' }
    });
    await post.save();

    const populated = await CommunityComment.findById(comment._id)
      .populate('authorId', 'name preferences.targetRole createdAt')
      .lean();

    return res.status(201).json({
      status: 'success',
      data: {
        comment: serializeComment(populated, req.user._id),
        commentCount: post.commentCount
      }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * DELETE /api/community/comments/:commentId
 */
export const deleteComment = async (req, res, next) => {
  try {
    const { commentId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(commentId)) {
      return res.status(400).json({ status: 'error', message: 'Invalid comment ID.' });
    }

    const comment = await CommunityComment.findOne({ _id: commentId, moderationStatus: { $ne: 'removed' } });
    if (!comment) {
      return res.status(404).json({ status: 'error', message: 'Comment not found.' });
    }
    if (String(comment.authorId) !== String(req.user._id)) {
      return res.status(403).json({ status: 'error', message: 'You can only delete your own comments.' });
    }

    comment.moderationStatus = 'removed';
    await comment.save();

    const commentCount = await CommunityComment.countDocuments({
      postId: comment.postId,
      moderationStatus: { $ne: 'removed' }
    });
    await CommunityPost.updateOne({ _id: comment.postId }, { $set: { commentCount } });

    return res.status(200).json({
      status: 'success',
      data: { commentCount }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/community/comments/:commentId/upvote
 */
export const toggleCommentUpvote = async (req, res, next) => {
  try {
    const { commentId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(commentId)) {
      return res.status(400).json({ status: 'error', message: 'Invalid comment ID.' });
    }

    const comment = await CommunityComment.findOne({ _id: commentId, moderationStatus: { $ne: 'removed' } });
    if (!comment) {
      return res.status(404).json({ status: 'error', message: 'Comment not found.' });
    }

    const uid = String(req.user._id);
    const idx = comment.upvotes.findIndex((x) => String(x) === uid);
    let hasUpvoted;

    if (idx !== -1) {
      comment.upvotes.splice(idx, 1);
      hasUpvoted = false;
    } else {
      comment.upvotes.push(req.user._id);
      hasUpvoted = true;
    }
    comment.upvoteCount = comment.upvotes.length;
    await comment.save();

    return res.status(200).json({
      status: 'success',
      data: {
        commentId: String(comment._id),
        upvoteCount: comment.upvoteCount,
        hasUpvoted
      }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/community/reports
 */
export const createReport = async (req, res, next) => {
  try {
    const { targetType, targetId, reason, details = '' } = req.body || {};
    if (!['post', 'comment'].includes(targetType)) {
      return res.status(400).json({ status: 'error', message: 'Invalid report target type.' });
    }
    if (!mongoose.Types.ObjectId.isValid(targetId)) {
      return res.status(400).json({ status: 'error', message: 'Invalid target ID.' });
    }
    if (!VALID_REASONS.has(reason)) {
      return res.status(400).json({ status: 'error', message: 'Please select a valid report reason.' });
    }

    const Model = targetType === 'post' ? CommunityPost : CommunityComment;
    const target = await Model.findOne({ _id: targetId, moderationStatus: { $ne: 'removed' } });
    if (!target) {
      return res.status(404).json({ status: 'error', message: `${targetType} not found.` });
    }

    try {
      await ContentReport.create({
        reporterId: req.user._id,
        targetType,
        targetId,
        reason,
        details: String(details || '').trim().slice(0, 500)
      });
    } catch (dupErr) {
      if (dupErr?.code === 11000) {
        return res.status(409).json({
          status: 'error',
          message: 'You have already reported this content.'
        });
      }
      throw dupErr;
    }

    const totalReports = await ContentReport.countDocuments({ targetType, targetId });
    target.reportCount = totalReports;
    if (totalReports >= FLAG_THRESHOLD && target.moderationStatus === 'visible') {
      target.moderationStatus = 'flagged';
    }
    await target.save();

    return res.status(201).json({
      status: 'success',
      data: {
        targetType,
        targetId: String(target._id),
        reportCount: totalReports,
        moderationStatus: target.moderationStatus
      },
      message: 'Report submitted for moderation review.'
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/community/users/:userId
 * Public profile summary (no private email/password/session info exposed)
 */
export const getPublicProfile = async (req, res, next) => {
  try {
    const { userId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(userId)) {
      return res.status(400).json({ status: 'error', message: 'Invalid user ID.' });
    }

    const user = await User.findById(userId)
      .select('name college preferences.targetRole privacySettings createdAt')
      .lean();
    if (!user) {
      return res.status(404).json({ status: 'error', message: 'User profile not found.' });
    }

    const isOwner = String(user._id) === String(req.user._id);
    if (!isOwner && user.privacySettings?.publicProfile === false) {
      return res.status(403).json({ status: 'error', message: 'This user has set their profile to private.' });
    }

    const posts = await CommunityPost.find({ authorId: user._id, moderationStatus: { $ne: 'removed' } })
      .sort({ createdAt: -1 })
      .limit(10)
      .populate('authorId', 'name preferences.targetRole createdAt')
      .lean();

    const totalUpvotes = posts.reduce((acc, p) => acc + (p.upvoteCount || 0), 0);
    const experiencesCount = posts.filter((p) => p.type === 'interview_experience').length;

    return res.status(200).json({
      status: 'success',
      data: {
        profile: {
          ...serializeAuthor(user),
          college: user.privacySettings?.showCollege === true ? user.college || '' : '',
          postsCount: posts.length,
          experiencesCount,
          totalUpvotes
        },
        posts: posts.map((p) => serializePost(p, req.user._id))
      }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/community/my-reports
 */
export const getMyReports = async (req, res, next) => {
  try {
    const reports = await ContentReport.find({ reporterId: req.user._id })
      .sort({ createdAt: -1 })
      .limit(30)
      .lean();

    return res.status(200).json({
      status: 'success',
      data: {
        reports: reports.map((r) => ({
          id: String(r._id),
          targetType: r.targetType,
          targetId: String(r.targetId),
          reason: r.reason,
          details: r.details,
          status: r.status,
          createdAt: r.createdAt
        }))
      }
    });
  } catch (error) {
    next(error);
  }
};
