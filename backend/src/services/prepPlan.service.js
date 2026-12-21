/**
 * InterviewAce AI - Personalized Preparation Plan Service
 *
 * Generates deterministic study schedules (3–90 days, based on target interview date or preset)
 * prioritized by:
 * 1. Diagnostic assessment (for new users)
 * 2. Critical skill gaps (weakest topics first from SkillProfile)
 * 3. User-selected focus topics, daily study hours, and preferred weekly schedule
 * 4. Spaced revision of previously missed questions
 * 5. Weekly sprints, missed-task recovery, time tracking, streaks, and calendar view data
 */

import PrepPlan from '../models/PrepPlan.js';
import SkillProfile from '../models/SkillProfile.js';
import Interview from '../models/Interview.js';
import Question from '../models/Question.js';
import { getRequirementsForRole } from '../data/roleRequirements.js';

export const PLANNER_TOPIC_CATALOG = [
  { id: 'dsa', label: 'Data Structures & Algorithms', category: 'DSA', topic: 'Arrays, Strings, Trees & DP', taskType: 'coding', deepLink: '/dsa' },
  { id: 'sql', label: 'SQL & Databases', category: 'SQL/DBMS', topic: 'JOINs, Window Functions & ACID', taskType: 'study', deepLink: '/sql' },
  { id: 'system-design', label: 'System Design', category: 'System Design', topic: 'Scalability, Caching & Architecture', taskType: 'study', deepLink: '/prep-hub/system-design' },
  { id: 'core-cs', label: 'Core CS (OS, CN, OOP)', category: 'Operating Systems', topic: 'OS Processes, Networking & OOP', taskType: 'study', deepLink: '/prep-hub/operating-systems' },
  { id: 'quantitative', label: 'Quantitative Aptitude', category: 'Aptitude', topic: 'Percentages, Probability & Algebra', taskType: 'aptitude', deepLink: '/aptitude/quantitative' },
  { id: 'logical', label: 'Logical Reasoning', category: 'Aptitude', topic: 'Puzzles, Seating & Syllogisms', taskType: 'aptitude', deepLink: '/aptitude/logical' },
  { id: 'verbal', label: 'Verbal Ability', category: 'Aptitude', topic: 'Reading Comprehension & Grammar', taskType: 'aptitude', deepLink: '/aptitude/verbal' },
  { id: 'java-backend', label: 'Java & Backend', category: 'Java', topic: 'Core Java, Concurrency & APIs', taskType: 'study', deepLink: '/interview/setup?category=Java' },
  { id: 'javascript-react', label: 'JavaScript & React', category: 'React', topic: 'Hooks, State & Performance', taskType: 'study', deepLink: '/interview/setup?category=React' },
  { id: 'behavioral', label: 'Behavioral & HR', category: 'Behavioral', topic: 'STAR Stories & Leadership', taskType: 'practice_mock', deepLink: '/interview/setup?category=Behavioral' }
];

export const PLANNER_GOAL_PRESETS = [
  'Campus Placement Preparation',
  'Product Company (SDE / FAANG)',
  'Backend Engineer Role Switch',
  'Full Stack Developer Interview',
  'System Design & Architecture Prep',
  'General Interview Readiness'
];

export const SCHEDULE_PRESETS = {
  daily: { label: 'Every Day (7 days/week)', days: [0, 1, 2, 3, 4, 5, 6] },
  weekdays: { label: 'Weekdays Focus (Mon–Fri)', days: [1, 2, 3, 4, 5] },
  weekends: { label: 'Weekend Intensive (Sat–Sun)', days: [0, 6] },
  custom: { label: 'Custom Study Days', days: [1, 2, 3, 4, 5] }
};

const TOPIC_BY_ID = new Map(PLANNER_TOPIC_CATALOG.map((item) => [item.id, item]));

const CANONICAL_RESOURCES = {
  Java: ['Effective Java by Joshua Bloch', 'Java Concurrency in Practice by Brian Goetz', 'Oracle Official Java Docs'],
  Python: ['Fluent Python by Luciano Ramalho', 'Official Python 3 Documentation'],
  JavaScript: ["You Don't Know JS by Kyle Simpson", 'MDN Web Docs JavaScript Guide'],
  React: ['Official React Documentation (react.dev)', 'Learning React by Alex Banks'],
  'Node.js': ['Node.js Official Documentation', 'Node.js Design Patterns by Mario Casciaro'],
  DSA: ['Cracking the Coding Interview by Gayle Laakmann McDowell', 'Introduction to Algorithms (CLRS)', 'Grokking Algorithms by Aditya Bhargava'],
  'SQL/DBMS': ['Database System Concepts by Silberschatz & Korth', 'PostgreSQL Official Documentation', 'SQL Antipatterns by Bill Karwin'],
  'System Design': ['Designing Data-Intensive Applications by Martin Kleppmann', 'System Design Interview by Alex Xu (Vol 1 & 2)'],
  'Distributed Systems': ['Designing Data-Intensive Applications by Martin Kleppmann', 'Distributed Systems: Principles and Paradigms by Tanenbaum'],
  'Web Security': ['OWASP Top 10 Security Guide', "Web Application Hacker's Handbook by Dafydd Stuttard"],
  'Docker & Kubernetes': ['Kubernetes in Action by Marko Luksa', 'Docker Deep Dive by Nigel Poulton'],
  'Operating Systems': ['Operating System Concepts by Silberschatz & Galvin'],
  'Computer Networks': ['Computer Networking: A Top-Down Approach by Kurose & Ross'],
  'Git & Version Control': ['Pro Git by Scott Chacon & Ben Straub', 'Official Git Documentation'],
  Aptitude: ['Quantitative Aptitude by R.S. Aggarwal (Concept Reference)', 'InterviewAce Aptitude Timed Mocks'],
  Behavioral: ['STAR Interview Framework Guide', 'Cracking the Coding Interview Behavioral Chapter']
};

