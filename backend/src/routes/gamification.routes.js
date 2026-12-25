import express from 'express';
import authenticate from '../middleware/authenticate.js';
import { getGamificationSummary, getLeaderboard } from '../controllers/gamification.controller.js';

const router = express.Router();

router.use(authenticate);

router.get('/summary', getGamificationSummary);
router.get('/leaderboard', getLeaderboard);

export default router;
