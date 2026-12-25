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
      name: `P11 QA ${prefix}`,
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
  return { token, email };
}

async function main() {
  // 1. Auth guard
  assert.equal((await req('/gamification/summary')).status, 401);
  assert.equal((await req('/gamification/leaderboard')).status, 401);
  assert.equal((await req('/blogs')).status, 401);
  assert.equal((await req('/blogs/sliding-window-mental-model')).status, 401);
  console.log('[PASS] Auth guard (401) enforced on Gamification & Blogs endpoints.');

  const userA = await createVerifiedUser('g11_a');
  const userB = await createVerifiedUser('g11_b');

  // 2. Baseline gamification summary for brand-new user A
  const sum0 = await req('/gamification/summary', { token: userA.token });
  assert.equal(sum0.status, 200, JSON.stringify(sum0.data));
  assert.equal(sum0.data.data.totalXp, 0);
  assert.equal(sum0.data.data.level, 1);
  assert.equal(sum0.data.data.currentStreak, 0);
  assert.equal(sum0.data.data.weeklyProgress.length, 7);
  assert.equal(sum0.data.data.badges.length, 12);
  assert.equal(sum0.data.data.unlockedBadgesCount, 0);
  console.log('[PASS] Baseline gamification summary (0 XP, Level 1, 7-day window, 12 badges) verified.');

  // 3. Blogs listing, filtering, detail, and 404 on unknown slug
  const listAll = await req('/blogs', { token: userA.token });
  assert.equal(listAll.status, 200);
  assert.equal(listAll.data.data.articles.length, 8);
  assert.equal(listAll.data.data.stats.readCount, 0);

  const listSql = await req('/blogs?category=SQL', { token: userA.token });
  assert.equal(listSql.status, 200);
  assert(listSql.data.data.articles.length >= 2);
  assert(listSql.data.data.articles.every((a) => a.category === 'SQL'));

  const listSearch = await req('/blogs?search=sliding', { token: userA.token });
  assert(listSearch.data.data.articles.some((a) => a.slug === 'sliding-window-mental-model'));

  assert.equal((await req('/blogs/nonexistent-article-slug', { token: userA.token })).status, 404);

  const detail = await req('/blogs/sliding-window-mental-model', { token: userA.token });
  assert.equal(detail.status, 200);
  assert(detail.data.data.article.sections.length >= 3);
  assert(detail.data.data.related.length >= 1);
  console.log('[PASS] Blogs list, category/search filters, article reader, and 404 verified.');

  // 4. Mark article read + bookmark for User A; verify real XP & streak update + User B isolation
  const badPatch = await req('/blogs/sliding-window-mental-model/progress', {
    method: 'PATCH',
    token: userA.token,
    body: { foo: 'bar' }
  });
  assert.equal(badPatch.status, 400);

  const markA = await req('/blogs/sliding-window-mental-model/progress', {
    method: 'PATCH',
    token: userA.token,
    body: { isRead: true, bookmarked: true }
  });
  assert.equal(markA.status, 200);
  assert.equal(markA.data.data.progress.isRead, true);
  assert.equal(markA.data.data.progress.bookmarked, true);

  const bookmarkedA = await req('/blogs?bookmarked=true', { token: userA.token });
  assert.equal(bookmarkedA.data.data.articles.length, 1);

  const bookmarkedB = await req('/blogs?bookmarked=true', { token: userB.token });
  assert.equal(bookmarkedB.data.data.articles.length, 0);

  const sum1 = await req('/gamification/summary', { token: userA.token });
  assert.equal(sum1.data.data.totalXp, 10, `Expected 10 XP from reading 1 blog, got ${sum1.data.data.totalXp}`);
  assert.equal(sum1.data.data.currentStreak, 1);
  assert.equal(sum1.data.data.dailyGoal.todayXp, 10);
  console.log('[PASS] Blog read/bookmark persistence, isolation, and real XP/streak linkage verified.');

  // 5. Leaderboard privacy & ranking (no email exposed!)
  const lb = await req('/gamification/leaderboard', { token: userA.token });
  assert.equal(lb.status, 200);
  assert(Array.isArray(lb.data.data.leaders));
  assert(lb.data.data.leaders.length >= 1);
  assert(lb.data.data.leaders.every((l) => l.email === undefined), 'Leaderboard MUST NOT expose user emails');
  const me = lb.data.data.currentUserEntry;
  assert(me && me.isCurrentUser === true && me.xp === 10);
  console.log(`[PASS] Leaderboard verified (participants=${lb.data.data.totalParticipants}, currentUserRank=${me.rank}, zero emails exposed).`);

  // 6. Clean up User A's blog progress back to false so XP returns to 0
  const unmarkA = await req('/blogs/sliding-window-mental-model/progress', {
    method: 'PATCH',
    token: userA.token,
    body: { isRead: false, bookmarked: false }
  });
  assert.equal(unmarkA.status, 200);
  const sum2 = await req('/gamification/summary', { token: userA.token });
  assert.equal(sum2.data.data.totalXp, 0);
  console.log('[PASS] Cleanup verified (XP returned to 0).');

  console.log('\nALL PHASE 11 GAMIFICATION & BLOGS BACKEND TESTS PASSED!');
}

main().catch((err) => {
  console.error('❌ PHASE 11 TEST FAILED:', err);
  process.exit(1);
});
