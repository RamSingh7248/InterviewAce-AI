import express from 'express';
import authenticate from '../middleware/authenticate.js';
import {
  getDsaMeta,
  getDsaProblems,
  getDsaProblemBySlug,
  updateDsaProgress,
  getDsaProblemSubmissions,
  runDsaCode,
  submitDsaSolution
} from '../controllers/dsa.controller.js';

const router = express.Router();

router.use(authenticate);

router.get('/meta', getDsaMeta);
router.get('/problems', getDsaProblems);
router.get('/problems/:slug', getDsaProblemBySlug);
router.patch('/problems/:slug/progress', updateDsaProgress);
router.get('/problems/:slug/submissions', getDsaProblemSubmissions);
router.post('/problems/:slug/run', runDsaCode);
router.post('/problems/:slug/submit', submitDsaSolution);

export default router;
