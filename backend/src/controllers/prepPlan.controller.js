import {
  PLANNER_TOPIC_CATALOG,
  PLANNER_GOAL_PRESETS,
  SCHEDULE_PRESETS,
  generatePrepPlan,
  getActivePrepPlan,
  toggleTaskCompletion,
  logTaskTime,
  rescheduleTask,
  rescheduleAllMissedTasks,
  addCustomTask,
  deletePlanTask,
  replanRemainingDays
} from '../services/prepPlan.service.js';

/**
 * GET /api/prep-plan/catalog
 */
export const getPlannerCatalog = async (req, res) => {
  return res.status(200).json({
    status: 'success',
    data: {
      topics: PLANNER_TOPIC_CATALOG,
      goals: PLANNER_GOAL_PRESETS,
      schedules: SCHEDULE_PRESETS
    }
  });
};

/**
 * POST /api/prep-plan/generate
 */
export const createPlan = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const {
      goal,
      targetRole,
      level,
      durationDays,
      targetDate,
      dailyMinutes,
      selectedTopics,
      preferredSchedule,
      studyDays,
      preferredSlot
    } = req.body || {};

    await generatePrepPlan({
      userId,
      goal: goal || 'Software Engineering Interview Prep',
      targetRole: targetRole || req.user.preferences?.targetRole || 'Software Engineer',
      level: level || 'fresher',
      durationDays: durationDays || 14,
      targetDate: targetDate || null,
      dailyMinutes: dailyMinutes || 60,
      selectedTopics: selectedTopics || [],
      preferredSchedule: preferredSchedule || 'daily',
      studyDays: studyDays || null,
      preferredSlot: preferredSlot || 'evening'
    });

    const activeDetails = await getActivePrepPlan(userId);
    return res.status(201).json({
      status: 'success',
      data: activeDetails
    });
  } catch (error) {
    if (error.message && /target interview date/i.test(error.message)) {
      return res.status(400).json({ status: 'error', message: error.message });
    }
    next(error);
  }
};

/**
 * GET /api/prep-plan/current
 */
export const getCurrentPlan = async (req, res, next) => {
  try {
    const planDetails = await getActivePrepPlan(req.user._id);
    return res.status(200).json({
      status: 'success',
      data: planDetails
    });
  } catch (error) {
    next(error);
  }
};

/**
 * PUT /api/prep-plan/tasks/:taskId/toggle
 */
export const toggleTask = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const { taskId } = req.params;
    const completed = req.body?.completed;

    if (!taskId) {
      return res.status(400).json({ status: 'error', message: 'Task ID is required.' });
    }
    if (completed !== undefined && typeof completed !== 'boolean') {
      return res.status(400).json({
        status: 'error',
        field: 'completed',
        message: 'Task completion must be true or false.'
      });
    }

    await toggleTaskCompletion(userId, taskId, completed);
    const activeDetails = await getActivePrepPlan(userId);
    return res.status(200).json({ status: 'success', data: activeDetails });
  } catch (error) {
    if (error.message && /not found/i.test(error.message)) {
      return res.status(404).json({ status: 'error', message: error.message });
    }
    next(error);
  }
};

/**
 * PATCH /api/prep-plan/tasks/:taskId/time
 */
export const updateTaskTime = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const { taskId } = req.params;
    const { addMinutes, setMinutes } = req.body || {};

    await logTaskTime(userId, taskId, { addMinutes, setMinutes });
    const activeDetails = await getActivePrepPlan(userId);
    return res.status(200).json({ status: 'success', data: activeDetails });
  } catch (error) {
    if (error.message && /not found/i.test(error.message)) {
      return res.status(404).json({ status: 'error', message: error.message });
    }
    if (error.message && /provide addminutes/i.test(error.message)) {
      return res.status(400).json({ status: 'error', message: error.message });
    }
    next(error);
  }
};

/**
 * PATCH /api/prep-plan/tasks/:taskId/reschedule
 */
export const moveTaskDay = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const { taskId } = req.params;
    const { targetDayNumber } = req.body || {};

    await rescheduleTask(userId, taskId, targetDayNumber);
    const activeDetails = await getActivePrepPlan(userId);
    return res.status(200).json({ status: 'success', data: activeDetails });
  } catch (error) {
    if (error.message && /not found/i.test(error.message)) {
      return res.status(404).json({ status: 'error', message: error.message });
    }
    if (error.message && /outside this plan/i.test(error.message)) {
      return res.status(400).json({ status: 'error', message: error.message });
    }
    next(error);
  }
};

/**
 * POST /api/prep-plan/reschedule-missed
 */
export const rescheduleMissed = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const { movedCount } = await rescheduleAllMissedTasks(userId);
    const activeDetails = await getActivePrepPlan(userId);
    return res.status(200).json({
      status: 'success',
      data: {
        ...activeDetails,
        movedCount
      }
    });
  } catch (error) {
    if (error.message && /no active preparation plan/i.test(error.message)) {
      return res.status(404).json({ status: 'error', message: error.message });
    }
    next(error);
  }
};

/**
 * POST /api/prep-plan/tasks
 */
export const createCustomTask = async (req, res, next) => {
  try {
    const userId = req.user._id;
    await addCustomTask(userId, req.body || {});
    const activeDetails = await getActivePrepPlan(userId);
    return res.status(201).json({ status: 'success', data: activeDetails });
  } catch (error) {
    if (error.message && /required|outside this plan/i.test(error.message)) {
      return res.status(400).json({ status: 'error', message: error.message });
    }
    next(error);
  }
};

/**
 * DELETE /api/prep-plan/tasks/:taskId
 */
export const removePlanTask = async (req, res, next) => {
  try {
    const userId = req.user._id;
    await deletePlanTask(userId, req.params.taskId);
    const activeDetails = await getActivePrepPlan(userId);
    return res.status(200).json({ status: 'success', data: activeDetails });
  } catch (error) {
    if (error.message && /not found/i.test(error.message)) {
      return res.status(404).json({ status: 'error', message: error.message });
    }
    next(error);
  }
};

/**
 * POST /api/prep-plan/replan
 */
export const replanPlan = async (req, res, next) => {
  try {
    const userId = req.user._id;
    await replanRemainingDays(userId);
    const activeDetails = await getActivePrepPlan(userId);
    return res.status(200).json({
      status: 'success',
      data: activeDetails
    });
  } catch (error) {
    next(error);
  }
};
