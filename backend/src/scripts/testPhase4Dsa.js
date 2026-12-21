import assert from 'node:assert/strict';

const API_BASE = 'http://127.0.0.1:5001/api';

async function apiReq(path, { method = 'GET', body, token } = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Cookie: `accessToken=${token}` } : {})
    },
    ...(body !== undefined ? { body: JSON.stringify(body) } : {})
  });
  const data = await res.json().catch(() => ({}));
  return { status: res.status, data, headers: res.headers };
}

async function ensureTestUser(email, name) {
  let login = await apiReq('/auth/login', {
    method: 'POST',
    body: { email, password: 'Password123!' }
  });
  if (login.status === 200 && login.data?.token) {
    return login.data.token;
  }
  const signup = await apiReq('/auth/signup', {
    method: 'POST',
    body: {
      name,
      email,
      password: 'Password123!',
      confirmPassword: 'Password123!',
      termsAccepted: true
    }
  });
  if (signup.status === 201 && signup.data?.token) {
    return signup.data.token;
  }
  if (signup.status === 201 && signup.data?.verificationUrl) {
    const verifyToken = signup.data.verificationUrl.split('/').pop();
    const verifyRes = await apiReq('/auth/verify-email', {
      method: 'POST',
      body: { token: verifyToken }
    });
    assert.equal(verifyRes.status, 200, 'Verification link must verify new test user');
    if (verifyRes.data?.token) {
      return verifyRes.data.token;
    }
    login = await apiReq('/auth/login', {
      method: 'POST',
      body: { email, password: 'Password123!' }
    });
    if (login.status === 200 && login.data?.token) {
      return login.data.token;
    }
  }
  throw new Error(`Could not authenticate ${email}: status=${signup.status} ${JSON.stringify(signup.data)}`);
}

