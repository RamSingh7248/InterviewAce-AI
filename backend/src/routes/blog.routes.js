import express from 'express';
import authenticate from '../middleware/authenticate.js';
import { listBlogs, getBlogArticle, updateBlogProgress } from '../controllers/gamification.controller.js';

const router = express.Router();

router.use(authenticate);

router.get('/', listBlogs);
router.get('/:slug', getBlogArticle);
router.patch('/:slug/progress', updateBlogProgress);

export default router;
