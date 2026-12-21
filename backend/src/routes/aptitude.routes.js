import express from 'express';
import authenticate from '../middleware/authenticate.js';
import {
  getAptitudeMeta,
  getAptitudeQuestions,
  getAptitudeQuestionBySlug,
  submitPracticeAnswer,
  updateAptitudeProgress,
  createMockTest,
  getAptitudeAttempts,
  getAptitudeAttemptById,
  submitMockTest
} from '../controllers/aptitude.controller.js';

const router = express.Router();

router.use(authenticate);

router.get('/meta', getAptitudeMeta);
router.get('/questions', getAptitudeQuestions);
router.get('/questions/:slug', getAptitudeQuestionBySlug);
router.post('/questions/:slug/answer', submitPracticeAnswer);
router.patch('/questions/:slug/progress', updateAptitudeProgress);

router.post('/mock-tests', createMockTest);
router.get('/attempts', getAptitudeAttempts);
router.get('/attempts/:id', getAptitudeAttemptById);
router.post('/attempts/:id/submit', submitMockTest);

export default router;