export const getCanonicalResources = (category) => {
  return CANONICAL_RESOURCES[category] || [
    'Official Language & Framework Reference Documentation',
    'Standard Technical Interview Guide'
  ];
};

const utcDayStart = (value) => {
  const date = new Date(value);
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
};

const utcDayKey = (value) => utcDayStart(value).toISOString().slice(0, 10);

export const calculateCurrentPlanStreak = (activityDates = [], now = new Date()) => {
  const activeDays = new Set(
    activityDates
      .map((activityDate) => new Date(activityDate))
      .filter((date) => Number.isFinite(date.getTime()))
      .map(utcDayKey)
  );
  const today = utcDayStart(now);
  const cursor = new Date(today.getTime());

  if (!activeDays.has(utcDayKey(cursor))) {
    cursor.setUTCDate(cursor.getUTCDate() - 1);
    if (!activeDays.has(utcDayKey(cursor))) return 0;
  }

  let streak = 0;
  while (activeDays.has(utcDayKey(cursor))) {
    streak += 1;
    cursor.setUTCDate(cursor.getUTCDate() - 1);
  }
  return streak;
};

const recordPlanActivity = (plan, activityDate = new Date()) => {
  const dayStart = utcDayStart(activityDate);
  const activityDates = plan.activityDates || [];
  if (!activityDates.some((existingDate) => utcDayKey(existingDate) === utcDayKey(dayStart))) {
    activityDates.push(dayStart);
  }
  plan.activityDates = activityDates;
  plan.streakCount = calculateCurrentPlanStreak(activityDates, activityDate);
  plan.lastActivityDate = activityDate;
};

const resolveStudyDays = (preferredSchedule, customStudyDays) => {
  if (preferredSchedule === 'custom' && Array.isArray(customStudyDays)) {
    const cleaned = [...new Set(customStudyDays.map((d) => Number(d)).filter((d) => Number.isInteger(d) && d >= 0 && d <= 6))].sort();
    return cleaned.length > 0 ? cleaned : [0, 1, 2, 3, 4, 5, 6];
  }
  return SCHEDULE_PRESETS[preferredSchedule]?.days || [0, 1, 2, 3, 4, 5, 6];
};

const deepLinkForCategoryTopic = (category, topic, taskType = 'study') => {
  const catLower = (category || '').toLowerCase();
  if (catLower.includes('dsa') || taskType === 'coding') return '/dsa';
  if (catLower.includes('sql') || catLower.includes('database')) return '/sql';
  if (catLower.includes('aptitude')) {
    const t = (topic || '').toLowerCase();
    if (t.includes('puzzle') || t.includes('seating') || t.includes('syllogism') || t.includes('logic')) return '/aptitude/logical';
    if (t.includes('reading') || t.includes('grammar') || t.includes('verbal')) return '/aptitude/verbal';
    return '/aptitude/quantitative';
  }
  if (taskType === 'practice_mock') {
    return `/interview/setup?category=${encodeURIComponent(category || 'DSA')}&topic=${encodeURIComponent(topic || '')}`;
  }
  return '/prep-hub';
};

