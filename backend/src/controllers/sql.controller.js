import SqlProgress from '../models/SqlProgress.js';
import { SQL_PROBLEMS, SQL_TOPICS } from '../data/sqlProblems.js';
import {
  executeSqlInSandbox,
  compareSqlResults,
  isSqlRunnerAvailable
} from '../services/sqlRunner.service.js';

const PROBLEM_MAP = new Map(SQL_PROBLEMS.map((p) => [p.slug, p]));
const VALID_STATUSES = new Set(['unsolved', 'attempted', 'solved']);

async function buildSqlSummary(userId) {
  const progressRows = await SqlProgress.find({ userId }).lean();
  const progressMap = new Map(progressRows.map((row) => [row.problemSlug, row]));

  let solvedCount = 0;
  let attemptedCount = 0;
  let savedQueriesCount = 0;
  const difficultyBreakdown = {
    Easy: { total: 0, solved: 0 },
    Medium: { total: 0, solved: 0 },
    Hard: { total: 0, solved: 0 }
  };

  for (const prob of SQL_PROBLEMS) {
    const prog = progressMap.get(prob.slug);
    const diff = difficultyBreakdown[prob.difficulty] ? prob.difficulty : 'Medium';
    difficultyBreakdown[diff].total += 1;

    if (prog?.status === 'solved') {
      solvedCount += 1;
      difficultyBreakdown[diff].solved += 1;
    } else if (prog?.status === 'attempted') {
      attemptedCount += 1;
    }
    if (Array.isArray(prog?.savedQueries)) {
      savedQueriesCount += prog.savedQueries.length;
    }
  }

  const totalQuestions = SQL_PROBLEMS.length;
  const completionPercentage = totalQuestions > 0 ? Math.round((solvedCount / totalQuestions) * 100) : 0;

  return {
    progressMap,
    summary: {
      totalQuestions,
      solvedCount,
      attemptedCount,
      savedQueriesCount,
      completionPercentage,
      difficultyBreakdown,
      runnerAvailable: await isSqlRunnerAvailable()
    }
  };
}

/**
 * GET /api/sql/meta
 */
