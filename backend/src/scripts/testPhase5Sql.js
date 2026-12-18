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
  return { status: res.status, data };
}

async function ensureUser(email, name) {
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
  if (signup.status === 201 && signup.data?.verificationUrl) {
    const token = signup.data.verificationUrl.split('/').pop();
    const vr = await apiReq('/auth/verify-email', { method: 'POST', body: { token } });
    assert.equal(vr.status, 200);
    if (vr.data?.token) return vr.data.token;
  }
  const login = await apiReq('/auth/login', {
    method: 'POST',
    body: { email, password: 'Password123!' }
  });
  assert.equal(login.status, 200, `Login failed for ${email}`);
  return login.data.token;
}

async function run() {
  console.log('====================================================');
  console.log('  PHASE 5: SQL PRACTICE INTEGRATION TESTS');
  console.log('====================================================');

  // 1. Unauthenticated guard
  const unauth = await apiReq('/sql/meta');
  assert.equal(unauth.status, 401, 'Unauthenticated /api/sql/meta must return 401');
  console.log('[PASS] Unauthenticated SQL routes blocked (401)');

  const tag = Date.now();
  const tokenA = await ensureUser(`sql_user_a_${tag}@interviewace.test`, 'SQL User A');
  const tokenB = await ensureUser(`sql_user_b_${tag}@interviewace.test`, 'SQL User B');

  // 2. Meta & all 11 topics
  const meta = await apiReq('/sql/meta', { token: tokenA });
  assert.equal(meta.status, 200);
  assert.equal(meta.data.data.topics.length, 11, 'Expected 11 SQL topics');
  assert(meta.data.data.topics.every((t) => t.total > 0), 'Every SQL topic has >= 1 question');
  assert.equal(meta.data.data.summary.totalQuestions, 28, 'Expected 28 SQL questions');
  assert.equal(meta.data.data.summary.runnerAvailable, true, 'In-memory SQLite runner active');
  console.log('[PASS] SQL Meta verified: 11 topics, 28 questions, sandbox active');

  // 3. Filter, search, detail
  const listRes = await apiReq('/sql/questions?topic=Window%20Functions&difficulty=Medium', { token: tokenA });
  assert.equal(listRes.status, 200);
  assert(listRes.data.data.questions.length >= 2);

  const detailRes = await apiReq('/sql/questions/sql-rank-salaries-per-department', { token: tokenA });
  assert.equal(detailRes.status, 200);
  assert(detailRes.data.data.question.schemas.length >= 2);
  assert(detailRes.data.data.question.expectedPreview?.rows?.length > 0);
  console.log('[PASS] Topic/difficulty filters, schema metadata, and expected preview verified');

  // 4. Read-only security sandbox checks (block DDL/DML/multi-statement while allowing REPLACE())
  for (const unsafeSql of [
    'DROP TABLE employees;',
    'INSERT INTO departments VALUES (99, "Hack", "None");',
    'REPLACE INTO departments VALUES (99, "Hack", "None");',
    'PRAGMA table_info(employees);',
    'SELECT * FROM employees; SELECT * FROM departments;'
  ]) {
    const unsafeRes = await apiReq('/sql/questions/sql-rank-salaries-per-department/run', {
      method: 'POST',
      token: tokenA,
      body: { sql: unsafeSql }
    });
    assert.equal(unsafeRes.status, 400, `Expected 400 for unsafe SQL: ${unsafeSql}`);
  }
  const safeReplaceRes = await apiReq('/sql/questions/sql-distinct-locations/run', {
    method: 'POST',
    token: tokenA,
    body: { sql: "SELECT REPLACE(location, 'a', 'A') AS loc FROM departments;" }
  });
  assert.equal(safeReplaceRes.status, 200, 'Safe REPLACE() scalar function must work inside SELECT');

  const joinDupColsRes = await apiReq('/sql/questions/sql-employee-department-inner-join/run', {
    method: 'POST',
    token: tokenA,
    body: { sql: 'SELECT e.dept_id, d.dept_id FROM employees e JOIN departments d ON e.dept_id = d.dept_id LIMIT 2;' }
  });
  assert.equal(joinDupColsRes.status, 200);
  assert.equal(joinDupColsRes.data.data.columns.length, 2, 'Duplicate column headers preserved');
  assert.equal(joinDupColsRes.data.data.rowValues[0].length, 2, 'Duplicate column positional values preserved');
  console.log('[PASS] Safe read-only sandbox security + REPLACE() + duplicate JOIN columns verified');

  // 4b. Verify all 28 SQL questions load, run, and check via HTTP endpoints
  const allList = await apiReq('/sql/questions?limit=50', { token: tokenA });
  assert.equal(allList.data.data.questions.length, 28);
  for (const item of allList.data.data.questions) {
    const qDet = await apiReq(`/sql/questions/${item.slug}`, { token: tokenA });
    assert.equal(qDet.status, 200, `GET ${item.slug} failed`);
    const refSql = qDet.data.data.question.referenceQuery;
    const chk = await apiReq(`/sql/questions/${item.slug}/check`, {
      method: 'POST',
      token: tokenA,
      body: { sql: refSql }
    });
    assert.equal(chk.status, 200, `Check ${item.slug} status failed`);
    assert.equal(chk.data.data.passed, true, `Check ${item.slug} answer failed: ${chk.data.data.feedback}`);
  }
  console.log('[PASS] All 28/28 SQL questions verified end-to-end via GET /questions/:slug and POST /check');

  // 5. Run valid SQL query
  const runValid = await apiReq('/sql/questions/sql-rank-salaries-per-department/run', {
    method: 'POST',
    token: tokenA,
    body: {
      sql: 'SELECT dept_id, emp_id, name, salary, DENSE_RANK() OVER (PARTITION BY dept_id ORDER BY salary DESC) AS salary_rank FROM employees ORDER BY dept_id ASC, salary_rank ASC, emp_id ASC;'
    }
  });
  assert.equal(runValid.status, 200);
  assert(runValid.data.data.rows.length >= 8);
  assert.deepEqual(runValid.data.data.columns, ['dept_id', 'emp_id', 'name', 'salary', 'salary_rank']);
  console.log('[PASS] Real Window Function SQL query executed against safe test database');

  // 6. Check wrong vs right answer + solved & saved query persistence + per-user isolation
  const wrongCheck = await apiReq('/sql/questions/sql-rank-salaries-per-department/check', {
    method: 'POST',
    token: tokenA,
    body: { sql: 'SELECT dept_id, emp_id, name, salary, 1 AS salary_rank FROM employees;' }
  });
  assert.equal(wrongCheck.status, 200);
  assert.equal(wrongCheck.data.data.passed, false);

  const rightCheck = await apiReq('/sql/questions/sql-rank-salaries-per-department/check', {
    method: 'POST',
    token: tokenA,
    body: {
      sql: 'SELECT dept_id, emp_id, name, salary, DENSE_RANK() OVER (PARTITION BY dept_id ORDER BY salary DESC) AS salary_rank FROM employees ORDER BY dept_id ASC, salary_rank ASC, emp_id ASC;'
    }
  });
  assert.equal(rightCheck.status, 200);
  assert.equal(rightCheck.data.data.passed, true);
  assert.equal(rightCheck.data.data.primaryPassed, true);
  assert.equal(rightCheck.data.data.validationPassed, true);
  assert.equal(rightCheck.data.data.progress.status, 'solved');

  // Save named query and verify User B isolation
  const saveRes = await apiReq('/sql/questions/sql-rank-salaries-per-department/progress', {
    method: 'PATCH',
    token: tokenA,
    body: {
      saveQuery: {
        label: 'Window Dense Rank v1',
        sql: 'SELECT dept_id, emp_id, name, salary, DENSE_RANK() OVER (PARTITION BY dept_id ORDER BY salary DESC) AS salary_rank FROM employees ORDER BY dept_id ASC, salary_rank ASC, emp_id ASC;'
      }
    }
  });
  assert.equal(saveRes.status, 200);
  assert.equal(saveRes.data.data.progress.savedQueries.length, 1);

  const detailB = await apiReq('/sql/questions/sql-rank-salaries-per-department', { token: tokenB });
  assert.equal(detailB.data.data.progress.status, 'unsolved', 'User B must not see User A solved status');
  assert.equal(detailB.data.data.progress.savedQueries.length, 0, 'User B must not see User A saved queries');
  console.log('[PASS] Check Answer (primary + hidden validation), Saved Queries, and User Isolation verified');

  console.log('\nALL PHASE 5 SQL BACKEND TESTS PASSED!');
}

run().catch((err) => {
  console.error('❌ SQL Test failed:', err);
  process.exit(1);
});
