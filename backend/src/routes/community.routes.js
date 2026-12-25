import express from 'express';
import authenticate from '../middleware/authenticate.js';
import {
  listPosts,
  getPostDetail,
  createPost,
  updatePost,
  deletePost,
  togglePostUpvote,
  addComment,
  deleteComment,
  toggleCommentUpvote,
  createReport,
  getPublicProfile,
  getMyReports
} from '../controllers/community.controller.js';

const router = express.Router();

router.use(authenticate);

router.get('/posts', listPosts);
router.post('/posts', createPost);
router.get('/posts/:id', getPostDetail);
router.patch('/posts/:id', updatePost);
router.delete('/posts/:id', deletePost);
router.post('/posts/:id/upvote', togglePostUpvote);
router.post('/posts/:id/comments', addComment);

router.delete('/comments/:commentId', deleteComment);
router.post('/comments/:commentId/upvote', toggleCommentUpvote);

router.post('/reports', createReport);
router.get('/my-reports', getMyReports);
router.get('/users/:userId', getPublicProfile);

export default router;