export const getSqlMeta = async (req, res, next) => {
  try {
    const { progressMap, summary } = await buildSqlSummary(req.user._id);

    const topics = SQL_TOPICS.map((topicName) => {
      const matching = SQL_PROBLEMS.filter((p) => p.topic === topicName);
      const solved = matching.filter((p) => progressMap.get(p.slug)?.status === 'solved').length;
      return {
        id: topicName,
        label: topicName,
        total: matching.length,
        solved
      };
    });

    return res.status(200).json({
      status: 'success',
      data: {
        topics,
        summary
      }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/sql/questions
 */
export const getSqlQuestions = async (req, res, next) => {
  try {
    const {
      search = '',
      difficulty = '',
      topic = '',
      status = '',
      page = '1',
      limit = '15'
    } = req.query;

    const { progressMap } = await buildSqlSummary(req.user._id);

    const searchLower = search.trim().toLowerCase();
    const diffFilter = difficulty.trim();
    const topicFilter = topic.trim().toLowerCase();
    const statusFilter = status.trim().toLowerCase();

    const filtered = SQL_PROBLEMS.filter((prob) => {
      const prog = progressMap.get(prob.slug);
      const probStatus = prog?.status || 'unsolved';
      const savedCount = prog?.savedQueries?.length || 0;

      if (diffFilter && diffFilter !== 'All' && prob.difficulty !== diffFilter) return false;
      if (topicFilter && topicFilter !== 'all' && prob.topic.toLowerCase() !== topicFilter) return false;

      if (statusFilter && statusFilter !== 'all') {
        if (statusFilter === 'saved' && savedCount === 0) return false;
        if (['solved', 'attempted', 'unsolved'].includes(statusFilter) && probStatus !== statusFilter) {
          return false;
        }
      }

      if (searchLower) {
        const hay = `${prob.title} ${prob.topic} ${prob.description} ${prob.slug}`.toLowerCase();
        if (!hay.includes(searchLower)) return false;
      }

      return true;
    }).sort((a, b) => a.order - b.order);

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10) || 15));
    const total = filtered.length;
    const totalPages = Math.max(1, Math.ceil(total / limitNum));
    const safePage = Math.min(pageNum, totalPages);
    const start = (safePage - 1) * limitNum;

    const questions = filtered.slice(start, start + limitNum).map((prob) => {
      const prog = progressMap.get(prob.slug);
      return {
        slug: prob.slug,
        title: prob.title,
        topic: prob.topic,
        difficulty: prob.difficulty,
        order: prob.order,
        tableNames: (prob.schemas || []).map((t) => t.name),
        status: prog?.status || 'unsolved',
        savedCount: prog?.savedQueries?.length || 0
      };
    });

    return res.status(200).json({
      status: 'success',
      data: {
        questions,
        pagination: {
          page: safePage,
          limit: limitNum,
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
 * GET /api/sql/questions/:slug
 */
export const getSqlQuestionBySlug = async (req, res, next) => {
  try {
    const { slug } = req.params;
    const problem = PROBLEM_MAP.get(slug);
    if (!problem) {
      return res.status(404).json({
        status: 'error',
        message: 'SQL practice question not found.'
      });
    }

    const [progress, expectedPreview, runnerAvailable] = await Promise.all([
      SqlProgress.findOne({ userId: req.user._id, problemSlug: slug }).lean(),
      executeSqlInSandbox({
        setupSql: problem.setupSql,
        userSql: problem.expectedQuery,
        timeoutLimitRows: 10
      }),
      isSqlRunnerAvailable()
    ]);

    const ordered = [...SQL_PROBLEMS].sort((a, b) => a.order - b.order);
    const idx = ordered.findIndex((p) => p.slug === slug);
    const prev = idx > 0 ? ordered[idx - 1] : null;
    const nextQ = idx >= 0 && idx < ordered.length - 1 ? ordered[idx + 1] : null;

    // Fetch tiny table preview rows (top 4 rows per table) safely so user sees test data shape
    const tablePreviews = {};
    if (runnerAvailable) {
      for (const tbl of problem.schemas || []) {
        const preview = await executeSqlInSandbox({
          setupSql: problem.setupSql,
          userSql: `SELECT * FROM ${tbl.name} LIMIT 4`,
          timeoutLimitRows: 4
        });
        if (preview.status === 'success') {
          tablePreviews[tbl.name] = preview.rows;
        }
      }
    }

    return res.status(200).json({
      status: 'success',
      data: {
        question: {
          slug: problem.slug,
          title: problem.title,
          topic: problem.topic,
          difficulty: problem.difficulty,
          order: problem.order,
          description: problem.description,
          constraints: problem.constraints,
          hints: problem.hints,
          explanation: problem.explanation,
          referenceQuery: problem.expectedQuery,
          schemas: problem.schemas,
          tablePreviews,
          starterQuery: problem.starterQuery,
          orderSensitive: problem.orderSensitive,
          expectedPreview:
            expectedPreview.status === 'success'
              ? {
                  columns: expectedPreview.columns,
                  rows: expectedPreview.rows.slice(0, 5),
                  rowValues: (expectedPreview.rowValues || []).slice(0, 5),
                  totalRows: expectedPreview.rowCount
                }
              : null
        },
        progress: {
          status: progress?.status || 'unsolved',
          solvedAt: progress?.solvedAt || null,
          draftSql: progress?.draftSql || '',
          savedQueries: progress?.savedQueries || [],
          lastCheckedAt: progress?.lastCheckedAt || null
        },
        navigation: {
          prevSlug: prev?.slug || null,
          nextSlug: nextQ?.slug || null
        },
        runnerAvailable
      }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/sql/questions/:slug/run
 */
export const runSqlQuery = async (req, res, next) => {
  try {
    const { slug } = req.params;
    const problem = PROBLEM_MAP.get(slug);
    if (!problem) {
      return res.status(404).json({ status: 'error', message: 'SQL question not found.' });
    }

    const { sql } = req.body || {};
    const execResult = await executeSqlInSandbox({
      setupSql: problem.setupSql,
      userSql: sql
    });

    if (execResult.status === 'unavailable') {
      return res.status(503).json({
        status: 'error',
        code: 'SQL_RUNNER_UNAVAILABLE',
        message: execResult.error
      });
    }

    if (execResult.status === 'validation_error' || execResult.status === 'sql_error') {
      return res.status(400).json({
        status: 'error',
        code: execResult.status.toUpperCase(),
        message: execResult.error,
        durationMs: execResult.durationMs
      });
    }

    return res.status(200).json({
      status: 'success',
      data: {
        columns: execResult.columns,
        rows: execResult.rows,
        rowValues: execResult.rowValues,
        rowCount: execResult.rowCount,
        truncated: execResult.truncated,
        durationMs: execResult.durationMs
      }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/sql/questions/:slug/check
 * Grades user SQL query against both primary dataset and secondary validation dataset
 */
export const checkSqlAnswer = async (req, res, next) => {
  try {
    const { slug } = req.params;
    const problem = PROBLEM_MAP.get(slug);
    if (!problem) {
      return res.status(404).json({ status: 'error', message: 'SQL question not found.' });
    }

    const { sql } = req.body || {};

    const [userPrimary, expectedPrimary] = await Promise.all([
      executeSqlInSandbox({ setupSql: problem.setupSql, userSql: sql }),
      executeSqlInSandbox({ setupSql: problem.setupSql, userSql: problem.expectedQuery })
    ]);

    if (userPrimary.status === 'unavailable' || expectedPrimary.status === 'unavailable') {
      return res.status(503).json({
        status: 'error',
        code: 'SQL_RUNNER_UNAVAILABLE',
        message: 'SQL execution engine is unavailable in this environment.'
      });
    }

    if (userPrimary.status === 'validation_error' || userPrimary.status === 'sql_error') {
      return res.status(400).json({
        status: 'error',
        code: userPrimary.status.toUpperCase(),
        message: userPrimary.error
      });
    }

    const primaryCompare = compareSqlResults({
      userResult: userPrimary,
      expectedResult: expectedPrimary,
      orderSensitive: problem.orderSensitive
    });

    let secondaryCompare = { passed: false, reason: 'Skipped due to primary dataset mismatch.' };
    if (primaryCompare.passed) {
      const [userVal, expectedVal] = await Promise.all([
        executeSqlInSandbox({ setupSql: problem.validationSetupSql, userSql: sql }),
        executeSqlInSandbox({ setupSql: problem.validationSetupSql, userSql: problem.expectedQuery })
      ]);
      secondaryCompare = compareSqlResults({
        userResult: userVal,
        expectedResult: expectedVal,
        orderSensitive: problem.orderSensitive
      });
    }

    const passed = primaryCompare.passed && secondaryCompare.passed;
    const feedback = passed
      ? 'Accepted! Your query passed both the sample dataset and the hidden validation dataset.'
      : !primaryCompare.passed
      ? `Sample Dataset Check Failed: ${primaryCompare.reason}`
      : `Hidden Edge-Case Check Failed: ${secondaryCompare.reason}`;

    let prog = await SqlProgress.findOne({ userId: req.user._id, problemSlug: slug });
    if (!prog) {
      prog = new SqlProgress({ userId: req.user._id, problemSlug: slug });
    }
    if (passed) {
      prog.status = 'solved';
      prog.solvedAt = prog.solvedAt || new Date();
    } else if (prog.status !== 'solved') {
      prog.status = 'attempted';
    }
    prog.draftSql = typeof sql === 'string' ? sql.slice(0, 8000) : prog.draftSql;
    prog.lastCheckedAt = new Date();
    await prog.save();

    const { summary } = await buildSqlSummary(req.user._id);

    return res.status(200).json({
      status: 'success',
      data: {
        passed,
        feedback,
        primaryPassed: primaryCompare.passed,
        validationPassed: secondaryCompare.passed,
        userOutput: {
          columns: userPrimary.columns,
          rows: userPrimary.rows,
          rowValues: userPrimary.rowValues,
          rowCount: userPrimary.rowCount,
          durationMs: userPrimary.durationMs
        },
        progress: {
          status: prog.status,
          solvedAt: prog.solvedAt,
          draftSql: prog.draftSql,
          savedQueries: prog.savedQueries
        },
        summary
      }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * PATCH /api/sql/questions/:slug/progress
 * Toggle solved, save draft SQL, save named query, or delete saved query
 */
export const updateSqlProgress = async (req, res, next) => {
  try {
    const { slug } = req.params;
    const problem = PROBLEM_MAP.get(slug);
    if (!problem) {
      return res.status(404).json({ status: 'error', message: 'SQL question not found.' });
    }

    const { status, toggleSolved, draftSql, saveQuery, deleteSavedQueryId } = req.body || {};

    let prog = await SqlProgress.findOne({ userId: req.user._id, problemSlug: slug });
    if (!prog) {
      prog = new SqlProgress({ userId: req.user._id, problemSlug: slug });
    }

    if (toggleSolved === true) {
      if (prog.status === 'solved') {
        prog.status = 'unsolved';
        prog.solvedAt = null;
      } else {
        prog.status = 'solved';
        prog.solvedAt = new Date();
      }
    } else if (typeof status === 'string' && VALID_STATUSES.has(status)) {
      prog.status = status;
      prog.solvedAt = status === 'solved' ? prog.solvedAt || new Date() : null;
    }

    if (typeof draftSql === 'string') {
      if (draftSql.length > 8000) {
        return res.status(400).json({ status: 'error', message: 'Draft SQL exceeds 8000 characters.' });
      }
      prog.draftSql = draftSql;
    }

    if (saveQuery && typeof saveQuery.sql === 'string') {
      const trimmedSql = saveQuery.sql.trim();
      if (!trimmedSql) {
        return res.status(400).json({ status: 'error', message: 'Cannot save an empty query.' });
      }
      const label =
        typeof saveQuery.label === 'string' && saveQuery.label.trim()
          ? saveQuery.label.trim().slice(0, 120)
          : `Saved Query #${(prog.savedQueries?.length || 0) + 1}`;
      prog.savedQueries.unshift({
        label,
        sql: trimmedSql.slice(0, 8000),
        savedAt: new Date()
      });
      if (prog.savedQueries.length > 20) {
        prog.savedQueries = prog.savedQueries.slice(0, 20);
      }
    }

    if (deleteSavedQueryId) {
      prog.savedQueries = prog.savedQueries.filter(
        (item) => String(item._id) !== String(deleteSavedQueryId)
      );
    }

    await prog.save();
    const { summary } = await buildSqlSummary(req.user._id);

    return res.status(200).json({
      status: 'success',
      data: {
        progress: {
          problemSlug: prog.problemSlug,
          status: prog.status,
          solvedAt: prog.solvedAt,
          draftSql: prog.draftSql,
          savedQueries: prog.savedQueries
        },
        summary
      }
    });
  } catch (error) {
    next(error);
  }
};