export const fetchStudyNotesForTopic = async (category, topic) => {
  const query = {};
  if (category) query.category = new RegExp(`^${category.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i');
  if (topic) query.topic = new RegExp(topic.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');

  const questions = await Question.find(query)
    .sort({ importance: -1 })
    .limit(3)
    .select('questionText expectedKeyPoints referenceAnswer hints')
    .lean();

  const keyPointsSet = new Set();
  let snippet = '';

  for (const q of questions) {
    if (Array.isArray(q.expectedKeyPoints)) {
      q.expectedKeyPoints.forEach((kp) => kp && keyPointsSet.add(kp));
    }
    if (!snippet && q.referenceAnswer && q.referenceAnswer.length > 20) {
      snippet = q.referenceAnswer.slice(0, 320) + (q.referenceAnswer.length > 320 ? '...' : '');
    }
  }

  return {
    keyPoints: Array.from(keyPointsSet).slice(0, 6),
    idealAnswerSnippet: snippet || `Review fundamental principles, edge-case behavior, and trade-offs for ${topic}.`,
    suggestedResources: getCanonicalResources(category)
  };
};

/**
 * Generate a complete, deterministic personalized study plan
 */
export const generatePrepPlan = async ({
  userId,
  goal = 'Software Engineering Interview Prep',
  targetRole = 'Software Engineer',
  level = 'fresher',
  durationDays = 14,
  targetDate = null,
  dailyMinutes = 60,
  selectedTopics = [],
  preferredSchedule = 'daily',
  studyDays = null,
  preferredSlot = 'evening'
}) => {
  if (!userId) throw new Error('User ID is required to generate preparation plan.');

  const now = new Date();
  const todayUtc = utcDayStart(now);
  let parsedTargetDate = null;
  let parsedDuration = Number(durationDays);

  if (targetDate) {
    const candidate = utcDayStart(targetDate);
    if (Number.isFinite(candidate.getTime())) {
      const diffDays = Math.floor((candidate.getTime() - todayUtc.getTime()) / 86400000) + 1;
      if (diffDays >= 3 && diffDays <= 90) {
        parsedTargetDate = candidate;
        parsedDuration = diffDays;
      } else {
        throw new Error('Target interview date must be between 3 and 90 days from today.');
      }
    }
  }

  if (!Number.isInteger(parsedDuration) || parsedDuration < 3 || parsedDuration > 90) {
    parsedDuration = 14;
  }

  const parsedDailyMins = Math.max(30, Math.min(480, parseInt(dailyMinutes, 10) || 60));
  const safeSchedule = ['daily', 'weekdays', 'weekends', 'custom'].includes(preferredSchedule)
    ? preferredSchedule
    : 'daily';
  const resolvedStudyDays = resolveStudyDays(safeSchedule, studyDays);
  const studyDaySet = new Set(resolvedStudyDays);
  const safeSlot = ['morning', 'afternoon', 'evening', 'night'].includes(preferredSlot)
    ? preferredSlot
    : 'evening';
  const cleanSelectedTopics = Array.isArray(selectedTopics)
    ? [...new Set(selectedTopics.map((id) => String(id).trim()).filter((id) => TOPIC_BY_ID.has(id)))]
    : [];

  // 1. Fetch user's SkillProfile and past interviews
  const [skillProfile, pastInterviews] = await Promise.all([
    SkillProfile.findOne({ userId }).lean(),
    Interview.find({ userId, status: 'completed' })
      .sort({ createdAt: -1 })
      .limit(10)
      .select('category finalScore questions.topic questions.evaluation questions.questionText questions.difficulty')
      .lean()
  ]);

  const completedSessionsCount = pastInterviews.length || skillProfile?.completedSessionsCount || 0;
  const isDiagnosticNeeded = completedSessionsCount === 0;

  // 2. Role requirements + skill gaps + user-selected topics
  const roleReqs = getRequirementsForRole(targetRole);
  const requiredSkills = roleReqs.skills || [];
  let prioritizedTopics = [];

  if (!isDiagnosticNeeded && skillProfile?.topics?.length > 0) {
    const sortedGaps = [...skillProfile.topics].sort((a, b) => a.emaScore - b.emaScore);
    prioritizedTopics = sortedGaps.map((g) => ({
      category: g.category,
      topic: g.topic,
      emaScore: g.emaScore,
      taskType: g.category?.toLowerCase().includes('dsa') ? 'coding' : 'study',
      deepLink: deepLinkForCategoryTopic(g.category, g.topic)
    }));
  }

  for (const tid of cleanSelectedTopics) {
    const meta = TOPIC_BY_ID.get(tid);
    if (
      meta &&
      !prioritizedTopics.some(
        (t) => t.category.toLowerCase() === meta.category.toLowerCase() && t.topic.toLowerCase() === meta.topic.toLowerCase()
      )
    ) {
      prioritizedTopics.push({
        category: meta.category,
        topic: meta.topic,
        emaScore: 0,
        taskType: meta.taskType,
        deepLink: meta.deepLink
      });
    }
  }

  for (const req of requiredSkills) {
    if (
      !prioritizedTopics.some(
        (t) => t.category.toLowerCase() === req.category.toLowerCase() && t.topic.toLowerCase() === req.topic.toLowerCase()
      )
    ) {
      prioritizedTopics.push({
        category: req.category,
        topic: req.topic,
        emaScore: 0,
        taskType: req.category?.toLowerCase().includes('dsa') ? 'coding' : 'study',
        deepLink: deepLinkForCategoryTopic(req.category, req.topic)
      });
    }
  }

  if (prioritizedTopics.length === 0) {
    prioritizedTopics = [
      { category: 'DSA', topic: 'Arrays, Strings & Two Pointers', emaScore: 0, taskType: 'coding', deepLink: '/dsa' },
      { category: 'Java', topic: 'Core Java & JVM Internals', emaScore: 0, taskType: 'study', deepLink: '/prep-hub' },
      { category: 'SQL/DBMS', topic: 'JOINs & Query Optimization', emaScore: 0, taskType: 'study', deepLink: '/sql' },
      { category: 'System Design', topic: 'High-Level Architecture & Scaling', emaScore: 0, taskType: 'study', deepLink: '/prep-hub/system-design' }
    ];
  }

  const missedQuestions = [];
  for (const session of pastInterviews) {
    if (Array.isArray(session.questions)) {
      for (const q of session.questions) {
        if (q.evaluation && typeof q.evaluation.score === 'number' && q.evaluation.score < 6) {
          missedQuestions.push({
            questionText: q.questionText,
            category: q.category || session.category,
            topic: q.topic || 'General'
          });
        }
      }
    }
  }

  // 3. Build day-by-day schedule respecting preferred study days
  const days = [];
  let topicCursor = 0;

  for (let dayNum = 1; dayNum <= parsedDuration; dayNum += 1) {
    const dayDate = new Date(todayUtc.getTime() + (dayNum - 1) * 86400000);
    const weekday = dayDate.getUTCDay();
    const isActiveStudyDay = dayNum === 1 || studyDaySet.has(weekday);
    const tasks = [];

    if (!isActiveStudyDay) {
      tasks.push({
        taskId: `task_d${dayNum}_1`,
        title: 'Light Rest-Day Flashcard Recap & Mistake Log Review',
        type: 'revision',
        category: 'General',
        topic: 'Spaced Recap',
        estimatedMinutes: 15,
        actualMinutes: 0,
        isCompleted: false,
        deepLink: '/prep-hub',
        studyNotes: {
          keyPoints: ['Keep momentum light without burning out', 'Skim notes from your last active sprint day'],
          idealAnswerSnippet: 'Spend 15 minutes reviewing key formulas, patterns, or one concept note from earlier this week.',
          suggestedResources: ['InterviewAce Prep Hub Notes']
        }
      });
      days.push({
        dayNumber: dayNum,
        date: dayDate,
        theme: 'Light Review & Recovery Day',
        isLightDay: true,
        tasks
      });
      continue;
    }

    if (dayNum === 1 && isDiagnosticNeeded) {
      const diagCategory = prioritizedTopics[0]?.category || requiredSkills[0]?.category || 'Java';
      const diagTopic = prioritizedTopics[0]?.topic || requiredSkills[0]?.topic || 'Core Engineering Baseline';
      tasks.push({
        taskId: `task_d${dayNum}_1`,
        title: `Initial Technical Diagnostic Assessment (${diagCategory})`,
        type: 'diagnostic',
        category: diagCategory,
        topic: diagTopic,
        estimatedMinutes: Math.min(parsedDailyMins, 45),
        actualMinutes: 0,
        isCompleted: false,
        targetScore: 60,
        deepLink: `/interview/setup?category=${encodeURIComponent(diagCategory)}&mode=diagnostic`,
        studyNotes: {
          keyPoints: ['Establishes initial evidence-based proficiency score', 'Calibrates subsequent daily topics to your exact level'],
          idealAnswerSnippet: 'Take this initial assessment under timed interview conditions without external notes.',
          suggestedResources: getCanonicalResources(diagCategory)
        }
      });

      if (parsedDailyMins >= 60) {
        const second = prioritizedTopics[1] || prioritizedTopics[0];
        tasks.push({
          taskId: `task_d${dayNum}_2`,
          title: `Warm-Up Practice: ${second.topic}`,
          type: second.taskType === 'aptitude' ? 'aptitude' : 'coding',
          category: second.category,
          topic: second.topic,
          estimatedMinutes: Math.max(20, parsedDailyMins - Math.min(parsedDailyMins, 45)),
          actualMinutes: 0,
          isCompleted: false,
          deepLink: second.deepLink || '/dsa'
        });
      }

      days.push({
        dayNumber: dayNum,
        date: dayDate,
        theme: `Diagnostic Kickoff (${diagCategory})`,
        isLightDay: false,
        tasks
      });
      continue;
    }

    if ((dayNum === 4 || dayNum === 8 || dayNum === 16 || dayNum === 24) && missedQuestions.length > 0) {
      const revCategory = missedQuestions[0].category;
      tasks.push({
        taskId: `task_d${dayNum}_1`,
        title: `Spaced Revision: Target Missed Concepts in ${revCategory}`,
        type: 'revision',
        category: revCategory,
        topic: missedQuestions[0].topic,
        estimatedMinutes: Math.round(parsedDailyMins * 0.45),
        actualMinutes: 0,
        isCompleted: false,
        targetScore: 75,
        deepLink: `/interview/setup?category=${encodeURIComponent(revCategory)}&isRevision=true`,
        studyNotes: {
          keyPoints: ['Re-visit questions where previous scores fell below threshold', 'Reinforce memory retention and correct misconceptions'],
          idealAnswerSnippet: 'Focus on explaining the trade-offs and edge cases you missed during earlier sessions.',
          suggestedResources: getCanonicalResources(revCategory)
        }
      });

      tasks.push({
        taskId: `task_d${dayNum}_2`,
        title: `Rapid Practice Mock: ${revCategory} Review`,
        type: 'practice_mock',
        category: revCategory,
        topic: missedQuestions[0].topic,
        estimatedMinutes: Math.round(parsedDailyMins * 0.55),
        actualMinutes: 0,
        isCompleted: false,
        targetScore: 75,
        deepLink: `/interview/setup?category=${encodeURIComponent(revCategory)}&topic=${encodeURIComponent(missedQuestions[0].topic)}`
      });

      days.push({
        dayNumber: dayNum,
        date: dayDate,
        theme: `Spaced Revision & Reinforcement (${revCategory})`,
        isLightDay: false,
        tasks
      });
      continue;
    }

    if (dayNum % 4 === 3) {
      const wantsAptitude = cleanSelectedTopics.some((t) => ['quantitative', 'logical', 'verbal'].includes(t)) && dayNum % 8 === 7;
      if (wantsAptitude) {
        const aptChoice = cleanSelectedTopics.find((t) => ['quantitative', 'logical', 'verbal'].includes(t));
        const aptMeta = TOPIC_BY_ID.get(aptChoice);
        tasks.push({
          taskId: `task_d${dayNum}_1`,
          title: `Timed Mock Test: ${aptMeta.label}`,
          type: 'aptitude',
          category: 'Aptitude',
          topic: aptMeta.topic,
          estimatedMinutes: parsedDailyMins,
          actualMinutes: 0,
          isCompleted: false,
          targetScore: 70,
          deepLink: `${aptMeta.deepLink}?tab=mock`
        });
        days.push({
          dayNumber: dayNum,
          date: dayDate,
          theme: `Aptitude Sprint: ${aptMeta.label}`,
          isLightDay: false,
          tasks
        });
        continue;
      }

      tasks.push({
        taskId: `task_d${dayNum}_1`,
        title: 'Live Coding Studio: Algorithmic Problem Solving',
        type: 'coding',
        category: 'DSA',
        topic: 'Algorithms & Problem Solving',
        estimatedMinutes: parsedDailyMins,
        actualMinutes: 0,
        isCompleted: false,
        targetScore: 70,
        deepLink: '/dsa',
        studyNotes: {
          keyPoints: ['Time complexity analysis', 'Space complexity constraints', 'Handling empty arrays, null inputs, and edge cases'],
          idealAnswerSnippet: 'First state your brute force approach, then optimize with two pointers, sliding window, or hash maps.',
          suggestedResources: CANONICAL_RESOURCES.DSA
        }
      });

      days.push({
        dayNumber: dayNum,
        date: dayDate,
        theme: 'Live Coding & Data Structures Round',
        isLightDay: false,
        tasks
      });
      continue;
    }

    const currentTopicObj = prioritizedTopics[topicCursor % prioritizedTopics.length];
    topicCursor += 1;
    const studyNotes = await fetchStudyNotesForTopic(currentTopicObj.category, currentTopicObj.topic);

    const studyTime = Math.max(15, Math.round(parsedDailyMins * 0.4));
    const practiceTime = Math.max(20, parsedDailyMins - studyTime);

    tasks.push({
      taskId: `task_d${dayNum}_1`,
      title: `Concept Deep-Dive: ${currentTopicObj.topic}`,
      type: currentTopicObj.taskType === 'aptitude' ? 'aptitude' : 'study',
      category: currentTopicObj.category,
      topic: currentTopicObj.topic,
      estimatedMinutes: studyTime,
      actualMinutes: 0,
      isCompleted: false,
      deepLink: currentTopicObj.deepLink || deepLinkForCategoryTopic(currentTopicObj.category, currentTopicObj.topic, 'study'),
      studyNotes
    });

    tasks.push({
      taskId: `task_d${dayNum}_2`,
      title:
        currentTopicObj.taskType === 'aptitude'
          ? `Timed Practice Set: ${currentTopicObj.topic}`
          : `Adaptive Practice Interview: ${currentTopicObj.topic}`,
      type: currentTopicObj.taskType === 'aptitude' ? 'aptitude' : 'practice_mock',
      category: currentTopicObj.category,
      topic: currentTopicObj.topic,
      estimatedMinutes: practiceTime,
      actualMinutes: 0,
      isCompleted: false,
      targetScore: 70,
      deepLink:
        currentTopicObj.taskType === 'aptitude'
          ? `${currentTopicObj.deepLink || '/aptitude/quantitative'}?tab=mock`
          : `/interview/setup?category=${encodeURIComponent(currentTopicObj.category)}&topic=${encodeURIComponent(currentTopicObj.topic)}`
    });

    days.push({
      dayNumber: dayNum,
      date: dayDate,
      theme: `${currentTopicObj.category}: ${currentTopicObj.topic}`,
      isLightDay: false,
      tasks
    });
  }

  await PrepPlan.updateMany({ userId, status: 'active' }, { status: 'abandoned' });

  const plan = await PrepPlan.create({
    userId,
    goal: String(goal || 'Software Engineering Interview Prep').trim().slice(0, 120),
    targetRole: String(targetRole || 'Software Engineer').trim(),
    level,
    durationDays: parsedDuration,
    targetDate: parsedTargetDate || new Date(todayUtc.getTime() + (parsedDuration - 1) * 86400000),
    dailyMinutes: parsedDailyMins,
    selectedTopics: cleanSelectedTopics,
    preferredSchedule: safeSchedule,
    studyDays: resolvedStudyDays,
    preferredSlot: safeSlot,
    status: 'active',
    startDate: todayUtc,
    days,
    streakCount: 0,
    progressPercentage: 0,
    replanCount: 0
  });

  return plan;
};

/**
 * Compute derived analytics (weekly sprints, missed tasks, time totals, topic breakdown)
 */
const buildPlanView = (plan, now = new Date()) => {
  const todayUtc = utcDayStart(now);
  const startUtc = utcDayStart(plan.startDate);
  const diffDays = Math.floor((todayUtc.getTime() - startUtc.getTime()) / 86400000);
  const currentDayIndex = Math.min(plan.days.length - 1, Math.max(0, diffDays));
  const currentDay = plan.days[currentDayIndex] || plan.days[0];
  const streakCount = calculateCurrentPlanStreak(plan.activityDates || [], now);
  plan.streakCount = streakCount;

  let totalTasks = 0;
  let completedTasks = 0;
  let totalPlannedMinutes = 0;
  let totalLoggedMinutes = 0;
  const missedTasks = [];
  const topicBuckets = new Map();

  for (const day of plan.days) {
    const isPastDay = utcDayStart(day.date).getTime() < todayUtc.getTime();
    for (const task of day.tasks) {
      totalTasks += 1;
      totalPlannedMinutes += task.estimatedMinutes || 0;
      totalLoggedMinutes += task.actualMinutes || 0;

      if (task.isCompleted) {
        completedTasks += 1;
      } else if (isPastDay) {
        missedTasks.push({
          taskId: task.taskId,
          title: task.title,
          type: task.type,
          category: task.category,
          topic: task.topic,
          estimatedMinutes: task.estimatedMinutes,
          actualMinutes: task.actualMinutes || 0,
          dayNumber: day.dayNumber,
          date: day.date,
          deepLink: task.deepLink
        });
      }

      const key = task.category || 'General';
      if (!topicBuckets.has(key)) {
        topicBuckets.set(key, {
          category: key,
          totalTasks: 0,
          completedTasks: 0,
          plannedMinutes: 0,
          loggedMinutes: 0
        });
      }
      const bucket = topicBuckets.get(key);
      bucket.totalTasks += 1;
      if (task.isCompleted) bucket.completedTasks += 1;
      bucket.plannedMinutes += task.estimatedMinutes || 0;
      bucket.loggedMinutes += task.actualMinutes || 0;
    }
  }

  // Build 7-day weekly sprints
  const weeklySprints = [];
  for (let startIdx = 0; startIdx < plan.days.length; startIdx += 7) {
    const slice = plan.days.slice(startIdx, startIdx + 7);
    const weekNumber = Math.floor(startIdx / 7) + 1;
    let wTotal = 0;
    let wDone = 0;
    let wPlanned = 0;
    let wLogged = 0;
    let wMissed = 0;

    for (const d of slice) {
      const isPast = utcDayStart(d.date).getTime() < todayUtc.getTime();
      for (const t of d.tasks) {
        wTotal += 1;
        wPlanned += t.estimatedMinutes || 0;
        wLogged += t.actualMinutes || 0;
        if (t.isCompleted) wDone += 1;
        else if (isPast) wMissed += 1;
      }
    }

    weeklySprints.push({
      weekNumber,
      label: `Week ${weekNumber} Sprint`,
      startDate: slice[0].date,
      endDate: slice[slice.length - 1].date,
      startDay: slice[0].dayNumber,
      endDay: slice[slice.length - 1].dayNumber,
      dayNumbers: slice.map((d) => d.dayNumber),
      totalTasks: wTotal,
      completedTasks: wDone,
      missedCount: wMissed,
      plannedMinutes: wPlanned,
      loggedMinutes: wLogged,
      progressPercentage: wTotal > 0 ? Math.round((wDone / wTotal) * 100) : 0,
      themes: [...new Set(slice.filter((d) => !d.isLightDay).map((d) => d.theme))].slice(0, 4)
    });
  }

  return {
    plan,
    currentDayNumber: currentDayIndex + 1,
    todayTasks: currentDay ? currentDay.tasks : [],
    todayTheme: currentDay ? currentDay.theme : '',
    progressPercentage: plan.progressPercentage,
    streakCount,
    summary: {
      totalTasks,
      completedTasks,
      remainingTasks: totalTasks - completedTasks,
      totalPlannedMinutes,
      totalLoggedMinutes,
      missedCount: missedTasks.length
    },
    missedTasks,
    weeklySprints,
    topicStats: Array.from(topicBuckets.values())
  };
};

export const getActivePrepPlan = async (userId) => {
  if (!userId) throw new Error('User ID is required.');
  const plan = await PrepPlan.findOne({ userId, status: 'active' });
  if (!plan) return null;
  return buildPlanView(plan);
};

export const toggleTaskCompletion = async (userId, taskId, desiredCompletion) => {
  if (!userId || !taskId) throw new Error('User ID and Task ID are required.');

  const plan = await PrepPlan.findOne({ userId, status: 'active' });
  if (!plan) throw new Error('No active preparation plan found.');

  let found = false;
  for (const day of plan.days) {
    for (const t of day.tasks) {
      if (t.taskId === taskId) {
        const nextCompleted = typeof desiredCompletion === 'boolean' ? desiredCompletion : !t.isCompleted;
        if (nextCompleted !== t.isCompleted) {
          t.isCompleted = nextCompleted;
          t.completedAt = nextCompleted ? new Date() : null;
          if (nextCompleted) recordPlanActivity(plan);
        }
        found = true;
        break;
      }
    }
    if (found) break;
  }

  if (!found) throw new Error(`Task ${taskId} not found in active plan.`);

  plan.calculateProgress();
  await plan.save();
  return plan;
};

export const logTaskTime = async (userId, taskId, { addMinutes, setMinutes }) => {
  const plan = await PrepPlan.findOne({ userId, status: 'active' });
  if (!plan) throw new Error('No active preparation plan found.');

  let updatedTask = null;
  for (const day of plan.days) {
    for (const t of day.tasks) {
      if (t.taskId === taskId) {
        if (typeof setMinutes === 'number' && Number.isFinite(setMinutes)) {
          t.actualMinutes = Math.max(0, Math.min(600, Math.round(setMinutes)));
        } else if (typeof addMinutes === 'number' && Number.isFinite(addMinutes)) {
          t.actualMinutes = Math.max(0, Math.min(600, Math.round((t.actualMinutes || 0) + addMinutes)));
        } else {
          throw new Error('Provide addMinutes or setMinutes as a valid number.');
        }
        if (t.actualMinutes > 0) recordPlanActivity(plan);
        updatedTask = t;
        break;
      }
    }
    if (updatedTask) break;
  }

  if (!updatedTask) throw new Error(`Task ${taskId} not found in active plan.`);

  await plan.save();
  return updatedTask;
};

export const rescheduleTask = async (userId, taskId, targetDayNumber) => {
  const plan = await PrepPlan.findOne({ userId, status: 'active' });
  if (!plan) throw new Error('No active preparation plan found.');

  const targetDayNum = parseInt(targetDayNumber, 10);
  const targetDay = plan.days.find((d) => d.dayNumber === targetDayNum);
  if (!targetDay) throw new Error(`Target day ${targetDayNumber} is outside this plan.`);

  let movedTask = null;
  let sourceDayNumber = null;

  for (const day of plan.days) {
    const idx = day.tasks.findIndex((t) => t.taskId === taskId);
    if (idx !== -1) {
      if (day.dayNumber === targetDayNum) return plan;
      sourceDayNumber = day.dayNumber;
      const [taskObj] = day.tasks.splice(idx, 1);
      taskObj.rescheduledFromDay = taskObj.rescheduledFromDay || sourceDayNumber;
      targetDay.tasks.push(taskObj);
      movedTask = taskObj;
      break;
    }
  }

  if (!movedTask) throw new Error(`Task ${taskId} not found in active plan.`);

  plan.markModified('days');
  plan.calculateProgress();
  await plan.save();
  return plan;
};

export const rescheduleAllMissedTasks = async (userId) => {
  const plan = await PrepPlan.findOne({ userId, status: 'active' });
  if (!plan) throw new Error('No active preparation plan found.');

  const todayUtc = utcDayStart(new Date());
  const upcomingDays = plan.days.filter((d) => utcDayStart(d.date).getTime() >= todayUtc.getTime());
  const destinationDays = upcomingDays.length > 0 ? upcomingDays : [plan.days[plan.days.length - 1]];

  const missed = [];
  for (const day of plan.days) {
    if (utcDayStart(day.date).getTime() >= todayUtc.getTime()) continue;
    const remaining = [];
    for (const t of day.tasks) {
      if (t.isCompleted) {
        remaining.push(t);
      } else {
        t.rescheduledFromDay = t.rescheduledFromDay || day.dayNumber;
        missed.push(t);
      }
    }
    day.tasks = remaining;
  }

  if (missed.length === 0) return { plan, movedCount: 0 };

  missed.forEach((task, idx) => {
    const target = destinationDays[idx % destinationDays.length];
    target.tasks.push(task);
  });

  plan.markModified('days');
  plan.calculateProgress();
  await plan.save();
  return { plan, movedCount: missed.length };
};

export const addCustomTask = async (
  userId,
  { dayNumber, title, type = 'study', category = 'General', topic = '', estimatedMinutes = 30, deepLink = '' }
) => {
  const plan = await PrepPlan.findOne({ userId, status: 'active' });
  if (!plan) throw new Error('No active preparation plan found.');

  const cleanTitle = String(title || '').trim();
  if (!cleanTitle || cleanTitle.length > 140) {
    throw new Error('Task title is required (up to 140 characters).');
  }

  const targetDayNum = parseInt(dayNumber, 10);
  const targetDay = plan.days.find((d) => d.dayNumber === targetDayNum);
  if (!targetDay) throw new Error('Selected day is outside this plan.');

  const allowedTypes = new Set(['diagnostic', 'study', 'practice_mock', 'coding', 'revision', 'aptitude']);
  const safeType = allowedTypes.has(type) ? type : 'study';
  const safeMins = Math.max(5, Math.min(240, parseInt(estimatedMinutes, 10) || 30));

  const newTask = {
    taskId: `custom_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
    title: cleanTitle,
    type: safeType,
    category: String(category || 'General').trim().slice(0, 60),
    topic: String(topic || '').trim().slice(0, 80),
    estimatedMinutes: safeMins,
    actualMinutes: 0,
    isCompleted: false,
    isCustom: true,
    deepLink: String(deepLink || deepLinkForCategoryTopic(category, topic, safeType)).trim()
  };

  targetDay.tasks.push(newTask);
  plan.markModified('days');
  plan.calculateProgress();
  await plan.save();
  return newTask;
};

