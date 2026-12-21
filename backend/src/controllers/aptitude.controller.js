import mongoose from 'mongoose';
import AptitudeProgress from '../models/AptitudeProgress.js';
import AptitudeAttempt from '../models/AptitudeAttempt.js';
import {
  APTITUDE_SECTIONS,
  APTITUDE_QUESTIONS,
  SECTION_MAP,
  QUESTION_MAP,
  VALID_SECTION_IDS,
  VALID_DIFFICULTIES
} from '../data/aptitude/index.js';

function shuffleFisherYates(items) {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function serializeQuestionPublic(q, prog = null, revealAnswer = false) {
  const hasAttempted = Boolean(prog && prog.attempts > 0);
  const shouldReveal = revealAnswer || hasAttempted;
  return {
    slug: q.slug,
    section: q.section,
    topic: q.topic,
    difficulty: q.difficulty,
    order: q.order,
    ...(q.passage ? { passage: q.passage } : {}),
    question: q.question,
    options: q.options,
    ...(shouldReveal
      ? {
          correctIndex: q.correctIndex,
          explanation: q.explanation
        }
      : {}),
    progress: {
      attempts: prog?.attempts || 0,
      correctAttempts: prog?.correctAttempts || 0,
      isSolved: Boolean(prog?.isSolved),
      status: prog?.isSolved ? 'solved' : hasAttempted ? 'attempted' : 'unsolved',
      lastSelectedIndex: prog?.lastSelectedIndex ?? null,
      lastIsCorrect: prog?.lastIsCorrect ?? null,
      lastTimeSpentSeconds: prog?.lastTimeSpentSeconds || 0,
      totalTimeSpentSeconds: prog?.totalTimeSpentSeconds || 0,
      bookmarked: Boolean(prog?.bookmarked),
      lastAttemptedAt: prog?.lastAttemptedAt || null,
      solvedAt: prog?.solvedAt || null
    }
  };
}

function serializeMockQuestion(q, attemptCompleted = false, answerRecord = null) {
  return {
    slug: q.slug,
    section: q.section,
    topic: q.topic,
    difficulty: q.difficulty,
    ...(q.passage ? { passage: q.passage } : {}),
    question: q.question,
    options: q.options,
    ...(attemptCompleted
      ? {
          correctIndex: q.correctIndex,
          explanation: q.explanation,
          selectedIndex: answerRecord?.selectedIndex ?? null,
          isCorrect: Boolean(answerRecord?.isCorrect),
          timeSpentSeconds: answerRecord?.timeSpentSeconds || 0
        }
      : {})
  };
}

async function buildUserAptitudeStats(userId, sectionFilter = null) {
  const query = { userId };
  const attemptQuery = { userId, status: 'completed' };
  if (sectionFilter && VALID_SECTION_IDS.has(sectionFilter)) {
    query.section = sectionFilter;
    attemptQuery.section = sectionFilter;
  }

  const [progressRows, completedAttempts] = await Promise.all([
    AptitudeProgress.find(query).lean(),
    AptitudeAttempt.find(attemptQuery).sort({ submittedAt: -1 }).lean()
  ]);

  const progressMap = new Map(progressRows.map((row) => [row.questionSlug, row]));

  const sectionsSummary = APTITUDE_SECTIONS.map((sec) => {
    const secQuestions = APTITUDE_QUESTIONS.filter((q) => q.section === sec.id);
    const secAttempts = completedAttempts.filter((a) => a.section === sec.id);

    let solvedCount = 0;
    let attemptedCount = 0;
    let bookmarkedCount = 0;
    let totalAttempts = 0;
    let totalCorrectAttempts = 0;
    let totalTimeSeconds = 0;

    const difficultyBreakdown = {
      Easy: { total: 0, solved: 0 },
      Medium: { total: 0, solved: 0 },
      Hard: { total: 0, solved: 0 }
    };

    const topicMap = new Map(
      sec.topics.map((topicName) => [
        topicName,
        {
          id: topicName,
          label: topicName,
          total: 0,
          solved: 0,
          attempted: 0,
          attempts: 0,
          correctAttempts: 0,
          accuracy: 0
        }
      ])
    );

    for (const q of secQuestions) {
      const prog = progressMap.get(q.slug);
      const t = topicMap.get(q.topic);
      if (t) t.total += 1;
      if (difficultyBreakdown[q.difficulty]) {
        difficultyBreakdown[q.difficulty].total += 1;
      }

      if (prog) {
        if (prog.bookmarked) bookmarkedCount += 1;
        if (prog.attempts > 0) {
          attemptedCount += 1;
          totalAttempts += prog.attempts;
          totalCorrectAttempts += prog.correctAttempts || 0;
          totalTimeSeconds += prog.totalTimeSpentSeconds || 0;
          if (t) {
            t.attempted += 1;
            t.attempts += prog.attempts;
            t.correctAttempts += prog.correctAttempts || 0;
          }
        }
        if (prog.isSolved) {
          solvedCount += 1;
          if (t) t.solved += 1;
          if (difficultyBreakdown[q.difficulty]) {
            difficultyBreakdown[q.difficulty].solved += 1;
          }
        }
      }
    }

    const topics = sec.topics.map((topicName) => {
      const t = topicMap.get(topicName);
      t.accuracy = t.attempts > 0 ? Math.round((t.correctAttempts / t.attempts) * 100) : 0;
      return t;
    });

    const totalQuestions = secQuestions.length;
    const accuracy = totalAttempts > 0 ? Math.round((totalCorrectAttempts / totalAttempts) * 100) : 0;
    const avgTimeSeconds = totalAttempts > 0 ? Math.round(totalTimeSeconds / totalAttempts) : 0;
    const completionPercentage =
      totalQuestions > 0 ? Math.round((solvedCount / totalQuestions) * 100) : 0;

    const bestMockAccuracy = secAttempts.reduce((max, a) => Math.max(max, a.accuracy || 0), 0);
    const bestMock = secAttempts.reduce(
      (best, a) => (!best || (a.accuracy || 0) > (best.accuracy || 0) ? a : best),
      null
    );

    return {
      id: sec.id,
      title: sec.title,
      shortTitle: sec.shortTitle,
      route: sec.route,
      description: sec.description,
      topics,
      summary: {
        totalQuestions,
        solvedCount,
        attemptedCount,
        unsolvedCount: totalQuestions - solvedCount,
        bookmarkedCount,
        totalAttempts,
        totalCorrectAttempts,
        accuracy,
        avgTimeSeconds,
        completionPercentage,
        difficultyBreakdown,
        mockTestsCompleted: secAttempts.length,
        bestMockAccuracy,
        bestMockScore: bestMock ? `${bestMock.score}/${bestMock.totalQuestions}` : null
      }
    };
  });

  return { progressMap, sectionsSummary };
}

/**
 * GET /api/aptitude/meta?section=quantitative|logical|verbal
 */
export const getAptitudeMeta = async (req, res, next) => {
  try {
    const section = String(req.query.section || '').trim().toLowerCase();
    if (section && !VALID_SECTION_IDS.has(section)) {
      return res.status(400).json({
        status: 'error',
        message: 'Invalid aptitude section. Use quantitative, logical, or verbal.'
      });
    }

    const { sectionsSummary } = await buildUserAptitudeStats(req.user._id, section || null);
    const activeSection = section
      ? sectionsSummary.find((s) => s.id === section) || null
      : null;

    // Include any active in-progress mock test for quick resume
    const activeAttemptQuery = { userId: req.user._id, status: 'in_progress' };
    if (section) activeAttemptQuery.section = section;
    const activeAttempt = await AptitudeAttempt.findOne(activeAttemptQuery)
      .sort({ startedAt: -1 })
      .lean();

    let resumeAttempt = null;
    if (activeAttempt) {
      const elapsedSinceStart = Math.floor((Date.now() - new Date(activeAttempt.startedAt).getTime()) / 1000);
      const remainingSeconds = Math.max(0, activeAttempt.durationSeconds - elapsedSinceStart);
      resumeAttempt = {
        id: String(activeAttempt._id),
        section: activeAttempt.section,
        topicFilter: activeAttempt.topicFilter,
        difficultyFilter: activeAttempt.difficultyFilter,
        totalQuestions: activeAttempt.totalQuestions,
        durationSeconds: activeAttempt.durationSeconds,
        remainingSeconds,
        startedAt: activeAttempt.startedAt
      };
    }

    return res.status(200).json({
      status: 'success',
      data: {
        sections: sectionsSummary,
        activeSection,
        resumeAttempt
      }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/aptitude/questions
 */
export const getAptitudeQuestions = async (req, res, next) => {
  try {
    const section = String(req.query.section || '').trim().toLowerCase();
    const topic = String(req.query.topic || '').trim();
    const difficulty = String(req.query.difficulty || '').trim();
    const status = String(req.query.status || '').trim().toLowerCase();
    const search = String(req.query.search || '').trim().toLowerCase();
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 12));

    if (section && !VALID_SECTION_IDS.has(section)) {
      return res.status(400).json({
        status: 'error',
        message: 'Invalid aptitude section.'
      });
    }

    const progressRows = await AptitudeProgress.find({
      userId: req.user._id,
      ...(section ? { section } : {})
    }).lean();
    const progressMap = new Map(progressRows.map((row) => [row.questionSlug, row]));

    const filtered = APTITUDE_QUESTIONS.filter((q) => {
      if (section && q.section !== section) return false;
      if (topic && topic !== 'All' && q.topic.toLowerCase() !== topic.toLowerCase()) return false;
      if (difficulty && difficulty !== 'All' && q.difficulty !== difficulty) return false;

      const prog = progressMap.get(q.slug);
      const qStatus = prog?.isSolved ? 'solved' : prog && prog.attempts > 0 ? 'attempted' : 'unsolved';

      if (status && status !== 'all') {
        if (status === 'bookmarked' && !prog?.bookmarked) return false;
        if (['solved', 'attempted', 'unsolved'].includes(status) && qStatus !== status) return false;
      }

      if (search) {
        const hay = `${q.topic} ${q.question} ${q.passage || ''} ${q.slug}`.toLowerCase();
        if (!hay.includes(search)) return false;
      }

      return true;
    }).sort((a, b) => a.order - b.order);

    const total = filtered.length;
    const totalPages = Math.max(1, Math.ceil(total / limit));
    const safePage = Math.min(page, totalPages);
    const start = (safePage - 1) * limit;

    const questions = filtered
      .slice(start, start + limit)
      .map((q) => serializeQuestionPublic(q, progressMap.get(q.slug) || null));

    return res.status(200).json({
      status: 'success',
      data: {
        questions,
        pagination: {
          page: safePage,
          limit,
          total,
          totalPages
        }
      }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/aptitude/questions/:slug
 */
export const getAptitudeQuestionBySlug = async (req, res, next) => {
  try {
    const q = QUESTION_MAP.get(req.params.slug);
    if (!q) {
      return res.status(404).json({
        status: 'error',
        message: 'Aptitude question not found.'
      });
    }

    const prog = await AptitudeProgress.findOne({
      userId: req.user._id,
      questionSlug: q.slug
    }).lean();

    return res.status(200).json({
      status: 'success',
      data: {
        question: serializeQuestionPublic(q, prog)
      }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/aptitude/questions/:slug/answer
 */
export const submitPracticeAnswer = async (req, res, next) => {
  try {
    const q = QUESTION_MAP.get(req.params.slug);
    if (!q) {
      return res.status(404).json({
        status: 'error',
        message: 'Aptitude question not found.'
      });
    }

    const { selectedIndex, timeSpentSeconds = 0 } = req.body || {};
    if (
      !Number.isInteger(selectedIndex) ||
      selectedIndex < 0 ||
      selectedIndex >= q.options.length
    ) {
      return res.status(400).json({
        status: 'error',
        message: 'Please select a valid answer option (0–3).'
      });
    }

    const clampedTime = Math.min(3600, Math.max(0, Math.round(Number(timeSpentSeconds) || 0)));
    const isCorrect = selectedIndex === q.correctIndex;
    const now = new Date();

    let prog = await AptitudeProgress.findOne({
      userId: req.user._id,
      questionSlug: q.slug
    });

    if (!prog) {
      prog = new AptitudeProgress({
        userId: req.user._id,
        questionSlug: q.slug,
        section: q.section,
        topic: q.topic
      });
    }

    prog.attempts += 1;
    if (isCorrect) {
      prog.correctAttempts += 1;
      prog.isSolved = true;
      prog.solvedAt = prog.solvedAt || now;
    }
    prog.lastSelectedIndex = selectedIndex;
    prog.lastIsCorrect = isCorrect;
    prog.lastTimeSpentSeconds = clampedTime;
    prog.totalTimeSpentSeconds += clampedTime;
    prog.lastAttemptedAt = now;
    await prog.save();

    const { sectionsSummary } = await buildUserAptitudeStats(req.user._id, q.section);
    const activeSection = sectionsSummary.find((s) => s.id === q.section);

    return res.status(200).json({
      status: 'success',
      data: {
        result: {
          questionSlug: q.slug,
          selectedIndex,
          correctIndex: q.correctIndex,
          isCorrect,
          explanation: q.explanation,
          timeSpentSeconds: clampedTime
        },
        question: serializeQuestionPublic(q, prog, true),
        activeSection
      }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * PATCH /api/aptitude/questions/:slug/progress
 */
export const updateAptitudeProgress = async (req, res, next) => {
  try {
    const q = QUESTION_MAP.get(req.params.slug);
    if (!q) {
      return res.status(404).json({
        status: 'error',
        message: 'Aptitude question not found.'
      });
    }

    const { toggleBookmark, bookmarked } = req.body || {};
    let prog = await AptitudeProgress.findOne({
      userId: req.user._id,
      questionSlug: q.slug
    });

    if (!prog) {
      prog = new AptitudeProgress({
        userId: req.user._id,
        questionSlug: q.slug,
        section: q.section,
        topic: q.topic
      });
    }

    if (typeof toggleBookmark === 'boolean' && toggleBookmark) {
      prog.bookmarked = !prog.bookmarked;
    } else if (typeof bookmarked === 'boolean') {
      prog.bookmarked = bookmarked;
    }

    await prog.save();

    const { sectionsSummary } = await buildUserAptitudeStats(req.user._id, q.section);
    const activeSection = sectionsSummary.find((s) => s.id === q.section);

    return res.status(200).json({
      status: 'success',
      data: {
        question: serializeQuestionPublic(q, prog),
        activeSection
      }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/aptitude/mock-tests
 */
export const createMockTest = async (req, res, next) => {
  try {
    const {
      section,
      topic = 'All',
      difficulty = 'All',
      questionCount = 5,
      secondsPerQuestion = 60
    } = req.body || {};

    const normalizedSection = String(section || '').trim().toLowerCase();
    if (!VALID_SECTION_IDS.has(normalizedSection)) {
      return res.status(400).json({
        status: 'error',
        message: 'Valid section (quantitative, logical, or verbal) is required.'
      });
    }

    const sectionInfo = SECTION_MAP.get(normalizedSection);
    const normalizedTopic = String(topic || 'All').trim();
    if (normalizedTopic !== 'All' && !sectionInfo.topics.includes(normalizedTopic)) {
      return res.status(400).json({
        status: 'error',
        message: `Topic "${normalizedTopic}" does not belong to ${sectionInfo.title}.`
      });
    }

    const normalizedDifficulty = String(difficulty || 'All').trim();
    if (normalizedDifficulty !== 'All' && !VALID_DIFFICULTIES.has(normalizedDifficulty)) {
      return res.status(400).json({
        status: 'error',
        message: 'Invalid difficulty filter. Use All, Easy, Medium, or Hard.'
      });
    }

    const pool = APTITUDE_QUESTIONS.filter((q) => {
      if (q.section !== normalizedSection) return false;
      if (normalizedTopic !== 'All' && q.topic !== normalizedTopic) return false;
      if (normalizedDifficulty !== 'All' && q.difficulty !== normalizedDifficulty) return false;
      return true;
    });

    if (pool.length === 0) {
      return res.status(400).json({
        status: 'error',
        message: 'No questions match your selected mock test filters.'
      });
    }

    const requestedCount = Math.min(20, Math.max(1, parseInt(questionCount, 10) || 5));
    const selectedQuestions = shuffleFisherYates(pool).slice(0, Math.min(requestedCount, pool.length));
    const secPerQ = Math.min(180, Math.max(30, parseInt(secondsPerQuestion, 10) || 60));
    const durationSeconds = selectedQuestions.length * secPerQ;

    const attempt = await AptitudeAttempt.create({
      userId: req.user._id,
      section: normalizedSection,
      topicFilter: normalizedTopic,
      difficultyFilter: normalizedDifficulty,
      questionSlugs: selectedQuestions.map((q) => q.slug),
      answers: [],
      status: 'in_progress',
      durationSeconds,
      startedAt: new Date(),
      totalQuestions: selectedQuestions.length,
      unansweredCount: selectedQuestions.length
    });

    return res.status(201).json({
      status: 'success',
      data: {
        attempt: {
          id: String(attempt._id),
          section: attempt.section,
          topicFilter: attempt.topicFilter,
          difficultyFilter: attempt.difficultyFilter,
          status: attempt.status,
          durationSeconds: attempt.durationSeconds,
          remainingSeconds: attempt.durationSeconds,
          startedAt: attempt.startedAt,
          totalQuestions: attempt.totalQuestions
        },
        questions: selectedQuestions.map((q) => serializeMockQuestion(q, false))
      }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/aptitude/attempts?section=quantitative|logical|verbal
 */
export const getAptitudeAttempts = async (req, res, next) => {
  try {
    const section = String(req.query.section || '').trim().toLowerCase();
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 20));
    const query = { userId: req.user._id };
    if (section) {
      if (!VALID_SECTION_IDS.has(section)) {
        return res.status(400).json({ status: 'error', message: 'Invalid aptitude section.' });
      }
      query.section = section;
    }

    const attempts = await AptitudeAttempt.find(query)
      .sort({ createdAt: -1 })
      .limit(limit)
      .lean();

    return res.status(200).json({
      status: 'success',
      data: {
        attempts: attempts.map((a) => ({
          id: String(a._id),
          section: a.section,
          topicFilter: a.topicFilter,
          difficultyFilter: a.difficultyFilter,
          status: a.status,
          durationSeconds: a.durationSeconds,
          startedAt: a.startedAt,
          submittedAt: a.submittedAt,
          elapsedSeconds: a.elapsedSeconds,
          totalQuestions: a.totalQuestions,
          answeredCount: a.answeredCount,
          correctCount: a.correctCount,
          incorrectCount: a.incorrectCount,
          unansweredCount: a.unansweredCount,
          score: a.score,
          accuracy: a.accuracy,
          autoSubmitted: a.autoSubmitted
        }))
      }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/aptitude/attempts/:id
 */
export const getAptitudeAttemptById = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ status: 'error', message: 'Invalid attempt identifier.' });
    }

    const attempt = await AptitudeAttempt.findOne({ _id: id, userId: req.user._id }).lean();
    if (!attempt) {
      return res.status(404).json({ status: 'error', message: 'Mock test attempt not found.' });
    }

    const answerMap = new Map((attempt.answers || []).map((a) => [a.questionSlug, a]));
    const completed = attempt.status === 'completed';
    const questions = attempt.questionSlugs
      .map((slug) => QUESTION_MAP.get(slug))
      .filter(Boolean)
      .map((q) => serializeMockQuestion(q, completed, answerMap.get(q.slug) || null));

    const elapsedSinceStart = Math.floor((Date.now() - new Date(attempt.startedAt).getTime()) / 1000);
    const remainingSeconds = completed ? 0 : Math.max(0, attempt.durationSeconds - elapsedSinceStart);

    return res.status(200).json({
      status: 'success',
      data: {
        attempt: {
          id: String(attempt._id),
          section: attempt.section,
          topicFilter: attempt.topicFilter,
          difficultyFilter: attempt.difficultyFilter,
          status: attempt.status,
          durationSeconds: attempt.durationSeconds,
          remainingSeconds,
          startedAt: attempt.startedAt,
          submittedAt: attempt.submittedAt,
          elapsedSeconds: attempt.elapsedSeconds,
          totalQuestions: attempt.totalQuestions,
          answeredCount: attempt.answeredCount,
          correctCount: attempt.correctCount,
          incorrectCount: attempt.incorrectCount,
          unansweredCount: attempt.unansweredCount,
          score: attempt.score,
          accuracy: attempt.accuracy,
          autoSubmitted: attempt.autoSubmitted
        },
        questions
      }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/aptitude/attempts/:id/submit
 */
export const submitMockTest = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ status: 'error', message: 'Invalid attempt identifier.' });
    }

    const attempt = await AptitudeAttempt.findOne({ _id: id, userId: req.user._id });
    if (!attempt) {
      return res.status(404).json({ status: 'error', message: 'Mock test attempt not found.' });
    }

    if (attempt.status === 'completed') {
      return res.status(409).json({
        status: 'error',
        message: 'This mock test attempt has already been submitted.'
      });
    }

    const { answers = [], autoSubmitted = false } = req.body || {};
    const submittedMap = new Map();
    if (Array.isArray(answers)) {
      for (const entry of answers) {
        if (!entry || typeof entry.questionSlug !== 'string') continue;
        const idx = entry.selectedIndex;
        const validIdx = Number.isInteger(idx) && idx >= 0 && idx <= 3 ? idx : null;
        const timeSec = Math.min(3600, Math.max(0, Math.round(Number(entry.timeSpentSeconds) || 0)));
        submittedMap.set(entry.questionSlug, { selectedIndex: validIdx, timeSpentSeconds: timeSec });
      }
    }

    const now = new Date();
    const serverElapsed = Math.max(
      0,
      Math.round((now.getTime() - new Date(attempt.startedAt).getTime()) / 1000)
    );
    const boundedElapsed = Math.min(attempt.durationSeconds, serverElapsed);

    let answeredCount = 0;
    let correctCount = 0;
    let incorrectCount = 0;
    const gradedAnswers = [];
    const progressOps = [];

    for (const slug of attempt.questionSlugs) {
      const q = QUESTION_MAP.get(slug);
      if (!q) continue;
      const incoming = submittedMap.get(slug);
      const selectedIndex = incoming?.selectedIndex ?? null;
      const timeSpentSeconds = incoming?.timeSpentSeconds || 0;
      const isAnswered = selectedIndex !== null;
      const isCorrect = isAnswered && selectedIndex === q.correctIndex;

      if (isAnswered) {
        answeredCount += 1;
        if (isCorrect) correctCount += 1;
        else incorrectCount += 1;

        const updateDoc = {
          $inc: {
            attempts: 1,
            correctAttempts: isCorrect ? 1 : 0,
            totalTimeSpentSeconds: timeSpentSeconds
          },
          $set: {
            section: q.section,
            topic: q.topic,
            lastSelectedIndex: selectedIndex,
            lastIsCorrect: isCorrect,
            lastTimeSpentSeconds: timeSpentSeconds,
            lastAttemptedAt: now,
            ...(isCorrect ? { isSolved: true, solvedAt: now } : {})
          },
          $setOnInsert: {
            bookmarked: false
          }
        };
        progressOps.push({
          updateOne: {
            filter: { userId: req.user._id, questionSlug: q.slug },
            update: updateDoc,
            upsert: true
          }
        });
      }

      gradedAnswers.push({
        questionSlug: q.slug,
        selectedIndex,
        isCorrect,
        timeSpentSeconds
      });
    }

    if (progressOps.length > 0) {
      await AptitudeProgress.bulkWrite(progressOps);
    }

    const totalQuestions = attempt.questionSlugs.length;
    const unansweredCount = Math.max(0, totalQuestions - answeredCount);
    const accuracy = totalQuestions > 0 ? Math.round((correctCount / totalQuestions) * 100) : 0;

    attempt.answers = gradedAnswers;
    attempt.status = 'completed';
    attempt.submittedAt = now;
    attempt.elapsedSeconds = boundedElapsed;
    attempt.answeredCount = answeredCount;
    attempt.correctCount = correctCount;
    attempt.incorrectCount = incorrectCount;
    attempt.unansweredCount = unansweredCount;
    attempt.score = correctCount;
    attempt.accuracy = accuracy;
    attempt.autoSubmitted = Boolean(autoSubmitted || serverElapsed >= attempt.durationSeconds);
    await attempt.save();

    const answerMap = new Map(gradedAnswers.map((a) => [a.questionSlug, a]));
    const reviewQuestions = attempt.questionSlugs
      .map((slug) => QUESTION_MAP.get(slug))
      .filter(Boolean)
      .map((q) => serializeMockQuestion(q, true, answerMap.get(q.slug) || null));

    const { sectionsSummary } = await buildUserAptitudeStats(req.user._id, attempt.section);
    const activeSection = sectionsSummary.find((s) => s.id === attempt.section);

    return res.status(200).json({
      status: 'success',
      data: {
        attempt: {
          id: String(attempt._id),
          section: attempt.section,
          topicFilter: attempt.topicFilter,
          difficultyFilter: attempt.difficultyFilter,
          status: attempt.status,
          durationSeconds: attempt.durationSeconds,
          remainingSeconds: 0,
          startedAt: attempt.startedAt,
          submittedAt: attempt.submittedAt,
          elapsedSeconds: attempt.elapsedSeconds,
          totalQuestions,
          answeredCount,
          correctCount,
          incorrectCount,
          unansweredCount,
          score: attempt.score,
          accuracy: attempt.accuracy,
          autoSubmitted: attempt.autoSubmitted
        },
        questions: reviewQuestions,
        activeSection
      }
    });
  } catch (error) {
    next(error);
  }
};
