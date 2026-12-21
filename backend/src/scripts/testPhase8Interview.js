import assert from 'node:assert/strict';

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
      name: `Interview QA ${prefix}`,
      email,
      password: 'Password123!',
      confirmPassword: 'Password123!',
      termsAccepted: true
    }
  });
  assert.equal(signup.status, 201, JSON.stringify(signup.data));
  const vToken = signup.data.verificationUrl.split('/').pop();
  const verify = await req('/auth/verify-email', { method: 'POST', body: { token: vToken } });
  const token =
    verify.data.token ||
    (await req('/auth/login', { method: 'POST', body: { email, password: 'Password123!' } })).data.token;
  assert(token, 'Expected auth token');
  return token;
}

async function main() {
  // 1. Health endpoint exposes aiEvaluationAvailable boolean honestly
  const health = await req('/health');
  assert.equal(health.status, 200);
  assert.equal(typeof health.data.aiEvaluationAvailable, 'boolean');
  assert(!('GEMINI_API_KEY' in health.data), 'Never leak GEMINI_API_KEY');
  console.log(`[PASS] /api/health reports aiEvaluationAvailable=${health.data.aiEvaluationAvailable}`);

  // 2. Categories include Behavioral & HR alongside Technical, DSA, System Design
  const catsRes = await req('/questions/categories');
  assert.equal(catsRes.status, 200);
  const catIds = new Set(catsRes.data.data.categories.map((c) => c.id));
  for (const required of ['DSA', 'System Design', 'SQL/DBMS', 'Behavioral', 'HR']) {
    assert(catIds.has(required), `Missing required category: ${required}`);
  }
  console.log(`[PASS] Catalog serves ${catIds.size} categories including DSA, System Design, SQL/DBMS, Behavioral, and HR.`);

  const tokenA = await createVerifiedUser('int_a');
  const tokenB = await createVerifiedUser('int_b');

  // 3. Start Behavioral interview & verify questions
  const behStart = await req('/interviews/start', {
    method: 'POST',
    token: tokenA,
    body: {
      category: 'Behavioral',
      difficulty: 'Medium',
      totalQuestions: 2,
      targetRole: 'Software Development Engineer (SDE-1)',
      experienceLevel: 'mid',
      interviewMode: 'mixed'
    }
  });
  assert.equal(behStart.status, 201, JSON.stringify(behStart.data));
  const interview = behStart.data.interview;
  assert.equal(interview.category, 'Behavioral');
  assert.equal(interview.questions.length, 2);
  console.log(`[PASS] Started Behavioral interview with ${interview.questions.length} curated STAR questions.`);

  // 4. Submit answer & verify honest fallback labeling (when GEMINI_API_KEY is empty) + feedback dimensions
  const ansRes = await req(`/interviews/${interview._id}/answer`, {
    method: 'POST',
    token: tokenA,
    body: {
      answer: 'In that Situation our team faced a caching trade-off. My Task was leading the design review. As an Action I listened to my teammate, ran a quick benchmark comparing latency and memory usage, and documented objective criteria. As a Result we agreed on Redis cache-aside, cut p95 latency by 40%, and I learned to align around measurable outcomes.'
    }
  });
  assert.equal(ansRes.status, 200, JSON.stringify(ansRes.data));
  const evalData = ansRes.data.evaluation;
  assert(evalData && typeof evalData.score === 'number');
  if (!health.data.aiEvaluationAvailable) {
    assert.equal(evalData.isFallback, true, 'Must explicitly mark fallback when Gemini key is unconfigured');
    assert(evalData.evaluatorLabel.includes('AI unavailable'), 'Must honestly label AI unavailable');
  }
  assert(Array.isArray(evalData.strengths) && evalData.strengths.length > 0);
  assert(Array.isArray(evalData.improvements) && evalData.improvements.length > 0);
  console.log(`[PASS] Answer evaluation honest (${evalData.evaluatorLabel}), score=${evalData.score}/10, strengths & improvements populated.`);

  // 5. Finalize via POST /interviews/:id/finish (End Call flow) & confirm status + finalScore
  const finishRes = await req(`/interviews/${interview._id}/finish`, {
    method: 'POST',
    token: tokenA
  });
  assert.equal(finishRes.status, 200, JSON.stringify(finishRes.data));
  assert.equal(finishRes.data.interview.status, 'completed');
  assert(finishRes.data.interview.finalScore > 0, `Expected finalScore > 0, got ${finishRes.data.interview.finalScore}`);
  console.log(`[PASS] POST /interviews/:id/finish finalized session (status=completed, finalScore=${finishRes.data.interview.finalScore}%).`);

  // 6. Cross-user isolation
  const bRead = await req(`/interviews/${interview._id}`, { token: tokenB });
  assert([403, 404].includes(bRead.status), `User B must not read User A interview (got ${bRead.status})`);
  const bFinish = await req(`/interviews/${interview._id}/finish`, { method: 'POST', token: tokenB });
  assert([403, 404].includes(bFinish.status), `User B must not finish User A interview (got ${bFinish.status})`);
  console.log('[PASS] Cross-user interview isolation verified.');

  // 6. Start HR interview cleanly
  const hrStart = await req('/interviews/start', {
    method: 'POST',
    token: tokenA,
    body: {
      category: 'HR',
      difficulty: 'Easy',
      totalQuestions: 2,
      targetRole: 'Software Development Engineer (SDE-1)',
      experienceLevel: 'fresher',
      interviewMode: 'mixed'
    }
  });
  assert.equal(hrStart.status, 201, JSON.stringify(hrStart.data));
  assert.equal(hrStart.data.interview.category, 'HR');
  assert.equal(hrStart.data.interview.questions.length, 2);
  console.log('[PASS] Started HR interview cleanly with 2 curated HR questions.');

  // 7. History endpoint lists both sessions scoped to User A
  const hist = await req('/interviews?limit=10', { token: tokenA });
  assert.equal(hist.status, 200);
  assert(hist.data.interviews.length >= 2);
  console.log(`[PASS] Interview history returns ${hist.data.interviews.length} session(s) for User A.`);

  // 8. Skills analytics endpoint works cleanly
  const skills = await req('/skills/overview', { token: tokenA });
  assert.equal(skills.status, 200);
  console.log('[PASS] /api/skills/overview responds cleanly.');

  console.log('\nALL PHASE 8 AI MOCK INTERVIEW BACKEND TESTS PASSED!');
}

main().catch((err) => {
  console.error('❌ PHASE 8 TEST FAILED:', err);
  process.exit(1);
});
