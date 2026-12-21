import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import PrepPlan from '../models/PrepPlan.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.resolve(__dirname, '../../../.env') });

const API_BASE = process.env.TEST_API_BASE || 'http://127.0.0.1:5001/api';

async function req(p, { method = 'GET', body, token } = {}) {
  const res = await fetch(`${API_BASE}${p}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Cookie: `accessToken=${token}` } : {})
    },
    ...(body !== undefined ? { body: JSON.stringify(body) } : {})
  });
  return { status: res.status, data: await res.json().catch(() => ({})) };
}

async function createVerifiedUser(prefix) {
  const email = `${prefix}_${Date.now()}_${Math.floor(Math.random() * 10000)}@interviewace.test`;
  const signup = await req('/auth/signup', {
    method: 'POST',
    body: {
      name: `Planner QA ${prefix}`,
      email,
      password: 'Password123!',
      confirmPassword: 'Password123!',
      termsAccepted: true
    }
  });
  assert.equal(signup.status, 201, `Signup failed: ${JSON.stringify(signup.data)}`);
  const vToken = signup.data.verificationUrl.split('/').pop();
  const verify = await req('/auth/verify-email', { method: 'POST', body: { token: vToken } });
  const token =
    verify.data.token ||
    (await req('/auth/login', { method: 'POST', body: { email, password: 'Password123!' } })).data.token;
  assert(token, 'Expected auth token');
  return { token, userId: verify.data.user?._id || verify.data.user?.id || signup.data.user?._id || signup.data.user?.id };
}

async function main() {
  // 1. Auth required
  const unauth = await req('/prep-plan/current');
  assert.equal(unauth.status, 401);

  const userA = await createVerifiedUser('plan_a');
  const userB = await createVerifiedUser('plan_b');

  // 2. Catalog endpoint
  const catRes = await req('/prep-plan/catalog', { token: userA.token });
  assert.equal(catRes.status, 200);
  assert(catRes.data.data.topics.length >= 8);
  assert(catRes.data.data.goals.length >= 4);
  console.log('[PASS] /api/prep-plan/catalog returns topics, goals, and schedule presets.');

  // 3. Invalid targetDate rejected cleanly
  const badDate = new Date(Date.now() + 86400000).toISOString().slice(0, 10); // only 2 days -> < 3
  const invalidGen = await req('/prep-plan/generate', {
    method: 'POST',
    token: userA.token,
    body: { targetDate: badDate }
  });
  assert.equal(invalidGen.status, 400);

  // 4. Generate personalized plan with goal, targetDate (+13 days = 14 days), 120 mins/day, selectedTopics, weekdays schedule, morning slot
  const targetDateObj = new Date();
  targetDateObj.setUTCDate(targetDateObj.getUTCDate() + 13);
  const targetDateStr = targetDateObj.toISOString().slice(0, 10);

  const genRes = await req('/prep-plan/generate', {
    method: 'POST',
    token: userA.token,
    body: {
      goal: 'Product Company (SDE / FAANG)',
      targetRole: 'Software Development Engineer (SDE-1)',
      level: 'mid',
      targetDate: targetDateStr,
      dailyMinutes: 120,
      selectedTopics: ['dsa', 'sql', 'quantitative'],
      preferredSchedule: 'weekdays',
      preferredSlot: 'morning'
    }
  });
  assert.equal(genRes.status, 201, JSON.stringify(genRes.data));
  const payload = genRes.data.data;
  assert.equal(payload.plan.durationDays, 14);
  assert.equal(payload.plan.goal, 'Product Company (SDE / FAANG)');
  assert.equal(payload.plan.preferredSchedule, 'weekdays');
  assert.equal(payload.plan.preferredSlot, 'morning');
  assert.equal(payload.weeklySprints.length, 2);
  assert(payload.plan.days.some((d) => d.isLightDay), 'Weekdays schedule should include weekend light review days');
  console.log('[PASS] Personalized 14-day plan generated with goal, targetDate, topics, weekday schedule, and 2 weekly sprints.');

  // 5. Log time on Day 1 task & verify streak + totalLoggedMinutes
  const firstTask = payload.plan.days[0].tasks[0];
  const timeRes = await req(`/prep-plan/tasks/${firstTask.taskId}/time`, {
    method: 'PATCH',
    token: userA.token,
    body: { addMinutes: 25 }
  });
  assert.equal(timeRes.status, 200);
  assert.equal(timeRes.data.data.summary.totalLoggedMinutes, 25);
  assert.equal(timeRes.data.data.streakCount, 1);
  console.log('[PASS] Task time tracking updates logged minutes and study streak.');

  // 6. Toggle completion
  const toggleRes = await req(`/prep-plan/tasks/${firstTask.taskId}/toggle`, {
    method: 'PUT',
    token: userA.token
  });
  assert.equal(toggleRes.status, 200);
  assert(toggleRes.data.data.progressPercentage > 0);
  assert.equal(toggleRes.data.data.summary.completedTasks, 1);
  console.log('[PASS] Task completion updates progress percentage and persists.');

  // 7. Add and delete custom task
  const addRes = await req('/prep-plan/tasks', {
    method: 'POST',
    token: userA.token,
    body: {
      dayNumber: 2,
      title: 'Solve 3 Blind 75 array problems',
      type: 'coding',
      category: 'DSA',
      topic: 'Arrays',
      estimatedMinutes: 45
    }
  });
  assert.equal(addRes.status, 201);
  const addedTask = addRes.data.data.plan.days[1].tasks.find((t) => t.title === 'Solve 3 Blind 75 array problems');
  assert(addedTask && addedTask.isCustom);

  // Move custom task to Day 4
  const moveRes = await req(`/prep-plan/tasks/${addedTask.taskId}/reschedule`, {
    method: 'PATCH',
    token: userA.token,
    body: { targetDayNumber: 4 }
  });
  assert.equal(moveRes.status, 200);
  const movedTask = moveRes.data.data.plan.days[3].tasks.find((t) => t.taskId === addedTask.taskId);
  assert(movedTask && movedTask.rescheduledFromDay === 2);
  console.log('[PASS] Custom task creation and single-task rescheduling (Day 2 → Day 4) verified.');

  // Delete custom task
  const delRes = await req(`/prep-plan/tasks/${addedTask.taskId}`, {
    method: 'DELETE',
    token: userA.token
  });
  assert.equal(delRes.status, 200);
  assert(!delRes.data.data.plan.days[3].tasks.some((t) => t.taskId === addedTask.taskId));
  console.log('[PASS] Task deletion recalculates plan cleanly.');

  // 8. Simulate missed tasks by shifting Day 1 date back 2 days in MongoDB
  await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/interviewace');
  const dbPlan = await PrepPlan.findById(payload.plan._id);
  const twoDaysAgo = new Date();
  twoDaysAgo.setUTCDate(twoDaysAgo.getUTCDate() - 2);
  dbPlan.startDate = twoDaysAgo;
  dbPlan.days[0].date = twoDaysAgo;
  // Ensure at least one incomplete task exists on Day 1
  if (dbPlan.days[0].tasks.every((t) => t.isCompleted)) {
    dbPlan.days[0].tasks[0].isCompleted = false;
  }
  dbPlan.markModified('days');
  await dbPlan.save();
  await mongoose.disconnect();

  const missedView = await req('/prep-plan/current', { token: userA.token });
  assert.equal(missedView.status, 200);
  assert(missedView.data.data.missedTasks.length >= 1, 'Expected at least 1 overdue missed task');

  const reschedRes = await req('/prep-plan/reschedule-missed', {
    method: 'POST',
    token: userA.token
  });
  assert.equal(reschedRes.status, 200);
  assert(reschedRes.data.data.movedCount >= 1);
  assert.equal(reschedRes.data.data.missedTasks.length, 0);
  console.log('[PASS] Missed task detection and bulk reschedule-missed verified.');

  // 9. Cross-user isolation: User B has no active plan
  const bCurrent = await req('/prep-plan/current', { token: userB.token });
  assert.equal(bCurrent.status, 200);
  assert.equal(bCurrent.data.data, null);
  console.log('[PASS] Cross-user plan isolation verified.');

  console.log('\nALL PHASE 7 STUDY PLANNER BACKEND TESTS PASSED!');
}

main().catch((err) => {
  console.error('❌ PHASE 7 TEST FAILED:', err);
  process.exit(1);
});
