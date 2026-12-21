import express from 'express';
import { authenticate } from '../middleware/authenticate.js';
import {
  getPlannerCatalog,
  createPlan,
  getCurrentPlan,
  toggleTask,
  updateTaskTime,
  moveTaskDay,
  rescheduleMissed,
  createCustomTask,
  removePlanTask,
  replanPlan
} from '../controllers/prepPlan.controller.js';

const router = express.Router();

router.use(authenticate);

router.get('/catalog', getPlannerCatalog);
router.post('/generate', createPlan);
router.get('/current', getCurrentPlan);
router.put('/tasks/:taskId/toggle', toggleTask);
router.patch('/tasks/:taskId/time', updateTaskTime);
router.patch('/tasks/:taskId/reschedule', moveTaskDay);
router.post('/tasks', createCustomTask);
router.delete('/tasks/:taskId', removePlanTask);
router.post('/reschedule-missed', rescheduleMissed);
router.post('/replan', replanPlan);

export default router;
