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
      name: `P12 QA ${prefix}`,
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
  return { token, userId: String(verify.data.user?._id || verify.data.user?.id || signup.data.user?._id || signup.data.user?.id) };
}

async function main() {
  // 1. Auth guards on support API
  assert.equal((await req('/support/tickets')).status, 401);
  assert.equal((await req('/support/tickets', { method: 'POST', body: { subject: 'Test', message: 'Long enough message text.' } })).status, 401);
  console.log('[PASS] Auth guard (401) enforced on /api/support/tickets.');

  const userA = await createVerifiedUser('p12_a');
  const userB = await createVerifiedUser('p12_b');

  // 2. Avatar URL validation (reject javascript & SVG, accept https & small PNG data URL)
  assert.equal((await req('/auth/profile', { method: 'PATCH', token: userA.token, body: { avatarUrl: 'javascript:alert(1)' } })).status, 400);
  assert.equal((await req('/auth/profile', { method: 'PATCH', token: userA.token, body: { avatarUrl: 'data:image/svg+xml;base64,PHN2Zz48L3N2Zz4=' } })).status, 400);

  const okPng = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=';
  const av1 = await req('/auth/profile', { method: 'PATCH', token: userA.token, body: { avatarUrl: okPng } });
  assert.equal(av1.status, 200);
  assert.equal(av1.data.user.avatarUrl, okPng);

  const avClear = await req('/auth/profile', { method: 'PATCH', token: userA.token, body: { avatarUrl: '' } });
  assert.equal(avClear.status, 200);
  assert.equal(avClear.data.user.avatarUrl, '');
  console.log('[PASS] Profile photo validation & persistence verified.');

  // 3. Notification & Privacy settings persistence + real leaderboard & profile enforcement
  // Give User A 10 XP so they appear on the leaderboard by default
  await req('/blogs/sliding-window-mental-model/progress', { method: 'PATCH', token: userA.token, body: { isRead: true } });

  const lbBefore = await req('/gamification/leaderboard', { token: userB.token });
  assert(lbBefore.data.data.leaders.some((l) => l.userId === userA.userId) || lbBefore.data.data.totalParticipants >= 1);

  const setRes = await req('/auth/profile', {
    method: 'PATCH',
    token: userA.token,
    body: {
      college: 'IIT Demo Institute',
      notificationSettings: { emailUpdates: false, studyReminders: true, weeklyDigest: true, communityReplies: false },
      privacySettings: { showOnLeaderboard: false, publicProfile: false, showCollege: false }
    }
  });
  assert.equal(setRes.status, 200);
  assert.equal(setRes.data.user.notificationSettings.emailUpdates, false);
  assert.equal(setRes.data.user.notificationSettings.weeklyDigest, true);
  assert.equal(setRes.data.user.privacySettings.showOnLeaderboard, false);
  assert.equal(setRes.data.user.privacySettings.publicProfile, false);

  // User B gets 403 on User A's private community profile
  const privProf = await req(`/community/users/${userA.userId}`, { token: userB.token });
  assert.equal(privProf.status, 403);

  // User B does NOT see User A on leaderboard
  const lbHidden = await req('/gamification/leaderboard', { token: userB.token });
  assert(!lbHidden.data.data.leaders.some((l) => l.userId === userA.userId), 'Hidden user must not appear on other users leaderboard');

  // Re-enable publicProfile & showCollege, confirm college appears
  await req('/auth/profile', {
    method: 'PATCH',
    token: userA.token,
    body: { privacySettings: { showOnLeaderboard: true, publicProfile: true, showCollege: true } }
  });
  const pubProf = await req(`/community/users/${userA.userId}`, { token: userB.token });
  assert.equal(pubProf.status, 200);
  assert.equal(pubProf.data.data.profile.college, 'IIT Demo Institute');
  assert.equal(pubProf.data.data.profile.email, undefined);

  // Turn showCollege off and confirm hidden
  await req('/auth/profile', { method: 'PATCH', token: userA.token, body: { privacySettings: { showCollege: false } } });
  const pubNoCollege = await req(`/community/users/${userA.userId}`, { token: userB.token });
  assert.equal(pubNoCollege.data.data.profile.college, '');

  // Clean up blog XP
  await req('/blogs/sliding-window-mental-model/progress', { method: 'PATCH', token: userA.token, body: { isRead: false } });
  console.log('[PASS] Notification & privacy settings persistence and real enforcement verified.');

  // 4. Support tickets CRUD + validation + isolation
  assert.equal((await req('/support/tickets', { method: 'POST', token: userA.token, body: { subject: 'Hi', message: 'short' } })).status, 400);

  const tk = await req('/support/tickets', {
    method: 'POST',
    token: userA.token,
    body: {
      subject: 'Question about SQL sandbox timeout',
      category: 'DSA / SQL Runner',
      priority: 'Low',
      message: 'Checking how long complex window function queries are allowed to run in SQL Practice.'
    }
  });
  assert.equal(tk.status, 201, JSON.stringify(tk.data));
  const ticketId = tk.data.data.ticket.id;

  const listA = await req('/support/tickets', { token: userA.token });
  assert.equal(listA.data.data.tickets.length, 1);
  const listB = await req('/support/tickets', { token: userB.token });
  assert.equal(listB.data.data.tickets.length, 0);
  assert.equal((await req(`/support/tickets/${ticketId}`, { method: 'DELETE', token: userB.token })).status, 404);
  assert.equal((await req(`/support/tickets/${ticketId}`, { method: 'DELETE', token: userA.token })).status, 200);
  console.log('[PASS] Support ticket CRUD, validation, and cross-user isolation verified.');

  console.log('\nALL PHASE 12 PROFILE, SETTINGS & SUPPORT BACKEND TESTS PASSED!');
}

main().catch((err) => {
  console.error('❌ PHASE 12 TEST FAILED:', err);
  process.exit(1);
});