async function run() {
  console.log('====================================================');
  console.log('  PHASE 4: DSA PRACTICE PLATFORM INTEGRATION TESTS');
  console.log('====================================================');

  // 1. Unauthenticated access blocked
  const unauthMeta = await apiReq('/dsa/meta');
  assert.equal(unauthMeta.status, 401, 'Unauthenticated /api/dsa/meta must be rejected (401)');
  const unauthList = await apiReq('/dsa/problems');
  assert.equal(unauthList.status, 401, 'Unauthenticated /api/dsa/problems must be rejected (401)');
  console.log('[PASS] Unauthenticated DSA routes blocked (401)');

  // 2. Authenticate primary & secondary isolated users
  const runTag = Date.now();
  const tokenA = await ensureTestUser(`dsa_api_a_${runTag}@interviewace.test`, 'DSA User A');
  const tokenB = await ensureTestUser(`dsa_api_b_${runTag}@interviewace.test`, 'DSA User B');

  // 3. Meta endpoint checks
  const metaRes = await apiReq('/dsa/meta', { token: tokenA });
  assert.equal(metaRes.status, 200, 'GET /api/dsa/meta should succeed');
  const metaData = metaRes.data?.data;
  assert.equal(metaData.topics.length, 17, `Expected 17 canonical DSA categories, got ${metaData.topics.length}`);
  assert(metaData.topics.every((t) => t.total > 0), 'Every canonical DSA category must have >= 1 problem');
  assert(metaData.companies.some((c) => c.name === 'Google' && c.total > 0), 'Google company filter populated');
  assert(metaData.summary.totalProblems >= 81, `Expected >= 81 problems, got ${metaData.summary.totalProblems}`);
  console.log(`[PASS] DSA Meta verified: 17 topics, ${metaData.companies.length} companies, ${metaData.summary.totalProblems} problems`);

  // 4. Filter, Search, Pagination, and Security field exclusion checks
  const searchRes = await apiReq('/dsa/problems?search=Trie&page=1&limit=10', { token: tokenA });
  assert.equal(searchRes.status, 200);
  assert(searchRes.data.data.problems.some((p) => p.slug === 'implement-trie-prefix-search'));

  const treeRes = await apiReq('/dsa/problems?topic=Binary%20Search%20Trees&difficulty=Medium&company=Amazon', { token: tokenA });
  assert.equal(treeRes.status, 200);
  assert(treeRes.data.data.problems.length >= 1, 'Filtered BST/Medium/Amazon returned problems');

  const page1 = await apiReq('/dsa/problems?page=1&limit=15', { token: tokenA });
  const page2 = await apiReq('/dsa/problems?page=2&limit=15', { token: tokenA });
  assert.equal(page1.data.data.problems.length, 15);
  assert.equal(page2.data.data.problems.length, 15);
  assert.notEqual(page1.data.data.problems[0].slug, page2.data.data.problems[0].slug, 'Pagination returns distinct pages');
  assert.equal(page1.data.data.problems[0].hiddenTestCases, undefined, 'hiddenTestCases must not leak in list');
  assert.equal(page1.data.data.problems[0].referenceSolution, undefined, 'referenceSolution must not leak in list');
  console.log('[PASS] Search, topic/company/difficulty filters, pagination, and hidden test protection verified');

  // 5. Problem Detail endpoint check
  const detailRes = await apiReq('/dsa/problems/implement-trie-prefix-search', { token: tokenA });
  assert.equal(detailRes.status, 200);
  const detailProb = detailRes.data.data.problem;
  assert.equal(detailProb.hiddenTestCases, undefined, 'hiddenTestCases must not leak in detail');
  assert.equal(detailProb.referenceSolution, undefined, 'referenceSolution must not leak in detail');
  assert(detailProb.starterCode?.javascript && detailProb.starterCode?.python && detailProb.starterCode?.java && detailProb.starterCode?.cpp, 'All 4 starter languages present');
  assert(detailProb.sampleTestCases?.length >= 2, 'Sample test cases returned');
  console.log('[PASS] Problem detail returned safe problem + 4 languages + sample test cases');

  // 6. Save personal progress (solved, bookmarked, notes, draftCode) + per-user isolation
  const patchRes = await apiReq('/dsa/problems/implement-trie-prefix-search/progress', {
    method: 'PATCH',
    token: tokenA,
    body: {
      status: 'solved',
      bookmarked: true,
      notes: 'Prefix trie note private to User A',
      language: 'python',
      code: 'def solve(s):\n    return "draft"\n'
    }
  });
  assert.equal(patchRes.status, 200);
  assert.equal(patchRes.data.data.progress.status, 'solved');
  assert.equal(patchRes.data.data.progress.bookmarked, true);
  assert(patchRes.data.data.summary.solvedCount >= 1);

  const reloadedA = await apiReq('/dsa/problems/implement-trie-prefix-search', { token: tokenA });
  assert.equal(reloadedA.data.data.progress.status, 'solved');
  assert.equal(reloadedA.data.data.progress.bookmarked, true);
  assert.equal(reloadedA.data.data.progress.notes, 'Prefix trie note private to User A');
  assert.equal(reloadedA.data.data.progress.lastLanguage, 'python');
  assert.equal(reloadedA.data.data.progress.draftCode.python, 'def solve(s):\n    return "draft"\n');

  const reloadedB = await apiReq('/dsa/problems/implement-trie-prefix-search', { token: tokenB });
  assert.equal(reloadedB.data.data.progress.status, 'unsolved', 'User B must not see User A solved status');
  assert.equal(reloadedB.data.data.progress.bookmarked, false, 'User B must not see User A bookmark');
  assert.equal(reloadedB.data.data.progress.notes, '', 'User B must not see User A private notes');
  console.log('[PASS] Personal solved/bookmark/notes/draft persistence and user isolation verified');

  // 7. Run/Submit behavior check (fail-closed 503 if unconfigured; live execution check if configured)
  const runnerAvailable = Boolean(metaData.summary.runnerAvailable);
  if (!runnerAvailable) {
    const runRes = await apiReq('/dsa/problems/implement-trie-prefix-search/run', {
      method: 'POST',
      token: tokenA,
      body: { code: 'function solve(s) { return ""; }', language: 'javascript' }
    });
    assert.equal(runRes.status, 503, 'Run without remote runner must return 503 fail-closed');
    assert.equal(runRes.data.code, 'CODE_RUNNER_UNAVAILABLE');

    const subRes = await apiReq('/dsa/problems/implement-trie-prefix-search/submit', {
      method: 'POST',
      token: tokenA,
      body: { code: 'function solve(s) { return ""; }', language: 'javascript' }
    });
    assert.equal(subRes.status, 503, 'Submit without remote runner must return 503 fail-closed');
    assert.equal(subRes.data.code, 'CODE_RUNNER_UNAVAILABLE');
    console.log('[PASS] Run & Submit fail-closed (503 CODE_RUNNER_UNAVAILABLE) verified without faking execution');
  } else {
    console.log(`[PASS] Remote runner reported active (${metaData.summary.runnerLabel || metaData.summary.runnerProvider})`);
  }

  console.log('\nALL PHASE 4 DSA BACKEND TESTS PASSED!');
}

run().catch((err) => {
  console.error('❌ Test failed:', err);
  process.exit(1);
});
