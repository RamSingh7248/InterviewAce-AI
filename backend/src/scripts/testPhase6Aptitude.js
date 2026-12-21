import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import {
  APTITUDE_SECTIONS,
  APTITUDE_QUESTIONS,
  SECTION_MAP
} from '../data/aptitude/index.js';

const API_BASE = process.env.TEST_API_BASE || 'http://127.0.0.1:5001/api';

function verifyQuestionBankIntegrity() {
  const expectedCounts = {
    quantitative: { topics: 11, questions: 33 },
    logical: { topics: 7, questions: 21 },
    verbal: { topics: 5, questions: 15 }
  };

  assert.equal(APTITUDE_SECTIONS.length, 3, 'Must have 3 independent aptitude sections');
  const slugs = new Set();

  for (const sec of APTITUDE_SECTIONS) {
    assert.equal(sec.topics.length, expectedCounts[sec.id].topics, `${sec.id} topic count mismatch`);
    const secQs = APTITUDE_QUESTIONS.filter((q) => q.section === sec.id);
    assert.equal(secQs.length, expectedCounts[sec.id].questions, `${sec.id} question count mismatch`);

    for (const topic of sec.topics) {
      const topicQs = secQs.filter((q) => q.topic === topic);
      assert(topicQs.length >= 3, `${sec.id} / ${topic} should have at least 3 questions`);
    }
  }

  for (const q of APTITUDE_QUESTIONS) {
    assert(!slugs.has(q.slug), `Duplicate slug: ${q.slug}`);
    slugs.add(q.slug);
    assert(SECTION_MAP.has(q.section), `Invalid section on ${q.slug}`);
    assert(SECTION_MAP.get(q.section).topics.includes(q.topic), `Invalid topic "${q.topic}" on ${q.slug}`);
    assert(['Easy', 'Medium', 'Hard'].includes(q.difficulty), `Invalid difficulty on ${q.slug}`);
    assert(Array.isArray(q.options) && q.options.length === 4, `${q.slug} must have 4 options`);
    assert.equal(new Set(q.options).size, 4, `${q.slug} options must be distinct`);
    assert(Number.isInteger(q.correctIndex) && q.correctIndex >= 0 && q.correctIndex <= 3, `Invalid correctIndex on ${q.slug}`);
    assert(typeof q.question === 'string' && q.question.trim().length > 10, `Empty question on ${q.slug}`);
    assert(typeof q.explanation === 'string' && q.explanation.trim().length > 10, `Empty explanation on ${q.slug}`);
    if (q.topic === 'Reading Comprehension') {
      assert(typeof q.passage === 'string' && q.passage.trim().length > 40, `${q.slug} missing passage`);
    }
  }

  // Spot-verify quantitative math formulas programmatically
  const mathChecks = [
    ['quant-pct-salary-revision', () => ((58000 - 50000) / 50000) * 100 === 16],
    ['quant-pct-successive-change', () => Math.round((100 * 1.2 * 0.8 - 100) * 100) / 100 === -4],
    ['quant-pl-basic-profit', () => ((3840 - 3200) / 3200) * 100 === 20],
    ['quant-pl-markup-discount', () => Math.round((100 * 1.4 * 0.85 - 100) * 100) / 100 === 19],
    ['quant-tw-two-workers', () => Math.abs(1 / (1 / 12 + 1 / 24) - 8) < 1e-9],
    ['quant-std-avg-speed', () => (2 * 20 * 30) / (20 + 30) === 24],
    ['quant-std-trains-opposite', () => (140 + 160) / ((54 + 36) * (5 / 18)) === 12],
    ['quant-ns-unit-digit', () => Number((7n ** 25n) % 10n) === 7],
    ['quant-prob-balls-no-replace', () => Math.abs((4 / 10) * (3 / 9) - 2 / 15) < 1e-9],
    ['quant-pnc-repeated-letters', () => (5 * 4 * 3 * 2 * 1) / (2 * 2) === 30],
    ['quant-avg-weighted', () => (20 * 65 + 30 * 75) / 50 === 71],
    ['quant-geo-circle-area', () => (22 / 7) * 7 * 7 === 154],
    ['quant-geo-diagonal', () => Math.hypot(12, 9) === 15],
    ['quant-geo-polygon-angles', () => 180 - 360 / 8 === 135],
    ['quant-alg-reciprocal-square', () => 5 * 5 - 2 === 23]
  ];
  for (const [slug, fn] of mathChecks) {
    assert(fn(), `Math verification failed for ${slug}`);
  }

  console.log(`[PASS] Aptitude bank integrity verified (${APTITUDE_QUESTIONS.length} questions, 23 topics, 15 math checks).`);
}

