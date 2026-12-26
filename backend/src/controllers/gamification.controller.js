import User from '../models/User.js';
import DsaProgress from '../models/DsaProgress.js';
import CodingProblem from '../models/CodingProblem.js';
import SqlProgress from '../models/SqlProgress.js';
import AptitudeAttempt from '../models/AptitudeAttempt.js';
import Interview from '../models/Interview.js';
import PrepHubProgress from '../models/PrepHubProgress.js';
import PrepPlan from '../models/PrepPlan.js';
import CommunityPost from '../models/CommunityPost.js';
import BlogProgress from '../models/BlogProgress.js';
import { BLOG_ARTICLES, BLOG_CATEGORIES, BLOG_MAP } from '../data/blogArticles.js';

const XP_RULES = {
  dsaEasy: 20,
  dsaMedium: 40,
  dsaHard: 70,
  sqlSolved: 25,
  aptitudeMock: 30,
  aptitudeHighBonus: 15, // >= 80% accuracy
  interviewCompleted: 50,
  interviewHighBonus: 20, // >= 75% final score
  prepHubTopic: 15,
  communityPost: 20,
  plannerTask: 10,
  blogRead: 10
};

const LEVEL_STEP_XP = 200;
const DAILY_GOAL_XP = 50;

const toDayKey = (val) => {
  if (!val) return null;
  const d = new Date(val);
  if (Number.isNaN(d.getTime())) return null;
  return d.toISOString().slice(0, 10);
};

const getRankTitle = (level) => {
  if (level >= 15) return 'InterviewAce Master';
  if (level >= 10) return 'Systems Thinker';
  if (level >= 6) return 'Interview Contender';
  if (level >= 4) return 'Code Builder';
  if (level >= 2) return 'Problem Solver';
  return 'Starter';
};

const getInitials = (name = '') =>
  String(name)
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('') || 'IA';

const computeStreaks = (daySet) => {
  if (!daySet.size) return { currentStreak: 0, longestStreak: 0 };

  const sorted = [...daySet].sort();
  let longest = 1;
  let run = 1;
  for (let i = 1; i < sorted.length; i += 1) {
    const prev = new Date(`${sorted[i - 1]}T00:00:00Z`).getTime();
    const curr = new Date(`${sorted[i]}T00:00:00Z`).getTime();
    const diffDays = Math.round((curr - prev) / 86400000);
    if (diffDays === 1) {
      run += 1;
      if (run > longest) longest = run;
    } else if (diffDays > 1) {
      run = 1;
    }
  }

  const todayMs = Date.UTC(
    new Date().getUTCFullYear(),
    new Date().getUTCMonth(),
    new Date().getUTCDate()
  );
  const todayKey = new Date(todayMs).toISOString().slice(0, 10);
  const yesterdayKey = new Date(todayMs - 86400000).toISOString().slice(0, 10);

  let cursorMs = null;
  if (daySet.has(todayKey)) cursorMs = todayMs;
  else if (daySet.has(yesterdayKey)) cursorMs = todayMs - 86400000;

  let current = 0;
  while (cursorMs !== null) {
    const k = new Date(cursorMs).toISOString().slice(0, 10);
    if (!daySet.has(k)) break;
    current += 1;
    cursorMs -= 86400000;
  }

  return { currentStreak: current, longestStreak: longest };
};

const dsaXpForDifficulty = (diff) => {
  if (diff === 'Hard') return XP_RULES.dsaHard;
  if (diff === 'Easy') return XP_RULES.dsaEasy;
  return XP_RULES.dsaMedium;
};

/**
 * Helper: compute gamification metrics for a single user from real DB documents.
 */
