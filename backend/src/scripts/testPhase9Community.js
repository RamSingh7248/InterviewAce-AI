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
      name: `Community QA ${prefix}`,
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
  assert(token);
  return { token, userId: String(verify.data.user?._id || verify.data.user?.id || signup.data.user?._id || signup.data.user?.id) };
}

async function main() {
  // 1. Auth required
  assert.equal((await req('/community/posts')).status, 401);

  const userA = await createVerifiedUser('com_a');
  const userB = await createVerifiedUser('com_b');
  const userC = await createVerifiedUser('com_c');

  // 2. Validation rejects script markup & too-short content
  const xssRes = await req('/community/posts', {
    method: 'POST',
    token: userA.token,
    body: {
      type: 'discussion',
      title: 'Valid Title Test',
      content: '<script>alert(1)</script> Attempting script injection payload here!'
    }
  });
  assert.equal(xssRes.status, 400);

  const shortRes = await req('/community/posts', {
    method: 'POST',
    token: userA.token,
    body: { type: 'discussion', title: 'Hi', content: 'Too short' }
  });
  assert.equal(shortRes.status, 400);
  console.log('[PASS] Post validation & XSS markup guard verified.');

  // 3. Create Interview Experience + Success Story
  const expRes = await req('/community/posts', {
    method: 'POST',
    token: userA.token,
    body: {
      type: 'interview_experience',
      title: 'Backend SDE-1 Interview Experience — 4 Rounds',
      content: 'Round 1 covered arrays, hashing, and sliding window. Round 2 focused on SQL indexing and transactions. Round 3 was low-level design of a rate limiter. Round 4 was behavioral STAR questions around ownership.',
      company: 'Acme Cloud',
      role: 'SDE-1',
      difficulty: 'Medium',
      outcome: 'Offer',
      roundsCount: 4,
      tags: ['DSA', 'SQL', 'System-Design']
    }
  });
  assert.equal(expRes.status, 201, JSON.stringify(expRes.data));
  const postId = expRes.data.data.post.id;
  assert.equal(expRes.data.data.post.author.email, undefined, 'Never expose author email');

  // 4. Upvote toggle
  const up1 = await req(`/community/posts/${postId}/upvote`, { method: 'POST', token: userB.token });
  assert.equal(up1.status, 200);
  assert.equal(up1.data.data.upvoteCount, 1);
  assert.equal(up1.data.data.hasUpvoted, true);
  const up2 = await req(`/community/posts/${postId}/upvote`, { method: 'POST', token: userB.token });
  assert.equal(up2.data.data.upvoteCount, 0);
  assert.equal(up2.data.data.hasUpvoted, false);
  await req(`/community/posts/${postId}/upvote`, { method: 'POST', token: userB.token });
  console.log('[PASS] Post upvote toggle & privacy checks verified.');

  // 5. Comments + threaded reply + comment upvote
  const c1 = await req(`/community/posts/${postId}/comments`, {
    method: 'POST',
    token: userB.token,
    body: { content: 'Congrats! How deeply did they probe SQL isolation levels?' }
  });
  assert.equal(c1.status, 201);
  const parentId = c1.data.data.comment.id;

  const reply = await req(`/community/posts/${postId}/comments`, {
    method: 'POST',
    token: userA.token,
    body: { content: 'Mostly READ COMMITTED vs REPEATABLE READ with phantom read examples.', parentCommentId: parentId }
  });
  assert.equal(reply.status, 201);
  assert.equal(reply.data.data.comment.parentCommentId, parentId);

  const cup = await req(`/community/comments/${parentId}/upvote`, { method: 'POST', token: userA.token });
  assert.equal(cup.status, 200);
  assert.equal(cup.data.data.upvoteCount, 1);

  const detail = await req(`/community/posts/${postId}`, { token: userB.token });
  assert.equal(detail.status, 200);
  assert.equal(detail.data.data.comments.length, 1);
  assert.equal(detail.data.data.comments[0].replies.length, 1);
  console.log('[PASS] Threaded comments, replies, and comment upvotes verified.');

  // 6. Owner-only edit & delete enforcement
  const bEdit = await req(`/community/posts/${postId}`, { method: 'PATCH', token: userB.token, body: { title: 'Hijacked title attempt' } });
  assert.equal(bEdit.status, 403);
  const bDel = await req(`/community/posts/${postId}`, { method: 'DELETE', token: userB.token });
  assert.equal(bDel.status, 403);
  const aEdit = await req(`/community/posts/${postId}`, { method: 'PATCH', token: userA.token, body: { difficulty: 'Hard' } });
  assert.equal(aEdit.status, 200);
  assert.equal(aEdit.data.data.post.difficulty, 'Hard');
  console.log('[PASS] Owner-only edit/delete authorization enforced.');

  // 7. Report flow + duplicate guard + auto-flag threshold (3 reports)
  const rep1 = await req('/community/reports', { method: 'POST', token: userB.token, body: { targetType: 'post', targetId: postId, reason: 'spam', details: 'QA test report 1' } });
  assert.equal(rep1.status, 201);
  const repDup = await req('/community/reports', { method: 'POST', token: userB.token, body: { targetType: 'post', targetId: postId, reason: 'spam' } });
  assert.equal(repDup.status, 409);
  await req('/community/reports', { method: 'POST', token: userC.token, body: { targetType: 'post', targetId: postId, reason: 'misinformation' } });
  const rep3 = await req('/community/reports', { method: 'POST', token: userA.token, body: { targetType: 'post', targetId: postId, reason: 'other' } });
  assert.equal(rep3.status, 201);
  assert.equal(rep3.data.data.moderationStatus, 'flagged');
  console.log('[PASS] Content reporting, duplicate guard (409), and auto-flagging (>=3) verified.');

  // 8. Search, trending, and public profile (no private email leaked)
  const searchRes = await req('/community/posts?type=interview_experience&sort=trending&search=Acme', { token: userB.token });
  assert.equal(searchRes.status, 200);
  assert(searchRes.data.data.posts.some((p) => p.id === postId));

  const profRes = await req(`/community/users/${userA.userId}`, { token: userB.token });
  assert.equal(profRes.status, 200);
  assert.equal(profRes.data.data.profile.email, undefined);
  assert(profRes.data.data.profile.postsCount >= 1);

  const myReps = await req('/community/my-reports', { token: userB.token });
  assert.equal(myReps.status, 200);
  assert.equal(myReps.data.data.reports.length, 1);

  // Clean up test post
  await req(`/community/posts/${postId}`, { method: 'DELETE', token: userA.token });
  const afterDel = await req(`/community/posts/${postId}`, { token: userB.token });
  assert.equal(afterDel.status, 404);
  console.log('[PASS] Search, trending sort, public profile privacy, my-reports, and soft-delete verified.');

  console.log('\nALL PHASE 9 COMMUNITY & EXPERIENCES BACKEND TESTS PASSED!');
}

main().catch((err) => {
  console.error('❌ PHASE 9 TEST FAILED:', err);
  process.exit(1);
});
