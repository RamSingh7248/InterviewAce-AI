import express from 'express';
import { authenticate } from '../middleware/authenticate.js';
import {
  getPrepHubOverview,
  getPrepHubCategory,
  togglePrepHubTopic,
  recordPrepHubVisit
} from '../controllers/prepHub.controller.js';

const router = express.Router();

// Enforce authenticated user scope on all Prep Hub endpoints
router.use(authenticate);

router.get('/overview', getPrepHubOverview);
router.get('/categories/:categoryId', getPrepHubCategory);
router.put('/topics/:topicId/toggle', togglePrepHubTopic);
router.post('/topics/:topicId/visit', recordPrepHubVisit);

export default router;