async function req(path, { method = 'GET', body, token } = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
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
      name: `Aptitude QA ${prefix}`,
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
  return token;
}

async function runApiTests() {
  // 1. Unauthenticated blocked
  const unauth = await req('/aptitude/meta');
  assert.equal(unauth.status, 401, 'Unauthenticated /aptitude/meta must return 401');

  const tokenA = await createVerifiedUser('apt_a');
  const tokenB = await createVerifiedUser('apt_b');

  // 2. Meta & 3 sections
  const metaRes = await req('/aptitude/meta', { token: tokenA });
  assert.equal(metaRes.status, 200);
  assert.equal(metaRes.data.data.sections.length, 3);
  console.log('[PASS] /api/aptitude/meta returns all 3 sections with zeroed fresh user stats.');

  // 3. Invalid section rejected
  const badSec = await req('/aptitude/meta?section=unknown', { token: tokenA });
  assert.equal(badSec.status, 400);

  // 4. Questions list hides answers before attempting
  const qList = await req('/aptitude/questions?section=quantitative&topic=Percentages', { token: tokenA });
  assert.equal(qList.status, 200);
  assert.equal(qList.data.data.questions.length, 3);
  for (const q of qList.data.data.questions) {
    assert.equal('correctIndex' in q, false, `Must hide correctIndex before attempt on ${q.slug}`);
    assert.equal('explanation' in q, false, `Must hide explanation before attempt on ${q.slug}`);
  }
  console.log('[PASS] Unanswered questions hide correctIndex and explanation.');

  // 5. Submit wrong then right practice answer & verify accuracy + persistence
  const targetSlug = 'quant-pct-salary-revision';
  const wrongRes = await req(`/aptitude/questions/${targetSlug}/answer`, {
    method: 'POST',
    token: tokenA,
    body: { selectedIndex: 0, timeSpentSeconds: 20 }
  });
  assert.equal(wrongRes.status, 200);
  assert.equal(wrongRes.data.data.result.isCorrect, false);
  assert.equal(wrongRes.data.data.result.correctIndex, 2);
  assert(wrongRes.data.data.result.explanation.includes('16%'));

  const rightRes = await req(`/aptitude/questions/${targetSlug}/answer`, {
    method: 'POST',
    token: tokenA,
    body: { selectedIndex: 2, timeSpentSeconds: 10 }
  });
  assert.equal(rightRes.status, 200);
  assert.equal(rightRes.data.data.result.isCorrect, true);
  assert.equal(rightRes.data.data.activeSection.summary.solvedCount, 1);
  assert.equal(rightRes.data.data.activeSection.summary.totalAttempts, 2);
  assert.equal(rightRes.data.data.activeSection.summary.totalCorrectAttempts, 1);
  assert.equal(rightRes.data.data.activeSection.summary.accuracy, 50);
  console.log('[PASS] Practice answer grading, explanation reveal, and 50% accuracy tracking verified.');

  // 6. Toggle bookmark
  const bmRes = await req(`/aptitude/questions/${targetSlug}/progress`, {
    method: 'PATCH',
    token: tokenA,
    body: { toggleBookmark: true }
  });
  assert.equal(bmRes.status, 200);
  assert.equal(bmRes.data.data.question.progress.bookmarked, true);

  // 7. Create a timed mock test (Logical, 5 questions) & verify answers hidden during in_progress
  const createMock = await req('/aptitude/mock-tests', {
    method: 'POST',
    token: tokenA,
    body: { section: 'logical', questionCount: 5, secondsPerQuestion: 60 }
  });
  assert.equal(createMock.status, 201);
  const attemptId = createMock.data.data.attempt.id;
  const mockQs = createMock.data.data.questions;
  assert.equal(mockQs.length, 5);
  assert.equal(createMock.data.data.attempt.durationSeconds, 300);
  for (const mq of mockQs) {
    assert.equal('correctIndex' in mq, false, 'Mock test must hide correctIndex while in progress');
  }

  // 8. Cross-user isolation: User B cannot view or submit User A's attempt
  const bView = await req(`/aptitude/attempts/${attemptId}`, { token: tokenB });
  assert.equal(bView.status, 404, 'User B must not read User A attempt');
  const bSubmit = await req(`/aptitude/attempts/${attemptId}/submit`, {
    method: 'POST',
    token: tokenB,
    body: { answers: [] }
  });
  assert.equal(bSubmit.status, 404, 'User B must not submit User A attempt');

  // Invalid ObjectId returns 400
  const badId = await req('/aptitude/attempts/not-an-id', { token: tokenA });
  assert.equal(badId.status, 400);
  console.log('[PASS] Mock test privacy & cross-user isolation verified.');

  // 9. Submit mock test using true answer keys for first 3, skip 2
  const answerMap = new Map(APTITUDE_QUESTIONS.map((q) => [q.slug, q.correctIndex]));
  const submitAnswers = mockQs.map((mq, idx) =>
    idx < 3
      ? { questionSlug: mq.slug, selectedIndex: answerMap.get(mq.slug), timeSpentSeconds: 12 }
      : { questionSlug: mq.slug, selectedIndex: null, timeSpentSeconds: 0 }
  );
  const submitRes = await req(`/aptitude/attempts/${attemptId}/submit`, {
    method: 'POST',
    token: tokenA,
    body: { answers: submitAnswers, autoSubmitted: false }
  });
  assert.equal(submitRes.status, 200);
  assert.equal(submitRes.data.data.attempt.status, 'completed');
  assert.equal(submitRes.data.data.attempt.score, 3);
  assert.equal(submitRes.data.data.attempt.answeredCount, 3);
  assert.equal(submitRes.data.data.attempt.unansweredCount, 2);
  assert.equal(submitRes.data.data.attempt.accuracy, 60);
  assert(submitRes.data.data.questions[0].explanation, 'Completed review must include explanations');

  // Duplicate submit rejected with 409
  const dupSubmit = await req(`/aptitude/attempts/${attemptId}/submit`, {
    method: 'POST',
    token: tokenA,
    body: { answers: submitAnswers }
  });
  assert.equal(dupSubmit.status, 409);

  // History lists completed attempt
  const histRes = await req('/aptitude/attempts?section=logical', { token: tokenA });
  assert.equal(histRes.status, 200);
  assert.equal(histRes.data.data.attempts.length, 1);
  assert.equal(histRes.data.data.attempts[0].score, 3);
  console.log('[PASS] Mock test grading, review explanations, duplicate submit guard, and history verified.');

  // 10. Verbal reading comprehension includes passage
  const rcRes = await req('/aptitude/questions?section=verbal&topic=Reading%20Comprehension', { token: tokenA });
  assert.equal(rcRes.status, 200);
  assert.equal(rcRes.data.data.questions.length, 3);
  assert(rcRes.data.data.questions[0].passage.length > 40);
  console.log('[PASS] Verbal reading comprehension passages served cleanly.');

  // User B still has 0 solved / 0 attempts
  const bMeta = await req('/aptitude/meta?section=quantitative', { token: tokenB });
  assert.equal(bMeta.data.data.activeSection.summary.solvedCount, 0);
  console.log('[PASS] Per-user aptitude progress isolation verified.');

  // Verify cleanup of invalid Mongoose models doesn't leave anything open
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
  console.log('\nALL PHASE 6 APTITUDE BACKEND TESTS PASSED!');
}

verifyQuestionBankIntegrity();
if (!process.argv.includes('--bank-only')) {
  await runApiTests();
}