export const deletePlanTask = async (userId, taskId) => {
  const plan = await PrepPlan.findOne({ userId, status: 'active' });
  if (!plan) throw new Error('No active preparation plan found.');

  let removed = false;
  for (const day of plan.days) {
    const idx = day.tasks.findIndex((t) => t.taskId === taskId);
    if (idx !== -1) {
      day.tasks.splice(idx, 1);
      removed = true;
      break;
    }
  }
  if (!removed) throw new Error(`Task ${taskId} not found in active plan.`);

  plan.markModified('days');
  plan.calculateProgress();
  await plan.save();
  return plan;
};

export const autoCompleteMatchingTask = async (userId, sessionData) => {
  if (!userId || !sessionData) return;

  try {
    const plan = await PrepPlan.findOne({ userId, status: 'active' });
    if (!plan) return;

    const { category, topic, finalScore } = sessionData;
    let modified = false;

    for (const day of plan.days) {
      for (const t of day.tasks) {
        if (!t.isCompleted && (t.type === 'practice_mock' || t.type === 'diagnostic' || t.type === 'coding')) {
          const catMatches = !t.category || t.category.toLowerCase() === (category || '').toLowerCase();
          const topicMatches = !t.topic || (topic && t.topic.toLowerCase().includes(topic.toLowerCase()));
          const scoreMatches = (finalScore || 0) >= (t.targetScore || 60);

          if (catMatches && (topicMatches || !topic) && scoreMatches) {
            t.isCompleted = true;
            t.completedAt = new Date();
            t.actualScore = finalScore;
            modified = true;
            break;
          }
        }
      }
      if (modified) break;
    }

    if (modified) {
      plan.calculateProgress();
      recordPlanActivity(plan);
      await plan.save();
    }
  } catch (err) {
    console.warn('[PrepPlan Service] Auto-complete matching task notice:', err.message);
  }
};

