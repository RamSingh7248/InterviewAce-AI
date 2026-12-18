import express from 'express';
import authenticate from '../middleware/authenticate.js';
import {
  getSqlMeta,
  getSqlQuestions,
  getSqlQuestionBySlug,
  runSqlQuery,
  checkSqlAnswer,
  updateSqlProgress
} from '../controllers/sql.controller.js';

const router = express.Router();

router.use(authenticate);

router.get('/meta', getSqlMeta);
router.get('/questions', getSqlQuestions);
router.get('/questions/:slug', getSqlQuestionBySlug);
router.post('/questions/:slug/run', runSqlQuery);
router.post('/questions/:slug/check', checkSqlAnswer);
router.patch('/questions/:slug/progress', updateSqlProgress);

export default router;
