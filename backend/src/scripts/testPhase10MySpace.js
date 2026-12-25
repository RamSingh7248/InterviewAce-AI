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
      name: `MySpace QA ${prefix}`,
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
  // 1. Auth guard
  assert.equal((await req('/my-space/overview')).status, 401);
  assert.equal((await req('/my-space/notes')).status, 401);
  assert.equal((await req('/my-space/lists')).status, 401);
  assert.equal((await req('/my-space/snippets')).status, 401);
  assert.equal((await req('/my-space/bookmarks')).status, 401);
  assert.equal((await req('/my-space/submissions')).status, 401);
  assert.equal((await req('/my-space/learning-history')).status, 401);
  console.log('[PASS] Auth guard (401) enforced across all My Space endpoints.');

  const userA = await createVerifiedUser('ms_a');
  const userB = await createVerifiedUser('ms_b');

  // 2. Overview baseline
  const ovA0 = await req('/my-space/overview', { token: userA.token });
  assert.equal(ovA0.status, 200);
  assert.equal(ovA0.data.data.personalNotesCount, 0);
  assert.equal(ovA0.data.data.listsCount, 0);
  assert.equal(ovA0.data.data.snippetsCount, 0);
  console.log(`[PASS] Overview baseline ok (runnerAvailable=${ovA0.data.data.runnerAvailable}, label=${ovA0.data.data.runnerLabel}).`);

  // 3. My Notes CRUD + pin + search + category filter + strict isolation
  const badNote = await req('/my-space/notes', {
    method: 'POST',
    token: userA.token,
    body: { title: '', content: 'Missing title' }
  });
  assert.equal(badNote.status, 400);

  const noteRes = await req('/my-space/notes', {
    method: 'POST',
    token: userA.token,
    body: {
      title: 'Sliding Window Invariant',
      content: 'Expand right pointer until constraint breaks, then shrink left pointer until valid again.',
      category: 'DSA',
      tags: ['Sliding-Window', 'Two-Pointers', 'DSA'],
      pinned: true
    }
  });
  assert.equal(noteRes.status, 201, JSON.stringify(noteRes.data));
  const noteId = noteRes.data.data.note.id;
  assert.equal(noteRes.data.data.note.pinned, true);
  assert.equal(noteRes.data.data.note.category, 'DSA');

  const noteListA = await req('/my-space/notes?category=DSA&search=Invariant', { token: userA.token });
  assert.equal(noteListA.status, 200);
  assert(noteListA.data.data.notes.some((n) => n.id === noteId));

  const noteListWrongCat = await req('/my-space/notes?category=SQL', { token: userA.token });
  assert.equal(noteListWrongCat.data.data.notes.length, 0);

  // User B cannot see, update, or delete User A's note
  const noteListB = await req('/my-space/notes', { token: userB.token });
  assert.equal(noteListB.data.data.notes.length, 0);
  assert.equal((await req(`/my-space/notes/${noteId}`, { method: 'PATCH', token: userB.token, body: { title: 'Hijack' } })).status, 404);
  assert.equal((await req(`/my-space/notes/${noteId}`, { method: 'DELETE', token: userB.token })).status, 404);

  const noteEdit = await req(`/my-space/notes/${noteId}`, {
    method: 'PATCH',
    token: userA.token,
    body: { title: 'Sliding Window Pattern Notes', pinned: false }
  });
  assert.equal(noteEdit.status, 200);
  assert.equal(noteEdit.data.data.note.title, 'Sliding Window Pattern Notes');
  assert.equal(noteEdit.data.data.note.pinned, false);
  console.log('[PASS] My Notes CRUD, filtering, pinning, and cross-user isolation verified.');

  // 4. Saved Lists CRUD + item add/remove + unsafe URL check + cross-user isolation
  const listRes = await req('/my-space/lists', {
    method: 'POST',
    token: userA.token,
    body: { name: 'Top Array Problems', description: 'Pre-interview revision list' }
  });
  assert.equal(listRes.status, 201, JSON.stringify(listRes.data));
  const listId = listRes.data.data.list.id;

  const unsafeItem = await req(`/my-space/lists/${listId}/items`, {
    method: 'POST',
    token: userA.token,
    body: { itemType: 'custom', title: 'Bad Link', url: 'javascript:alert(1)' }
  });
  assert.equal(unsafeItem.status, 400);

  const unsafeProtoRel = await req(`/my-space/lists/${listId}/items`, {
    method: 'POST',
    token: userA.token,
    body: { itemType: 'custom', title: 'Bad ProtoRel', url: '//evil.example/x' }
  });
  assert.equal(unsafeProtoRel.status, 400);

  const goodItem = await req(`/my-space/lists/${listId}/items`, {
    method: 'POST',
    token: userA.token,
    body: {
      itemType: 'dsa',
      refId: 'array-leader-elements',
      title: 'Array Leaders',
      url: '/dsa/array-leader-elements',
      note: 'Scan from right tracking maxSoFar'
    }
  });
  assert.equal(goodItem.status, 201, JSON.stringify(goodItem.data));
  const itemId = goodItem.data.data.list.items[0].id;

  // User B isolated
  assert.equal((await req('/my-space/lists', { token: userB.token })).data.data.lists.length, 0);
  assert.equal((await req(`/my-space/lists/${listId}`, { method: 'PATCH', token: userB.token, body: { name: 'Steal' } })).status, 404);
  assert.equal((await req(`/my-space/lists/${listId}`, { method: 'DELETE', token: userB.token })).status, 404);
  assert.equal((await req(`/my-space/lists/${listId}/items`, { method: 'POST', token: userB.token, body: { title: 'Inject' } })).status, 404);
  assert.equal((await req(`/my-space/lists/${listId}/items/${itemId}`, { method: 'DELETE', token: userB.token })).status, 404);

  const listEdit = await req(`/my-space/lists/${listId}`, {
    method: 'PATCH',
    token: userA.token,
    body: { name: 'Must-Do Array Problems' }
  });
  assert.equal(listEdit.status, 200);
  assert.equal(listEdit.data.data.list.name, 'Must-Do Array Problems');

  const removeItem = await req(`/my-space/lists/${listId}/items/${itemId}`, {
    method: 'DELETE',
    token: userA.token
  });
  assert.equal(removeItem.status, 200);
  assert.equal(removeItem.data.data.list.items.length, 0);
  console.log('[PASS] Saved Lists CRUD, safe URL validation, and cross-user isolation verified.');

  // 5. CodeSpace snippets CRUD + isolation + live execution
  const badLang = await req('/my-space/snippets', {
    method: 'POST',
    token: userA.token,
    body: { title: 'Bad Lang', language: 'brainfuck', code: '+++' }
  });
  assert.equal(badLang.status, 400);

  const snipRes = await req('/my-space/snippets', {
    method: 'POST',
    token: userA.token,
    body: {
      title: 'Quick Sum Script',
      language: 'javascript',
      code: 'const nums = [10, 20, 30];\nconsole.log("SUM=" + nums.reduce((a, b) => a + b, 0));',
      stdin: '',
      notes: 'Sandbox check',
      tags: ['js', 'arrays']
    }
  });
  assert.equal(snipRes.status, 201, JSON.stringify(snipRes.data));
  const snipId = snipRes.data.data.snippet.id;

  assert.equal((await req('/my-space/snippets', { token: userB.token })).data.data.snippets.length, 0);
  assert.equal((await req(`/my-space/snippets/${snipId}`, { method: 'PATCH', token: userB.token, body: { title: 'Hack' } })).status, 404);
  assert.equal((await req(`/my-space/snippets/${snipId}`, { method: 'DELETE', token: userB.token })).status, 404);

  const snipEdit = await req(`/my-space/snippets/${snipId}`, {
    method: 'PATCH',
    token: userA.token,
    body: { title: 'Quick Sum Helper' }
  });
  assert.equal(snipEdit.status, 200);
  assert.equal(snipEdit.data.data.snippet.title, 'Quick Sum Helper');

  // Empty code guard
  assert.equal((await req('/my-space/snippets/run', { method: 'POST', token: userA.token, body: { code: '   ', language: 'javascript' } })).status, 400);

  if (ovA0.data.data.runnerAvailable) {
    const runRes = await req('/my-space/snippets/run', {
      method: 'POST',
      token: userA.token,
      body: {
        language: 'javascript',
        code: 'console.log("SUM=" + [10, 20, 30].reduce((a, b) => a + b, 0));',
        stdin: ''
      }
    });
    assert.equal(runRes.status, 200, JSON.stringify(runRes.data));
    const stdout = runRes.data.data.execution?.stdout || '';
    assert(stdout.includes('SUM=60'), `Expected SUM=60 in stdout, got: ${JSON.stringify(runRes.data)}`);
    console.log(`[PASS] CodeSpace live sandbox execution verified (stdout=${JSON.stringify(stdout.trim())}, provider=${runRes.data.data.execution?.provider}).`);
  } else {
    const runRes = await req('/my-space/snippets/run', {
      method: 'POST',
      token: userA.token,
      body: { language: 'javascript', code: 'console.log(1);' }
    });
    assert.equal(runRes.status, 503);
    console.log('[PASS] CodeSpace honestly returns 503 when no runner is configured.');
  }
  console.log('[PASS] CodeSpace CRUD & cross-user isolation verified.');

  // 6. Overview counts reflect A's created items, not B's
  const ovA1 = await req('/my-space/overview', { token: userA.token });
  const ovB1 = await req('/my-space/overview', { token: userB.token });
  assert.equal(ovA1.data.data.personalNotesCount, 1);
  assert.equal(ovA1.data.data.listsCount, 1);
  assert.equal(ovA1.data.data.snippetsCount, 1);
  assert.equal(ovB1.data.data.personalNotesCount, 0);
  assert.equal(ovB1.data.data.listsCount, 0);
  assert.equal(ovB1.data.data.snippetsCount, 0);

  // 7. Bookmarks, Submissions, Learning History return valid shapes & empty for fresh User B
  const bm = await req('/my-space/bookmarks', { token: userB.token });
  assert.equal(bm.status, 200);
  assert(Array.isArray(bm.data.data.dsa));
  assert(Array.isArray(bm.data.data.aptitude));
  assert(Array.isArray(bm.data.data.sql));
  assert.equal(bm.data.data.dsa.length + bm.data.data.aptitude.length + bm.data.data.sql.length, 0);

  const badBmDel = await req('/my-space/bookmarks/invalid/slug', { method: 'DELETE', token: userB.token });
  assert.equal(badBmDel.status, 400);

  const subs = await req('/my-space/submissions', { token: userB.token });
  assert.equal(subs.status, 200);
  assert(Array.isArray(subs.data.data.dsa));
  assert(Array.isArray(subs.data.data.sql));
  assert(Array.isArray(subs.data.data.aptitude));

  const hist = await req('/my-space/learning-history', { token: userB.token });
  assert.equal(hist.status, 200);
  assert(Array.isArray(hist.data.data.events));
  console.log('[PASS] Bookmarks, Submissions, and Learning History shapes & isolation verified.');

  // 8. Cleanup A's test records
  assert.equal((await req(`/my-space/notes/${noteId}`, { method: 'DELETE', token: userA.token })).status, 200);
  assert.equal((await req(`/my-space/lists/${listId}`, { method: 'DELETE', token: userA.token })).status, 200);
  assert.equal((await req(`/my-space/snippets/${snipId}`, { method: 'DELETE', token: userA.token })).status, 200);
  const ovA2 = await req('/my-space/overview', { token: userA.token });
  assert.equal(ovA2.data.data.personalNotesCount, 0);
  assert.equal(ovA2.data.data.listsCount, 0);
  assert.equal(ovA2.data.data.snippetsCount, 0);
  console.log('[PASS] Cleanup verified.');

  console.log('\nALL PHASE 10 MY SPACE BACKEND TESTS PASSED!');
}

main().catch((err) => {
  console.error('❌ PHASE 10 TEST FAILED:', err);
  process.exit(1);
});