async function buildUserGamification(userId) {
  const [
    dsaSolved,
    sqlSolved,
    aptCompleted,
    interviewsCompleted,
    prepHub,
    plans,
    communityPosts,
    blogsRead
  ] = await Promise.all([
    DsaProgress.find({ userId, status: 'solved' }).select('problemSlug solvedAt updatedAt').lean(),
    SqlProgress.find({ userId, status: 'solved' }).select('problemSlug solvedAt updatedAt').lean(),
    AptitudeAttempt.find({ userId, status: 'completed' }).select('accuracy submittedAt startedAt').lean(),
    Interview.find({ userId, status: 'completed' }).select('finalScore completedAt updatedAt').lean(),
    PrepHubProgress.findOne({ userId }).select('completedTopics').lean(),
    PrepPlan.find({ userId }).select('days.tasks.isCompleted days.tasks.completedAt').lean(),
    CommunityPost.find({ authorId: userId, moderationStatus: 'visible' }).select('createdAt').lean(),
    BlogProgress.find({ userId, isRead: true }).select('slug readAt updatedAt').lean()
  ]);

  const dsaSlugs = dsaSolved.map((d) => d.problemSlug);
  const dsaProbs = dsaSlugs.length
    ? await CodingProblem.find({ slug: { $in: dsaSlugs } }).select('slug difficulty').lean()
    : [];
  const diffMap = new Map(dsaProbs.map((p) => [p.slug, p.difficulty || 'Medium']));

  const dailyXpMap = new Map();
  const dailyActionsMap = new Map();
  const daySet = new Set();

  const record = (dateVal, xpAmount) => {
    const k = toDayKey(dateVal);
    if (!k) return;
    daySet.add(k);
    dailyXpMap.set(k, (dailyXpMap.get(k) || 0) + xpAmount);
    dailyActionsMap.set(k, (dailyActionsMap.get(k) || 0) + 1);
  };

  let dsaXp = 0;
  let dsaEasy = 0;
  let dsaMedium = 0;
  let dsaHard = 0;
  for (const d of dsaSolved) {
    const diff = diffMap.get(d.problemSlug) || 'Medium';
    if (diff === 'Easy') dsaEasy += 1;
    else if (diff === 'Hard') dsaHard += 1;
    else dsaMedium += 1;
    const pts = dsaXpForDifficulty(diff);
    dsaXp += pts;
    record(d.solvedAt || d.updatedAt, pts);
  }

  let sqlXp = 0;
  for (const s of sqlSolved) {
    sqlXp += XP_RULES.sqlSolved;
    record(s.solvedAt || s.updatedAt, XP_RULES.sqlSolved);
  }

  let aptXp = 0;
  for (const a of aptCompleted) {
    const pts = XP_RULES.aptitudeMock + ((a.accuracy || 0) >= 80 ? XP_RULES.aptitudeHighBonus : 0);
    aptXp += pts;
    record(a.submittedAt || a.startedAt, pts);
  }

  let interviewXp = 0;
  for (const i of interviewsCompleted) {
    const pts = XP_RULES.interviewCompleted + ((i.finalScore || 0) >= 75 ? XP_RULES.interviewHighBonus : 0);
    interviewXp += pts;
    record(i.completedAt || i.updatedAt, pts);
  }

  const prepHubTopics = prepHub?.completedTopics || [];
  let prepHubXp = 0;
  for (const ct of prepHubTopics) {
    prepHubXp += XP_RULES.prepHubTopic;
    record(ct.completedAt, XP_RULES.prepHubTopic);
  }

  let plannerTasksDone = 0;
  let plannerXp = 0;
  for (const plan of plans) {
    for (const day of plan.days || []) {
      for (const task of day.tasks || []) {
        if (task.isCompleted) {
          plannerTasksDone += 1;
          plannerXp += XP_RULES.plannerTask;
          record(task.completedAt, XP_RULES.plannerTask);
        }
      }
    }
  }

  let communityXp = 0;
  for (const p of communityPosts) {
    communityXp += XP_RULES.communityPost;
    record(p.createdAt, XP_RULES.communityPost);
  }

  let blogXp = 0;
  for (const b of blogsRead) {
    if (!BLOG_MAP.has(b.slug)) continue;
    blogXp += XP_RULES.blogRead;
    record(b.readAt || b.updatedAt, XP_RULES.blogRead);
  }

  const totalXp = dsaXp + sqlXp + aptXp + interviewXp + prepHubXp + plannerXp + communityXp + blogXp;
  const level = Math.floor(totalXp / LEVEL_STEP_XP) + 1;
  const xpInLevel = totalXp % LEVEL_STEP_XP;
  const levelProgressPct = Math.round((xpInLevel / LEVEL_STEP_XP) * 100);
  const { currentStreak, longestStreak } = computeStreaks(daySet);

  const todayMs = Date.UTC(
    new Date().getUTCFullYear(),
    new Date().getUTCMonth(),
    new Date().getUTCDate()
  );
  const todayKey = new Date(todayMs).toISOString().slice(0, 10);
  const todayXp = dailyXpMap.get(todayKey) || 0;
  const todayActions = dailyActionsMap.get(todayKey) || 0;

  const weeklyProgress = [];
  for (let offset = 6; offset >= 0; offset -= 1) {
    const dt = new Date(todayMs - offset * 86400000);
    const key = dt.toISOString().slice(0, 10);
    weeklyProgress.push({
      date: key,
      label: dt.toLocaleDateString('en-US', { weekday: 'short', timeZone: 'UTC' }),
      xp: dailyXpMap.get(key) || 0,
      actions: dailyActionsMap.get(key) || 0
    });
  }

  const dsaCount = dsaSolved.length;
  const sqlCount = sqlSolved.length;
  const interviewCount = interviewsCompleted.length;
  const aptCount = aptCompleted.length;
  const prepCount = prepHubTopics.length;
  const postCount = communityPosts.length;
  const readCount = blogsRead.filter((b) => BLOG_MAP.has(b.slug)).length;

  const makeBadge = (id, title, description, category, current, target) => ({
    id,
    title,
    description,
    category,
    current,
    target,
    unlocked: current >= target,
    progressPct: Math.min(100, Math.round((current / target) * 100))
  });

  const badges = [
    makeBadge('first-dsa', 'First AC', 'Solve your first DSA problem.', 'DSA', dsaCount, 1),
    makeBadge('dsa-5', 'Pattern Builder', 'Solve 5 DSA problems.', 'DSA', dsaCount, 5),
    makeBadge('dsa-15', 'Algo Striker', 'Solve 15 DSA problems.', 'DSA', dsaCount, 15),
    makeBadge('first-sql', 'Query Starter', 'Solve your first SQL challenge.', 'SQL', sqlCount, 1),
    makeBadge('sql-5', 'SQL Tactician', 'Solve 5 SQL challenges.', 'SQL', sqlCount, 5),
    makeBadge('first-mock', 'Mic Check', 'Complete 1 AI mock interview.', 'Interview', interviewCount, 1),
    makeBadge('mock-3', 'Stage Ready', 'Complete 3 AI mock interviews.', 'Interview', interviewCount, 3),
    makeBadge('apt-mock', 'Sharp Mind', 'Complete 1 Aptitude mock test.', 'Aptitude', aptCount, 1),
    makeBadge('prep-hub-5', 'Roadmap Climber', 'Complete 5 Prep Hub topics.', 'Prep Hub', prepCount, 5),
    makeBadge('streak-3', 'Consistent Prep', 'Reach a 3-day learning streak.', 'Streak', Math.max(currentStreak, longestStreak), 3),
    makeBadge('community-voice', 'Community Voice', 'Publish 1 community post or story.', 'Community', postCount, 1),
    makeBadge('knowledge-reader', 'Deep Reader', 'Read 3 InterviewAce blog guides.', 'Blogs', readCount, 3)
  ];

  const milestones = [
    { id: 'dsa', label: 'DSA Problems Solved', current: dsaCount, targets: [1, 5, 10, 25, 50], link: '/dsa' },
    { id: 'sql', label: 'SQL Questions Solved', current: sqlCount, targets: [1, 5, 10, 25], link: '/sql' },
    { id: 'interviews', label: 'Mock Interviews Completed', current: interviewCount, targets: [1, 3, 5, 10], link: '/interview/setup' },
    { id: 'prep-hub', label: 'Prep Hub Topics Done', current: prepCount, targets: [1, 5, 10, 25], link: '/prep-hub' }
  ].map((m) => {
    const nextTarget = m.targets.find((t) => m.current < t) || m.targets[m.targets.length - 1];
    return {
      ...m,
      nextTarget,
      progressPct: Math.min(100, Math.round((m.current / nextTarget) * 100))
    };
  });

  return {
    totalXp,
    level,
    rankTitle: getRankTitle(level),
    xpInLevel,
    nextLevelXp: LEVEL_STEP_XP,
    levelProgressPct,
    currentStreak,
    longestStreak,
    activeDays: daySet.size,
    dailyGoal: {
      targetXp: DAILY_GOAL_XP,
      todayXp,
      todayActions,
      completed: todayXp >= DAILY_GOAL_XP,
      progressPct: Math.min(100, Math.round((todayXp / DAILY_GOAL_XP) * 100))
    },
    weeklyProgress,
    breakdown: [
      { key: 'dsa', label: 'DSA Solved', count: dsaCount, detail: `${dsaEasy}E / ${dsaMedium}M / ${dsaHard}H`, xp: dsaXp },
      { key: 'sql', label: 'SQL Solved', count: sqlCount, detail: `+${XP_RULES.sqlSolved} XP each`, xp: sqlXp },
      { key: 'interviews', label: 'Mock Interviews', count: interviewCount, detail: `+${XP_RULES.interviewCompleted} XP (+${XP_RULES.interviewHighBonus} bonus)`, xp: interviewXp },
      { key: 'aptitude', label: 'Aptitude Mocks', count: aptCount, detail: `+${XP_RULES.aptitudeMock} XP (+${XP_RULES.aptitudeHighBonus} bonus)`, xp: aptXp },
      { key: 'prep_hub', label: 'Prep Hub Topics', count: prepCount, detail: `+${XP_RULES.prepHubTopic} XP each`, xp: prepHubXp },
      { key: 'planner', label: 'Planner Tasks', count: plannerTasksDone, detail: `+${XP_RULES.plannerTask} XP each`, xp: plannerXp },
      { key: 'community', label: 'Community Posts', count: postCount, detail: `+${XP_RULES.communityPost} XP each`, xp: communityXp },
      { key: 'blogs', label: 'Blogs Read', count: readCount, detail: `+${XP_RULES.blogRead} XP each`, xp: blogXp }
    ],
    badges,
    unlockedBadgesCount: badges.filter((b) => b.unlocked).length,
    milestones,
    xpRules: XP_RULES
  };
}