export const replanRemainingDays = async (userId) => {
  if (!userId) throw new Error('User ID is required.');

  const plan = await PrepPlan.findOne({ userId, status: 'active' });
  if (!plan) throw new Error('No active plan found to re-plan.');

  const completedTaskMap = new Map();
  for (const day of plan.days) {
    for (const t of day.tasks) {
      if (t.isCompleted) {
        completedTaskMap.set(t.taskId, {
          completedAt: t.completedAt || new Date(),
          actualMinutes: t.actualMinutes || 0
        });
      }
    }
  }

  const freshPlan = await generatePrepPlan({
    userId,
    goal: plan.goal,
    targetRole: plan.targetRole,
    level: plan.level,
    durationDays: plan.durationDays,
    dailyMinutes: plan.dailyMinutes,
    selectedTopics: plan.selectedTopics,
    preferredSchedule: plan.preferredSchedule,
    studyDays: plan.studyDays,
    preferredSlot: plan.preferredSlot
  });

  freshPlan.replanCount = (plan.replanCount || 0) + 1;
  freshPlan.activityDates = [...(plan.activityDates || [])];
  freshPlan.streakCount = calculateCurrentPlanStreak(freshPlan.activityDates);
  freshPlan.lastActivityDate = plan.lastActivityDate;

  for (const day of freshPlan.days) {
    for (const t of day.tasks) {
      const prev = completedTaskMap.get(t.taskId);
      if (prev) {
        t.isCompleted = true;
        t.completedAt = prev.completedAt;
        t.actualMinutes = prev.actualMinutes;
      }
    }
  }
  freshPlan.calculateProgress();
  await freshPlan.save();

  return freshPlan;
};
