import CodingProblem from '../models/CodingProblem.js';
import DsaProgress from '../models/DsaProgress.js';
import DsaSubmission from '../models/DsaSubmission.js';
import { allCodingProblems, seedCodingProblems } from '../data/codingProblems/index.js';
import { DSA_TOPICS, DSA_COMPANIES, DSA_PATTERNS } from '../data/codingProblems/dsaMetadata.js';
import { executeCode, isCodeExecutionConfigured, getCodeRunnerInfo } from '../services/codeExecution.service.js';
import {
  wrapDsaEntryPoint,
  buildBatchDsaHarness,
  parseBatchDsaOutput
} from '../services/codeRunner.service.js';

const VALID_LANGUAGES = new Set(['javascript', 'python', 'java', 'cpp']);
const VALID_STATUSES = new Set(['unsolved', 'attempted', 'solved']);

let seedPromise = null;

async function ensureDsaProblemsSeeded() {
  if (seedPromise) {
    return seedPromise;
  }

  seedPromise = (async () => {
    const count = await CodingProblem.countDocuments();
    const enrichedCheck = count >= allCodingProblems.length
      ? await CodingProblem.exists({
          primaryTopic: { $exists: true, $ne: '' },
          companies: { $exists: true, $not: { $size: 0 } }
        })
      : null;
    const driverCheck = enrichedCheck
      ? await CodingProblem.exists({ slug: 'array-leader-elements', 'driver.methodName': 'leaders' })
      : null;

    if (!enrichedCheck || !driverCheck) {
      await seedCodingProblems();
    }
  })();

  try {
    await seedPromise;
  } catch (err) {
    seedPromise = null;
    throw err;
  }
}

async function computeCompletionSummary(userId) {
  const [problems, progressRows] = await Promise.all([
    CodingProblem.find({}, 'slug difficulty primaryTopic topics companies patterns').lean(),
    DsaProgress.find({ userId }).lean()
  ]);

  const progressMap = new Map(progressRows.map((row) => [row.problemSlug, row]));

  let solvedCount = 0;
  let attemptedCount = 0;
  let bookmarkedCount = 0;
  const difficultyBreakdown = {
    Easy: { total: 0, solved: 0 },
    Medium: { total: 0, solved: 0 },
    Hard: { total: 0, solved: 0 }
  };

  for (const prob of problems) {
    const prog = progressMap.get(prob.slug);
    const diff = difficultyBreakdown[prob.difficulty] ? prob.difficulty : 'Medium';
    difficultyBreakdown[diff].total += 1;

    if (prog?.status === 'solved') {
      solvedCount += 1;
      difficultyBreakdown[diff].solved += 1;
    } else if (prog?.status === 'attempted') {
      attemptedCount += 1;
    }
    if (prog?.bookmarked) {
      bookmarkedCount += 1;
    }
  }

  const totalProblems = problems.length;
  const completionPercentage = totalProblems > 0 ? Math.round((solvedCount / totalProblems) * 100) : 0;

  const runnerInfo = getCodeRunnerInfo();

  return {
    problems,
    progressMap,
    summary: {
      totalProblems,
      solvedCount,
      attemptedCount,
      bookmarkedCount,
      completionPercentage,
      difficultyBreakdown,
      runnerAvailable: runnerInfo.available,
      runnerProvider: runnerInfo.provider,
      runnerLabel: runnerInfo.label
    }
  };
}