/**
 * GET /api/gamification/summary
 */
export const getGamificationSummary = async (req, res, next) => {
  try {
    const summary = await buildUserGamification(req.user._id);
    return res.status(200).json({ status: 'success', data: summary });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/gamification/leaderboard
 * Real DB leaderboard ranked strictly by real computed XP. Never leaks email or private fields.
 */
export const getLeaderboard = async (req, res, next) => {
  try {
    const currentUserId = String(req.user._id);
    const [
      users,
      allDsa,
      allProblems,
      allSql,
      allApt,
      allInt,
      allHub,
      allPlans,
      allPosts,
      allBlogs
    ] = await Promise.all([
      User.find({ status: 'active' }).select('name privacySettings.showOnLeaderboard').lean(),
      DsaProgress.find({ status: 'solved' }).select('userId problemSlug solvedAt updatedAt').lean(),
      CodingProblem.find({}).select('slug difficulty').lean(),
      SqlProgress.find({ status: 'solved' }).select('userId solvedAt updatedAt').lean(),
      AptitudeAttempt.find({ status: 'completed' }).select('userId accuracy submittedAt startedAt').lean(),
      Interview.find({ status: 'completed' }).select('userId finalScore completedAt updatedAt').lean(),
      PrepHubProgress.find({}).select('userId completedTopics').lean(),
      PrepPlan.find({}).select('userId days.tasks.isCompleted days.tasks.completedAt').lean(),
      CommunityPost.find({ moderationStatus: 'visible' }).select('authorId createdAt').lean(),
      BlogProgress.find({ isRead: true }).select('userId slug readAt updatedAt').lean()
    ]);

    const diffMap = new Map(allProblems.map((p) => [p.slug, p.difficulty || 'Medium']));
    const statsByUser = new Map();

    const ensure = (id) => {
      const k = String(id);
      if (!statsByUser.has(k)) {
        statsByUser.set(k, { xp: 0, dsaSolved: 0, sqlSolved: 0, interviewsCompleted: 0, days: new Set() });
      }
      return statsByUser.get(k);
    };

    for (const d of allDsa) {
      const st = ensure(d.userId);
      st.dsaSolved += 1;
      st.xp += dsaXpForDifficulty(diffMap.get(d.problemSlug) || 'Medium');
      const dk = toDayKey(d.solvedAt || d.updatedAt);
      if (dk) st.days.add(dk);
    }
    for (const s of allSql) {
      const st = ensure(s.userId);
      st.sqlSolved += 1;
      st.xp += XP_RULES.sqlSolved;
      const dk = toDayKey(s.solvedAt || s.updatedAt);
      if (dk) st.days.add(dk);
    }
    for (const a of allApt) {
      const st = ensure(a.userId);
      st.xp += XP_RULES.aptitudeMock + ((a.accuracy || 0) >= 80 ? XP_RULES.aptitudeHighBonus : 0);
      const dk = toDayKey(a.submittedAt || a.startedAt);
      if (dk) st.days.add(dk);
    }
    for (const i of allInt) {
      const st = ensure(i.userId);
      st.interviewsCompleted += 1;
      st.xp += XP_RULES.interviewCompleted + ((i.finalScore || 0) >= 75 ? XP_RULES.interviewHighBonus : 0);
      const dk = toDayKey(i.completedAt || i.updatedAt);
      if (dk) st.days.add(dk);
    }
    for (const h of allHub) {
      const st = ensure(h.userId);
      for (const ct of h.completedTopics || []) {
        st.xp += XP_RULES.prepHubTopic;
        const dk = toDayKey(ct.completedAt);
        if (dk) st.days.add(dk);
      }
    }
    for (const p of allPlans) {
      const st = ensure(p.userId);
      for (const day of p.days || []) {
        for (const task of day.tasks || []) {
          if (task.isCompleted) {
            st.xp += XP_RULES.plannerTask;
            const dk = toDayKey(task.completedAt);
            if (dk) st.days.add(dk);
          }
        }
      }
    }
    for (const post of allPosts) {
      const st = ensure(post.authorId);
      st.xp += XP_RULES.communityPost;
      const dk = toDayKey(post.createdAt);
      if (dk) st.days.add(dk);
    }
    for (const bp of allBlogs) {
      if (!BLOG_MAP.has(bp.slug)) continue;
      const st = ensure(bp.userId);
      st.xp += XP_RULES.blogRead;
      const dk = toDayKey(bp.readAt || bp.updatedAt);
      if (dk) st.days.add(dk);
    }

    const ranked = users
      .filter((u) => {
        const uid = String(u._id);
        const visible = u.privacySettings?.showOnLeaderboard !== false;
        return visible || uid === currentUserId;
      })
      .map((u) => {
        const uid = String(u._id);
        const st = statsByUser.get(uid) || { xp: 0, dsaSolved: 0, sqlSolved: 0, interviewsCompleted: 0, days: new Set() };
        const level = Math.floor(st.xp / LEVEL_STEP_XP) + 1;
        const { currentStreak } = computeStreaks(st.days);
        return {
          userId: uid,
          name: u.name || 'Learner',
          initials: getInitials(u.name),
          xp: st.xp,
          level,
          rankTitle: getRankTitle(level),
          currentStreak,
          dsaSolved: st.dsaSolved,
          sqlSolved: st.sqlSolved,
          interviewsCompleted: st.interviewsCompleted,
          isCurrentUser: uid === currentUserId,
          isHidden: u.privacySettings?.showOnLeaderboard === false
        };
      })
      .filter((r) => r.xp > 0 || r.isCurrentUser)
      .sort((a, b) => {
        if (b.xp !== a.xp) return b.xp - a.xp;
        if (b.currentStreak !== a.currentStreak) return b.currentStreak - a.currentStreak;
        return a.name.localeCompare(b.name);
      })
      .map((r, idx) => ({ rank: idx + 1, ...r }));

    const currentUserEntry = ranked.find((r) => r.isCurrentUser) || null;

    return res.status(200).json({
      status: 'success',
      data: {
        leaders: ranked.slice(0, 25),
        totalParticipants: ranked.length,
        currentUserEntry
      }
    });
  } catch (error) {
    next(error);
  }
};

/* ===========================
 * BLOGS ENDPOINTS
 * =========================== */
export const listBlogs = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const { category = '', search = '', bookmarked = '', read = '' } = req.query;

    const progressRows = await BlogProgress.find({ userId }).lean();
    const progMap = new Map(progressRows.map((p) => [p.slug, p]));
    const searchLower = String(search || '').trim().toLowerCase();

    let articles = BLOG_ARTICLES.map((a) => {
      const prog = progMap.get(a.slug);
      return {
        slug: a.slug,
        title: a.title,
        summary: a.summary,
        category: a.category,
        difficulty: a.difficulty,
        readMinutes: a.readMinutes,
        publishedAt: a.publishedAt,
        author: a.author,
        tags: a.tags,
        isRead: Boolean(prog?.isRead),
        readAt: prog?.readAt || null,
        bookmarked: Boolean(prog?.bookmarked)
      };
    });

    const totalArticles = articles.length;
    const readCount = articles.filter((a) => a.isRead).length;
    const bookmarkedCount = articles.filter((a) => a.bookmarked).length;

    if (category && category !== 'All') {
      articles = articles.filter((a) => a.category === category);
    }
    if (bookmarked === 'true') {
      articles = articles.filter((a) => a.bookmarked);
    }
    if (read === 'true') {
      articles = articles.filter((a) => a.isRead);
    }
    if (searchLower) {
      articles = articles.filter((a) =>
        `${a.title} ${a.summary} ${a.category} ${a.tags.join(' ')}`.toLowerCase().includes(searchLower)
      );
    }

    return res.status(200).json({
      status: 'success',
      data: {
        articles,
        categories: BLOG_CATEGORIES,
        stats: {
          totalArticles,
          readCount,
          bookmarkedCount
        }
      }
    });
  } catch (error) {
    next(error);
  }
};

