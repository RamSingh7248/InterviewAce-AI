import assert from 'node:assert/strict';
import { normalizePrepPlanResponse } from '../utils/dashboard.js';
import { DASHBOARD_NAV_ITEMS } from '../utils/dashboardNavigation.js';

const task = { taskId: 'task_d1_1', isCompleted: false, deepLink: '/interview/setup' };
const days = [{ dayNumber: 1, tasks: [task] }];
const payload = {
  status: 'success',
  data: {
    plan: { durationDays: 7, days, progressPercentage: 0, streakCount: 0 },
    currentDayNumber: 1,
    todayTasks: [task],
    streakCount: 0
  }
};

const normalized = normalizePrepPlanResponse(payload);
assert.equal(normalized.currentDay, 1);
assert.equal(normalized.totalDays, 7);
assert.equal(normalized.schedule[0].tasks[0].isCompleted, false);
assert.equal(normalized.schedule[0].tasks[0].deepLink, '/interview/setup');
assert.equal(normalized.progressPercentage, 0);
assert.equal(normalizePrepPlanResponse({ status: 'success', data: null }), null);

assert.equal(DASHBOARD_NAV_ITEMS.length, 19, 'Dashboard exposes all requested navigation destinations.');
assert.ok(DASHBOARD_NAV_ITEMS.every((item) => item.label && item.to.startsWith('/')), 'Every navigation item has a label and local route.');
assert.equal(new Set(DASHBOARD_NAV_ITEMS.map((item) => item.feature)).size, DASHBOARD_NAV_ITEMS.length, 'Navigation feature keys are unique.');
assert.ok(DASHBOARD_NAV_ITEMS.some((item) => item.to === '/plan'), 'Study Planner points to the implemented planner route.');

console.log('Dashboard data and navigation: 10 checks passed.');