function buildTopicFilterCondition(topicParam) {
  if (!topicParam || topicParam === 'All') return null;
  const normalized = topicParam.trim().toLowerCase();
  const matched = DSA_TOPICS.find(
    (item) => item.id.toLowerCase() === normalized || item.tags.includes(normalized)
  );
  if (matched) {
    return {
      $or: [
        { primaryTopic: matched.id },
        { topics: { $in: matched.tags } }
      ]
    };
  }
  return {
    $or: [
      { primaryTopic: new RegExp(`^${topicParam.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i') },
      { topics: normalized }
    ]
  };
}

/**
 * GET /api/dsa/meta
 * Returns DSA categories, companies, patterns, counts, and completion summary for authenticated user
 */
export const getDsaMeta = async (req, res, next) => {
  try {
    await ensureDsaProblemsSeeded();
    const { problems, progressMap, summary } = await computeCompletionSummary(req.user._id);

    const topics = DSA_TOPICS.map((topicObj) => {
      const matching = problems.filter(
        (p) =>
          p.primaryTopic === topicObj.id ||
          (Array.isArray(p.topics) && topicObj.tags.some((tag) => p.topics.includes(tag)))
      );
      const solved = matching.filter((p) => progressMap.get(p.slug)?.status === 'solved').length;
      return {
        id: topicObj.id,
        label: topicObj.label,
        total: matching.length,
        solved
      };
    });

    const companies = DSA_COMPANIES.map((company) => {
      const matching = problems.filter((p) => Array.isArray(p.companies) && p.companies.includes(company));
      const solved = matching.filter((p) => progressMap.get(p.slug)?.status === 'solved').length;
      return {
        name: company,
        total: matching.length,
        solved
      };
    });

    const patterns = DSA_PATTERNS.map((pattern) => {
      const matching = problems.filter((p) => Array.isArray(p.patterns) && p.patterns.includes(pattern));
      return {
        name: pattern,
        total: matching.length
      };
    }).filter((p) => p.total > 0);

    return res.status(200).json({
      status: 'success',
      data: {
        topics,
        companies,
        patterns,
        summary
      }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/dsa/problems
 * Search, filter (difficulty, topic, company, pattern, status), and paginate DSA problems
 */
export const getDsaProblems = async (req, res, next) => {
  try {
    await ensureDsaProblemsSeeded();

    const {
      search = '',
      difficulty = '',
      topic = '',
      company = '',
      pattern = '',
      status = '',
      page = '1',
      limit = '15'
    } = req.query;

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10) || 15));

    const userProgress = await DsaProgress.find({ userId: req.user._id }).lean();
    const progressMap = new Map(userProgress.map((p) => [p.problemSlug, p]));

    const andConditions = [];

    if (difficulty && difficulty !== 'All') {
      andConditions.push({ difficulty });
    }

    const topicCondition = buildTopicFilterCondition(topic);
    if (topicCondition) {
      andConditions.push(topicCondition);
    }

    if (company && company !== 'All') {
      andConditions.push({ companies: company.trim() });
    }

    if (pattern && pattern !== 'All') {
      andConditions.push({ patterns: pattern.trim() });
    }

    if (search && search.trim()) {
      const escaped = search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(escaped, 'i');
      andConditions.push({
        $or: [
          { title: regex },
          { slug: regex },
          { primaryTopic: regex },
          { topics: regex },
          { companies: regex },
          { patterns: regex }
        ]
      });
    }

    const statusNorm = status.trim().toLowerCase();
    if (statusNorm === 'solved') {
      const solvedSlugs = userProgress.filter((p) => p.status === 'solved').map((p) => p.problemSlug);
      andConditions.push({ slug: { $in: solvedSlugs } });
    } else if (statusNorm === 'attempted') {
      const attemptedSlugs = userProgress.filter((p) => p.status === 'attempted').map((p) => p.problemSlug);
      andConditions.push({ slug: { $in: attemptedSlugs } });
    } else if (statusNorm === 'bookmarked') {
      const bookmarkedSlugs = userProgress.filter((p) => p.bookmarked).map((p) => p.problemSlug);
      andConditions.push({ slug: { $in: bookmarkedSlugs } });
    } else if (statusNorm === 'unsolved') {
      const touchedSlugs = userProgress
        .filter((p) => p.status === 'solved' || p.status === 'attempted')
        .map((p) => p.problemSlug);
      if (touchedSlugs.length > 0) {
        andConditions.push({ slug: { $nin: touchedSlugs } });
      }
    }

    const query = andConditions.length > 0 ? { $and: andConditions } : {};

    const total = await CodingProblem.countDocuments(query);
    const totalPages = Math.max(1, Math.ceil(total / limitNum));
    const safePage = Math.min(pageNum, totalPages);
    const skip = (safePage - 1) * limitNum;

    const docs = await CodingProblem.find(query)
      .select('title slug difficulty primaryTopic topics companies patterns importance sampleTestCases')
      .sort({ importance: -1, title: 1 })
      .skip(skip)
      .limit(limitNum)
      .lean();

    const problems = docs.map((doc) => {
      const prog = progressMap.get(doc.slug);
      return {
        _id: doc._id,
        title: doc.title,
        slug: doc.slug,
        difficulty: doc.difficulty,
        primaryTopic: doc.primaryTopic || 'Arrays',
        topics: doc.topics || [],
        companies: doc.companies || [],
        patterns: doc.patterns || [],
        sampleCount: Array.isArray(doc.sampleTestCases) ? doc.sampleTestCases.length : 0,
        status: prog?.status || 'unsolved',
        bookmarked: Boolean(prog?.bookmarked),
        hasNotes: Boolean(prog?.notes && prog.notes.trim())
      };
    });

    return res.status(200).json({
      status: 'success',
      data: {
        problems,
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
 * GET /api/dsa/problems/:slug
 * Get full problem details, sample tests, personal progress, and user's submission history
 */
export const getDsaProblemBySlug = async (req, res, next) => {
  try {
    await ensureDsaProblemsSeeded();

    const { slug } = req.params;
    const problem = await CodingProblem.findOne({ slug })
      .select('-referenceSolution -normalizedHash')
      .lean();

    if (!problem) {
      return res.status(404).json({
        status: 'error',
        message: 'DSA problem not found.'
      });
    }

    const [progress, submissions, allOrdered] = await Promise.all([
      DsaProgress.findOne({ userId: req.user._id, problemSlug: slug }).lean(),
      DsaSubmission.find({ userId: req.user._id, problemSlug: slug })
        .sort({ createdAt: -1 })
        .limit(25)
        .lean(),
      CodingProblem.find({}, 'slug title')
        .sort({ importance: -1, title: 1 })
        .lean()
    ]);

    const currentIdx = allOrdered.findIndex((p) => p.slug === slug);
    const prevProblem = currentIdx > 0 ? allOrdered[currentIdx - 1] : null;
    const nextProblem = currentIdx >= 0 && currentIdx < allOrdered.length - 1 ? allOrdered[currentIdx + 1] : null;

    const totalTestCount =
      (Array.isArray(problem.sampleTestCases) ? problem.sampleTestCases.length : 0) +
      (Array.isArray(problem.hiddenTestCases) ? problem.hiddenTestCases.length : 0);

    const { hiddenTestCases: _omitted, ...safeProblem } = problem;

    return res.status(200).json({
      status: 'success',
      data: {
        problem: {
          ...safeProblem,
          totalTestCount
        },
        progress: {
          status: progress?.status || 'unsolved',
          solvedAt: progress?.solvedAt || null,
          bookmarked: Boolean(progress?.bookmarked),
          notes: progress?.notes || '',
          lastLanguage: progress?.lastLanguage || 'javascript',
          draftCode: progress?.draftCode || {},
          updatedAt: progress?.updatedAt || null
        },
        submissions,
        navigation: {
          prevSlug: prevProblem?.slug || null,
          prevTitle: prevProblem?.title || null,
          nextSlug: nextProblem?.slug || null,
          nextTitle: nextProblem?.title || null
        },
        runnerAvailable: getCodeRunnerInfo().available,
        runnerProvider: getCodeRunnerInfo().provider,
        runnerLabel: getCodeRunnerInfo().label
      }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * PATCH /api/dsa/problems/:slug/progress
 * Update solved status, bookmark, personal notes, or saved code draft for authenticated user
 */
export const updateDsaProgress = async (req, res, next) => {
  try {
    await ensureDsaProblemsSeeded();

    const { slug } = req.params;
    const problem = await CodingProblem.findOne({ slug }, '_id slug title').lean();
    if (!problem) {
      return res.status(404).json({
        status: 'error',
        message: 'DSA problem not found.'
      });
    }

    const { status, toggleSolved, bookmarked, toggleBookmark, notes, language, code } = req.body || {};

    let existing = await DsaProgress.findOne({ userId: req.user._id, problemSlug: slug });
    if (!existing) {
      existing = new DsaProgress({
        userId: req.user._id,
        problemId: problem._id,
        problemSlug: slug
      });
    }

    if (typeof toggleSolved === 'boolean' && toggleSolved) {
      if (existing.status === 'solved') {
        existing.status = 'unsolved';
        existing.solvedAt = null;
      } else {
        existing.status = 'solved';
        existing.solvedAt = new Date();
      }
    } else if (typeof status === 'string' && VALID_STATUSES.has(status)) {
      existing.status = status;
      existing.solvedAt = status === 'solved' ? existing.solvedAt || new Date() : null;
    }

    if (typeof toggleBookmark === 'boolean' && toggleBookmark) {
      existing.bookmarked = !existing.bookmarked;
    } else if (typeof bookmarked === 'boolean') {
      existing.bookmarked = bookmarked;
    }

    if (typeof notes === 'string') {
      if (notes.length > 10000) {
        return res.status(400).json({
          status: 'error',
          message: 'Notes cannot exceed 10,000 characters.'
        });
      }
      existing.notes = notes;
    }

    if (typeof language === 'string' && VALID_LANGUAGES.has(language)) {
      existing.lastLanguage = language;
      if (typeof code === 'string') {
        existing.draftCode = existing.draftCode || {};
        existing.draftCode[language] = code;
      }
    }

    await existing.save();

    const { summary } = await computeCompletionSummary(req.user._id);

    return res.status(200).json({
      status: 'success',
      data: {
        progress: {
          problemSlug: existing.problemSlug,
          status: existing.status,
          solvedAt: existing.solvedAt,
          bookmarked: existing.bookmarked,
          notes: existing.notes,
          lastLanguage: existing.lastLanguage,
          draftCode: existing.draftCode,
          updatedAt: existing.updatedAt
        },
        summary
      }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/dsa/problems/:slug/submissions
 * Fetch authenticated user's own submission history for a problem
 */
export const getDsaProblemSubmissions = async (req, res, next) => {
  try {
    const { slug } = req.params;
    const submissions = await DsaSubmission.find({
      userId: req.user._id,
      problemSlug: slug
    })
      .sort({ createdAt: -1 })
      .limit(25)
      .lean();

    return res.status(200).json({
      status: 'success',
      data: { submissions }
    });
  } catch (error) {
    next(error);
  }
};

const normalizeOutput = (val) => String(val ?? '').replace(/\r\n/g, '\n').trim();

const PROVIDER_ERROR_STATUSES = new Set(['rate_limited', 'auth_error', 'timeout', 'error']);

function mapProviderErrorResponse(res, exec) {
  const statusCode = exec.httpStatus || (exec.status === 'rate_limited' ? 429 : exec.status === 'timeout' ? 504 : 502);
  const code =
    exec.status === 'rate_limited'
      ? 'CODE_RUNNER_RATE_LIMITED'
      : exec.status === 'timeout'
      ? 'CODE_RUNNER_TIMEOUT'
      : exec.status === 'auth_error'
      ? 'CODE_RUNNER_AUTH_ERROR'
      : 'CODE_RUNNER_FAILED';
  return res.status(statusCode).json({
    status: 'error',
    code,
    provider: exec.provider,
    message: exec.stderr || 'The isolated remote code runner could not complete this request.'
  });
}

/**
 * POST /api/dsa/problems/:slug/run
 * Run candidate code against sample test cases or custom stdin using isolated remote sandbox
 */
export const runDsaCode = async (req, res, next) => {
  try {
    if (!isCodeExecutionConfigured()) {
      return res.status(503).json({
        status: 'error',
        code: 'CODE_RUNNER_UNAVAILABLE',
        message: 'Code execution is unavailable until an isolated remote runner (Judge0, Piston, Codapi, or Wandbox) is configured.'
      });
    }

    await ensureDsaProblemsSeeded();
    const { slug } = req.params;
    const { code, language = 'javascript', customInput } = req.body || {};

    if (typeof code !== 'string' || !code.trim()) {
      return res.status(400).json({ status: 'error', message: 'Solution code is required.' });
    }
    if (!VALID_LANGUAGES.has(language)) {
      return res.status(400).json({ status: 'error', message: 'Unsupported programming language.' });
    }

    const problem = await CodingProblem.findOne({ slug }).lean();
    if (!problem) {
      return res.status(404).json({ status: 'error', message: 'DSA problem not found.' });
    }

    const wrappedCode = wrapDsaEntryPoint(code.trim(), language, problem.driver);

    if (typeof customInput === 'string' && customInput.length > 0) {
      const exec = await executeCode({
        code: wrappedCode,
        language,
        stdin: customInput,
        timeout: 5000
      });
      if (exec.provider === 'none' || exec.status === 'no_provider') {
        return res.status(503).json({
          status: 'error',
          code: 'CODE_RUNNER_UNAVAILABLE',
          message: exec.stderr || 'Remote runner is unavailable.'
        });
      }
      if (PROVIDER_ERROR_STATUSES.has(exec.status)) {
        return mapProviderErrorResponse(res, exec);
      }
      return res.status(200).json({
        status: 'success',
        data: {
          mode: 'custom',
          execution: exec
        }
      });
    }

    const samples = problem.sampleTestCases || [];
    const results = [];
    const batch = buildBatchDsaHarness(code.trim(), language, samples.map((tc) => tc.input || ''), problem.driver);
    if (batch) {
      const exec = await executeCode({
        code: batch.code,
        language,
        stdin: batch.stdin,
        timeout: 8000
      });
      if (exec.provider === 'none' || exec.status === 'no_provider') {
        return res.status(503).json({
          status: 'error',
          code: 'CODE_RUNNER_UNAVAILABLE',
          message: exec.stderr || 'Remote runner is unavailable.'
        });
      }
      if (PROVIDER_ERROR_STATUSES.has(exec.status)) {
        return mapProviderErrorResponse(res, exec);
      }
      const parsed = exec.status === 'success' ? parseBatchDsaOutput(exec.stdout) : null;
      if (parsed && parsed.length === samples.length) {
        for (const [idx, tc] of samples.entries()) {
          const item = parsed[idx];
          const actual = normalizeOutput(item.output);
          const expected = normalizeOutput(tc.expectedOutput);
          const passed = Boolean(item.ok) && actual === expected;
          results.push({
            input: tc.input,
            expected,
            actual,
            passed,
            execStatus: item.ok ? 'success' : 'runtime_error',
            stderr: item.err || '',
            durationMs: exec.durationMs || 0
          });
        }
      } else {
        for (const tc of samples) {
          results.push({
            input: tc.input,
            expected: normalizeOutput(tc.expectedOutput),
            actual: '',
            passed: false,
            execStatus: exec.status === 'success' ? 'runtime_error' : exec.status,
            stderr: exec.stderr || 'Execution ended before returning test outputs.',
            durationMs: exec.durationMs || 0
          });
        }
      }
    } else {
      for (const tc of samples) {
        const exec = await executeCode({
          code: wrappedCode,
          language,
          stdin: tc.input || '',
          timeout: 5000
        });
        if (exec.provider === 'none' || exec.status === 'no_provider') {
          return res.status(503).json({
            status: 'error',
            code: 'CODE_RUNNER_UNAVAILABLE',
            message: exec.stderr || 'Remote runner is unavailable.'
          });
        }
        if (PROVIDER_ERROR_STATUSES.has(exec.status)) {
          return mapProviderErrorResponse(res, exec);
        }
        const actual = normalizeOutput(exec.stdout);
        const expected = normalizeOutput(tc.expectedOutput);
        const passed = exec.status === 'success' && actual === expected;
        results.push({
          input: tc.input,
          expected,
          actual,
          passed,
          execStatus: exec.status,
          stderr: exec.stderr || '',
          durationMs: exec.durationMs || 0
        });
      }
    }

    return res.status(200).json({
      status: 'success',
      data: {
        mode: 'samples',
        passedCount: results.filter((r) => r.passed).length,
        totalCount: results.length,
        results
      }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/dsa/problems/:slug/submit
 * Run solution against all sample + hidden test cases on isolated remote sandbox and save submission
 */
export const submitDsaSolution = async (req, res, next) => {
  try {
    if (!isCodeExecutionConfigured()) {
      return res.status(503).json({
        status: 'error',
        code: 'CODE_RUNNER_UNAVAILABLE',
        message: 'Code submission is unavailable until an isolated remote runner (Judge0, Piston, Codapi, or Wandbox) is configured.'
      });
    }

    await ensureDsaProblemsSeeded();
    const { slug } = req.params;
    const { code, language = 'javascript' } = req.body || {};

    if (typeof code !== 'string' || !code.trim()) {
      return res.status(400).json({ status: 'error', message: 'Solution code is required.' });
    }
    if (!VALID_LANGUAGES.has(language)) {
      return res.status(400).json({ status: 'error', message: 'Unsupported programming language.' });
    }

    const problem = await CodingProblem.findOne({ slug }).lean();
    if (!problem) {
      return res.status(404).json({ status: 'error', message: 'DSA problem not found.' });
    }

    const samples = problem.sampleTestCases || [];
    const hidden = problem.hiddenTestCases || [];
    const allTests = [...samples, ...hidden];
    if (allTests.length === 0) {
      return res.status(422).json({
        status: 'error',
        message: 'This problem has no configured test cases.'
      });
    }

    const wrappedCode = wrapDsaEntryPoint(code.trim(), language, problem.driver);
    let testsPassed = 0;
    let totalRuntimeMs = 0;
    let providerUsed = getCodeRunnerInfo().provider || 'none';
    let failureCategory = null;
    const sampleResults = [];

    const batch = buildBatchDsaHarness(code.trim(), language, allTests.map((tc) => tc.input || ''), problem.driver);
    if (batch) {
      const exec = await executeCode({
        code: batch.code,
        language,
        stdin: batch.stdin,
        timeout: 8000
      });

      if (exec.provider === 'none' || exec.status === 'no_provider') {
        return res.status(503).json({
          status: 'error',
          code: 'CODE_RUNNER_UNAVAILABLE',
          message: exec.stderr || 'Remote runner is unavailable.'
        });
      }
      if (PROVIDER_ERROR_STATUSES.has(exec.status)) {
        return mapProviderErrorResponse(res, exec);
      }

      providerUsed = exec.provider;
      totalRuntimeMs = exec.durationMs || 0;
      const parsed = exec.status === 'success' ? parseBatchDsaOutput(exec.stdout) : null;

      if (parsed && parsed.length === allTests.length) {
        for (const [idx, tc] of allTests.entries()) {
          const item = parsed[idx];
          const actual = normalizeOutput(item.output);
          const expected = normalizeOutput(tc.expectedOutput);
          const passed = Boolean(item.ok) && actual === expected;
          if (passed) {
            testsPassed += 1;
          } else if (!failureCategory) {
            failureCategory = item.ok ? 'Wrong Answer' : 'Runtime Error';
          }
          if (idx < samples.length) {
            sampleResults.push({
              input: tc.input,
              expected,
              actual,
              passed,
              stderr: item.err || ''
            });
          }
        }
      } else {
        if (exec.status === 'compile_error') failureCategory = 'Compilation Error';
        else if (exec.status === 'time_limit_exceeded') failureCategory = 'Time Limit Exceeded';
        else failureCategory = 'Runtime Error';
        for (const [idx, tc] of samples.entries()) {
          sampleResults.push({
            input: tc.input,
            expected: normalizeOutput(tc.expectedOutput),
            actual: '',
            passed: false,
            stderr: idx === 0 ? exec.stderr || 'Execution ended before returning test outputs.' : ''
          });
        }
      }
    } else {
      for (const [idx, tc] of allTests.entries()) {
        const exec = await executeCode({
          code: wrappedCode,
          language,
          stdin: tc.input || '',
          timeout: 5000
        });

        if (exec.provider === 'none' || exec.status === 'no_provider') {
          return res.status(503).json({
            status: 'error',
            code: 'CODE_RUNNER_UNAVAILABLE',
            message: exec.stderr || 'Remote runner is unavailable.'
          });
        }

        if (PROVIDER_ERROR_STATUSES.has(exec.status)) {
          return mapProviderErrorResponse(res, exec);
        }

        providerUsed = exec.provider;
        totalRuntimeMs += exec.durationMs || 0;

        const actual = normalizeOutput(exec.stdout);
        const expected = normalizeOutput(tc.expectedOutput);
        const passed = exec.status === 'success' && actual === expected;

        if (passed) {
          testsPassed += 1;
        } else if (!failureCategory) {
          if (exec.status === 'compile_error') failureCategory = 'Compilation Error';
          else if (exec.status === 'time_limit_exceeded') failureCategory = 'Time Limit Exceeded';
          else if (exec.status === 'runtime_error') failureCategory = 'Runtime Error';
          else failureCategory = 'Wrong Answer';
        }

        if (idx < samples.length) {
          sampleResults.push({
            input: tc.input,
            expected,
            actual,
            passed,
            stderr: exec.stderr || ''
          });
        }
      }
    }

    const verdict = testsPassed === allTests.length ? 'Accepted' : failureCategory || 'Wrong Answer';

    const submission = await DsaSubmission.create({
      userId: req.user._id,
      problemId: problem._id,
      problemSlug: problem.slug,
      problemTitle: problem.title,
      difficulty: problem.difficulty,
      language,
      code: code.trim(),
      verdict,
      testsPassed,
      totalTests: allTests.length,
      runtimeMs: totalRuntimeMs,
      provider: providerUsed,
      sampleResults
    });

    let progress = await DsaProgress.findOne({ userId: req.user._id, problemSlug: problem.slug });
    if (!progress) {
      progress = new DsaProgress({
        userId: req.user._id,
        problemId: problem._id,
        problemSlug: problem.slug
      });
    }
    if (verdict === 'Accepted') {
      progress.status = 'solved';
      progress.solvedAt = progress.solvedAt || new Date();
    } else if (progress.status !== 'solved') {
      progress.status = 'attempted';
    }
    progress.lastLanguage = language;
    progress.draftCode = progress.draftCode || {};
    progress.draftCode[language] = code.trim();
    progress.lastSubmittedAt = new Date();
    await progress.save();

    const { summary } = await computeCompletionSummary(req.user._id);

    return res.status(200).json({
      status: 'success',
      data: {
        submission,
        progress: {
          status: progress.status,
          solvedAt: progress.solvedAt,
          bookmarked: progress.bookmarked
        },
        summary
      }
    });
  } catch (error) {
    next(error);
  }
};