export const getBlogArticle = async (req, res, next) => {
  try {
    const { slug } = req.params;
    const article = BLOG_MAP.get(slug);
    if (!article) {
      return res.status(404).json({ status: 'error', message: 'Blog article not found.' });
    }
    const prog = await BlogProgress.findOne({ userId: req.user._id, slug }).lean();
    const related = BLOG_ARTICLES.filter((a) => a.slug !== slug && (a.category === article.category || a.difficulty === article.difficulty))
      .slice(0, 3)
      .map((a) => ({
        slug: a.slug,
        title: a.title,
        category: a.category,
        difficulty: a.difficulty,
        readMinutes: a.readMinutes
      }));

    return res.status(200).json({
      status: 'success',
      data: {
        article: {
          ...article,
          isRead: Boolean(prog?.isRead),
          readAt: prog?.readAt || null,
          bookmarked: Boolean(prog?.bookmarked)
        },
        related
      }
    });
  } catch (error) {
    next(error);
  }
};

export const updateBlogProgress = async (req, res, next) => {
  try {
    const { slug } = req.params;
    if (!BLOG_MAP.has(slug)) {
      return res.status(404).json({ status: 'error', message: 'Blog article not found.' });
    }
    const { isRead, bookmarked } = req.body || {};
    if (typeof isRead !== 'boolean' && typeof bookmarked !== 'boolean') {
      return res.status(400).json({ status: 'error', message: 'Provide isRead or bookmarked boolean.' });
    }

    const update = {};
    if (typeof isRead === 'boolean') {
      update.isRead = isRead;
      update.readAt = isRead ? new Date() : null;
    }
    if (typeof bookmarked === 'boolean') {
      update.bookmarked = bookmarked;
    }

    const doc = await BlogProgress.findOneAndUpdate(
      { userId: req.user._id, slug },
      { $set: update },
      { new: true, upsert: true, setDefaultsOnInsert: true }
    ).lean();

    return res.status(200).json({
      status: 'success',
      data: {
        progress: {
          slug: doc.slug,
          isRead: Boolean(doc.isRead),
          readAt: doc.readAt || null,
          bookmarked: Boolean(doc.bookmarked)
        }
      }
    });
  } catch (error) {
    next(error);
  }
};
