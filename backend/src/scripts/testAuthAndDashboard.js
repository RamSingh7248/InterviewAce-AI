import dotenv from 'dotenv';
import jwt from 'jsonwebtoken';
import path from 'path';
import { fileURLToPath } from 'url';
import { getJwtSecret, getRefreshSecret } from '../utils/token.js';
import { calculateCurrentPlanStreak } from '../services/prepPlan.service.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const BASE_URL = process.env.TEST_API_URL || 'http://localhost:5001/api';

const runTests = async () => {
  console.log('====================================================');
  console.log('INTERVIEWACE AI - AUTH & DASHBOARD VERIFICATION SUITE');
  console.log(`Connecting to: ${BASE_URL}`);
  console.log('====================================================\n');

  let passed = 0;
  let failed = 0;

  const assert = (condition, title, details = '') => {
    if (condition) {
      console.log(`  ✓ PASS: ${title}`);
      passed++;
    } else {
      console.error(`  ✗ FAIL: ${title} ${details ? '--> ' + details : ''}`);
      failed++;
    }
  };

  const testEmail = `candidate.${Date.now()}@example.com`;
  const validPassword = 'Password123';
  const newPassword = 'NewPassword456';
  let accessToken = '';
  let refreshTokenCookie = '';

  const request = async (endpoint, method = 'GET', body = null, headers = {}) => {
    const opts = {
      method,
      headers: {
        'Content-Type': 'application/json',
        ...headers
      }
    };
    if (body) {
      opts.body = JSON.stringify(body);
    }
    const res = await fetch(`${BASE_URL}${endpoint}`, opts);
    let data = null;
    const text = await res.text();
    try {
      data = JSON.parse(text);
    } catch {
      data = text;
    }
    return {
      status: res.status,
      headers: res.headers,
      data
    };
  };

  try {
    // 0. HEALTH CHECK
    console.log('[Phase 0] System & Database Health Check');
    const healthRes = await request('/health');
    assert(healthRes.status === 200 && healthRes.data.status === 'ok', 'API Health check returns 200 OK');

    // 1. SIGNUP VALIDATION
    console.log('\n[Phase 1] Signup Validations');

    // 1a. Weak password (<8 chars)
    const emptyRes = await request('/auth/signup', 'POST', {});
    assert(emptyRes.status === 400, 'Empty signup fields are rejected');

    const malformedBodyRes = await request('/auth/signup', 'POST', []);
    assert(malformedBodyRes.status === 400, 'Non-object signup JSON is rejected cleanly');

    const longNameRes = await request('/auth/signup', 'POST', {
      name: 'N'.repeat(61),
      email: `long.name.${Date.now()}@example.com`,
      password: validPassword,
      confirmPassword: validPassword,
      termsAccepted: true
    });
    assert(longNameRes.status === 400 && longNameRes.data?.field === 'name', 'Names longer than the stored limit return 400');

    const invalidEmailRes = await request('/auth/signup', 'POST', {
      name: 'Test Candidate',
      email: 'not-an-email',
      password: validPassword,
      confirmPassword: validPassword,
      termsAccepted: true
    });
    assert(invalidEmailRes.status === 400, 'Invalid email is rejected');

    const weakRes = await request('/auth/signup', 'POST', {
      name: 'Test Candidate',
      email: testEmail,
      password: 'weak',
      confirmPassword: 'weak'
    });
    assert(weakRes.status === 400, 'Weak password (<8 chars) returns 400 Bad Request');

    // 1b. Password missing number
    const noNumRes = await request('/auth/signup', 'POST', {
      name: 'Test Candidate',
      email: testEmail,
      password: 'PasswordOnly',
      confirmPassword: 'PasswordOnly'
    });
    assert(noNumRes.status === 400, 'Password without digit returns 400 Bad Request');

    const longPasswordRes = await request('/auth/signup', 'POST', {
      name: 'Test Candidate',
      email: `long.password.${Date.now()}@example.com`,
      password: `${'a'.repeat(71)}12`,
      confirmPassword: `${'a'.repeat(71)}12`,
      termsAccepted: true
    });
    assert(longPasswordRes.status === 400, 'New passwords beyond bcrypt’s 72-byte limit are rejected');

    // 1c. Mismatched passwords
    const mismatchRes = await request('/auth/signup', 'POST', {
      name: 'Test Candidate',
      email: testEmail,
      password: validPassword,
      confirmPassword: 'DifferentPassword123'
    });
    assert(mismatchRes.status === 400, 'Mismatched passwords return 400 Bad Request');

    // 1d. Terms acceptance is required by the API, not just the page
    const termsRes = await request('/auth/signup', 'POST', {
      name: 'Test Candidate',
      email: testEmail,
      password: validPassword,
      confirmPassword: validPassword
    });
    assert(termsRes.status === 400 && termsRes.data?.field === 'terms', 'Signup without accepted terms is rejected');

    // 1e. Valid Signup succeeds
    const signupRes = await request('/auth/signup', 'POST', {
      name: 'Ace Candidate',
      email: testEmail,
      password: validPassword,
      confirmPassword: validPassword,
      termsAccepted: true
    });

    assert(signupRes.status === 200 || signupRes.status === 201, 'Signup with valid credentials succeeds');
    assert(signupRes.data.emailVerificationRequired === true, 'Signup requires email verification before login');
    assert(!signupRes.data.token && !signupRes.data.user, 'Unverified signup does not receive an authenticated session');
    assert(Boolean(signupRes.data.verificationUrl), 'Development signup provides a verification link');

    const verificationToken = new URL(signupRes.data.verificationUrl).pathname.split('/').pop();
    const verifyRes = await request('/auth/verify-email', 'POST', { token: verificationToken });
    assert(verifyRes.status === 200, 'Valid verification token activates the account');
    assert(verifyRes.data.user?.email === testEmail.toLowerCase(), 'Verified account response contains user info');
    assert(verifyRes.data.user?.emailVerified === true, 'Verified user state is returned');
    assert(Boolean(Date.parse(verifyRes.data.user?.policiesAcceptedAt)), 'Accepted policy timestamp is persisted');
    assert(Boolean(verifyRes.data.user?.acceptedPolicyVersion), 'Accepted policy version is persisted');
    assert(verifyRes.data.user?.password === undefined, 'Verification response never exposes password hash');
    assert(verifyRes.data.user?.refreshToken === undefined, 'Verification response never exposes refreshToken in payload');
    accessToken = verifyRes.data.accessToken || verifyRes.data.token;

    // Parse cookies from headers
    const rawCookies = verifyRes.headers.get('set-cookie') || '';
    const refreshMatch = rawCookies.match(/refreshToken=([^;]+)/);
    if (refreshMatch) {
      refreshTokenCookie = refreshMatch[1];
    }
    assert(Boolean(refreshTokenCookie), 'Email verification starts an authenticated session with an httpOnly refreshToken cookie');

    const pendingEmail = `pending.${Date.now()}@example.com`;
    const pendingSignup = await request('/auth/signup', 'POST', {
      name: 'Pending Candidate',
      email: pendingEmail,
      password: validPassword,
      confirmPassword: validPassword,
      termsAccepted: true
    });
    const pendingLogin = await request('/auth/login', 'POST', { email: pendingEmail, password: validPassword });
    assert(pendingSignup.status === 201, 'Second test account remains pending verification');
    assert(pendingLogin.status === 403 && pendingLogin.data?.code === 'EMAIL_NOT_VERIFIED', 'Login is blocked until email verification');
    const resent = await request('/auth/resend-verification', 'POST', { email: pendingEmail });
    assert(Boolean(resent.data?.verificationUrl), 'Unverified account can request a fresh development verification link');
    const resentToken = new URL(resent.data.verificationUrl).pathname.split('/').pop();
    const resentVerify = await request('/auth/verify-email', 'POST', { token: resentToken });
    assert(resentVerify.status === 200, 'Resent verification link activates the account');

    // 1f. Duplicate Email fails cleanly with 400 (not 500)
    const dupRes = await request('/auth/signup', 'POST', {
      name: 'Duplicate Candidate',
      email: testEmail,
      password: validPassword,
      confirmPassword: validPassword,
      termsAccepted: true
    });
    assert(dupRes.status === 400, 'Duplicate email returns 400 Bad Request (not a generic 500)');
    assert(
      (dupRes.data?.message || '').toLowerCase().includes('already'),
      'Duplicate email returns clear explanatory error message'
    );

    // 2. LOGIN VALIDATION & RATE LIMITING
    console.log('\n[Phase 2] Login Validations & Security');

    // 2a. Wrong password -> generic 401
    const wrongPwRes = await request('/auth/login', 'POST', {
      email: testEmail,
      password: 'WrongPassword999'
    });
    assert(wrongPwRes.status === 401, 'Wrong password returns 401 Unauthorized');
    assert(wrongPwRes.data?.message === 'Invalid email or password', 'Returns generic "Invalid email or password" error (no password hint)');

    const invalidRememberRes = await request('/auth/login', 'POST', {
      email: testEmail,
      password: validPassword,
      remember: 'false'
    });
    assert(invalidRememberRes.status === 400, 'Non-boolean Remember me values are rejected');

    // 2b. Non-existent email -> same generic 401
    const nonExistentRes = await request('/auth/login', 'POST', {
      email: `nonexistent.${Date.now()}@example.com`,
      password: 'SomePassword123'
    });
    assert(nonExistentRes.status === 401, 'Non-existent email returns 401 Unauthorized');
    assert(nonExistentRes.data?.message === 'Invalid email or password', 'Identical generic error prevents email enumeration');

    // 2c. Correct login succeeds
    const loginRes = await request('/auth/login', 'POST', {
      email: testEmail,
      password: validPassword,
      remember: false
    });
    assert(loginRes.status === 200, 'Login with correct credentials returns 200 OK');
    accessToken = loginRes.data.token || loginRes.data.accessToken;
    assert(Boolean(accessToken), 'Login returns short-lived JWT access token');
    assert(loginRes.data.user?.password === undefined, 'Login never exposes password hash');

    const loginCookies = loginRes.headers.get('set-cookie') || '';
    const loginRefreshMatch = loginCookies.match(/refreshToken=([^;]+)/);
    if (loginRefreshMatch) {
      refreshTokenCookie = loginRefreshMatch[1];
    }
    assert(Boolean(refreshTokenCookie), 'Login returns rotated httpOnly refreshToken cookie');
    assert(!loginCookies.includes('Max-Age='), 'Remember me off creates session-scoped auth cookies');

    // 3. ROUTE PROTECTION
    console.log('\n[Phase 3] Protected Route Enforcement');

    // 3a. Unauthenticated blocked
    const unauthRes = await request('/auth/me');
    assert(unauthRes.status === 401, 'Unauthenticated request blocked with 401 Unauthorized');

    // 3b. Authenticated with Bearer token
    const meRes = await request('/auth/me', 'GET', null, {
      Authorization: `Bearer ${accessToken}`
    });
    assert(meRes.status === 200, 'Authenticated request with Bearer token succeeds with 200 OK');
    assert(meRes.data.user?.email === testEmail.toLowerCase(), 'Profile matches authenticated user');

    // 3c. Tampered token rejected
    const tamperedRes = await request('/auth/me', 'GET', null, {
      Authorization: 'Bearer invalid.tampered.token'
    });
    assert(tamperedRes.status === 401, 'Tampered token blocked with 401 Unauthorized');

    const expiredAccessToken = jwt.sign(
      { id: verifyRes.data.user._id, sv: 0 },
      getJwtSecret(),
      { expiresIn: -1 }
    );
    const expiredAccessRes = await request('/auth/me', 'GET', null, {
      Authorization: `Bearer ${expiredAccessToken}`
    });
    assert(expiredAccessRes.status === 401 && expiredAccessRes.data?.code === 'TOKEN_EXPIRED', 'Expired access session is rejected');

    // 4. REFRESH TOKEN FLOW (Silent Refresh)
    console.log('\n[Phase 4] Dual-Token Silent Refresh Flow');

    const previousRefreshTokenCookie = refreshTokenCookie;
    const refreshAttempts = await Promise.all([1, 2].map(() => request('/auth/refresh', 'POST', {}, {
      Cookie: `refreshToken=${previousRefreshTokenCookie}`
    })));
    const refreshRes = refreshAttempts.find((result) => result.status === 200) || refreshAttempts[0];
    const rejectedConcurrentRefresh = refreshAttempts.find((result) => result.status !== 200);
    assert(refreshAttempts.filter((result) => result.status === 200).length === 1, 'Only one simultaneous refresh can spend a refresh token');
    assert(rejectedConcurrentRefresh?.status === 401, 'Concurrent refresh using the spent token is rejected');
    assert(refreshRes.status === 200, 'Silent refresh with valid refreshToken cookie returns 200 OK');
    const newAccessToken = refreshRes.data.accessToken || refreshRes.data.token;
    assert(Boolean(newAccessToken), 'Silent refresh returns freshly rotated access token');

    // Access protected route with new access token
    const newMeRes = await request('/auth/me', 'GET', null, {
      Authorization: `Bearer ${newAccessToken}`
    });
    assert(newMeRes.status === 200, 'New access token immediately grants access to protected routes');

    accessToken = newAccessToken;
    const newRefreshCookies = refreshRes.headers.get('set-cookie') || '';
    assert(!newRefreshCookies.includes('Max-Age='), 'Silent refresh preserves the session-only cookie choice');

    const rotatedMatch = newRefreshCookies.match(/refreshToken=([^;]+)/);
    const rotatedRefreshToken = rotatedMatch?.[1] || '';
    assert(Boolean(rotatedRefreshToken) && rotatedRefreshToken !== previousRefreshTokenCookie, 'Refresh rotation always issues a distinct refresh token');

    const replayedRefreshRes = await request('/auth/refresh', 'POST', {}, {
      Cookie: `refreshToken=${previousRefreshTokenCookie}`
    });
    assert(replayedRefreshRes.status === 401 && replayedRefreshRes.data?.code === 'REVOKED_REFRESH_TOKEN', 'Replayed refresh token is rejected after rotation');
    if (rotatedRefreshToken) {
      refreshTokenCookie = rotatedRefreshToken;
    }

    const expiredRefreshToken = jwt.sign(
      { id: verifyRes.data.user._id, remember: false, sv: 0 },
      getRefreshSecret(),
      { expiresIn: -1 }
    );
    const expiredRefreshRes = await request('/auth/refresh', 'POST', {}, {
      Cookie: `refreshToken=${expiredRefreshToken}`
    });
    assert(expiredRefreshRes.status === 401 && expiredRefreshRes.data?.code === 'INVALID_REFRESH_TOKEN', 'Expired refresh session is rejected');

    // 5. FORGOT & RESET PASSWORD FLOW
    console.log('\n[Phase 5] Forgot & Reset Password Flow');

    const forgotRes = await request('/auth/forgot-password', 'POST', {
      email: testEmail
    });
    const unknownForgotRes = await request('/auth/forgot-password', 'POST', {
      email: `unknown.${Date.now()}@example.com`
    });
    assert(
      forgotRes.data?.message === unknownForgotRes.data?.message,
      'Password reset uses the same message for known and unknown email addresses'
    );
    assert(forgotRes.status === 200, 'Request password reset returns 200 OK');
    assert(Boolean(forgotRes.data.resetToken || forgotRes.data.resetLink), 'Dev mode exposes reset link / token');

    const resetToken = forgotRes.data.resetToken || forgotRes.data.resetLink.split('/reset-password/')[1];

    const resetRes = await request(`/auth/reset-password/${resetToken}`, 'POST', {
      password: newPassword,
      confirmPassword: newPassword
    });
    assert(resetRes.status === 200, 'Reset password endpoint succeeds with 200 OK');

    // Verify old password fails
    const oldLoginCheck = await request('/auth/login', 'POST', {
      email: testEmail,
      password: validPassword
    });
    assert(oldLoginCheck.status === 401, 'Old password no longer works after reset');

    // Verify new password succeeds
    const newLoginRes = await request('/auth/login', 'POST', {
      email: testEmail,
      password: newPassword
    });
    assert(newLoginRes.status === 200, 'Login with newly reset password succeeds');
    accessToken = newLoginRes.data.token || newLoginRes.data.accessToken;
    const resetLoginCookies = newLoginRes.headers.get('set-cookie') || '';
    const resetLoginRefreshMatch = resetLoginCookies.match(/refreshToken=([^;]+)/);
    if (resetLoginRefreshMatch) {
      refreshTokenCookie = resetLoginRefreshMatch[1];
    }

    // 6. CHANGE PASSWORD (FROM PROFILE)
    console.log('\n[Phase 6] Change Password (Profile Setting)');

    const malformedChangePwRes = await request(
      '/auth/change-password',
      'POST',
      { currentPassword: { value: 'not-a-string' }, newPassword: 'BrandNewPassword789' },
      { Authorization: `Bearer ${accessToken}` }
    );
    assert(malformedChangePwRes.status === 400, 'Malformed current password type returns 400 instead of a server error');

    const wrongOldPwRes = await request(
      '/auth/change-password',
      'POST',
      {
        currentPassword: 'IncorrectOldPassword123',
        newPassword: 'BrandNewPassword789',
        confirmPassword: 'BrandNewPassword789'
      },
      { Authorization: `Bearer ${accessToken}` }
    );
    assert(wrongOldPwRes.status === 400, 'Wrong current password rejected with 400 Bad Request');

    const correctChangePwRes = await request(
      '/auth/change-password',
      'POST',
      {
        currentPassword: newPassword,
        newPassword: 'BrandNewPassword789',
        confirmPassword: 'BrandNewPassword789'
      },
      { Authorization: `Bearer ${accessToken}` }
    );
    assert(correctChangePwRes.status === 200, 'Change password with correct current password succeeds');
    const previousAccessToken = accessToken;
    accessToken = correctChangePwRes.data.accessToken || correctChangePwRes.data.token;
    const changePasswordCookies = correctChangePwRes.headers.get('set-cookie') || '';
    const changePasswordRefreshMatch = changePasswordCookies.match(/refreshToken=([^;]+)/);
    if (changePasswordRefreshMatch) {
      refreshTokenCookie = changePasswordRefreshMatch[1];
    }
    assert(Boolean(accessToken), 'Password change returns a rotated local access token');
    const staleAfterPasswordChange = await request('/auth/me', 'GET', null, {
      Authorization: `Bearer ${previousAccessToken}`
    });
    assert(staleAfterPasswordChange.status === 401, 'Password change revokes previously issued access tokens');

    // 7. DASHBOARD STATES (BRAND NEW USER VS SESSION HISTORY)
    console.log('\n[Phase 7] Dashboard States: New User vs Session Data');

    const fixedStreakDate = new Date('2026-12-16T12:00:00.000Z');
    const utcActivityDay = (daysAgo) => new Date(Date.UTC(2026, 11, 16 - daysAgo));
    assert(
      calculateCurrentPlanStreak([utcActivityDay(0), utcActivityDay(1)], fixedStreakDate) === 2,
      'Study streak counts consecutive UTC activity days'
    );
    assert(
      calculateCurrentPlanStreak([utcActivityDay(2)], fixedStreakDate) === 0,
      'Study streak expires after two inactive days'
    );

    const newStatsRes = await request('/interviews/stats', 'GET', null, {
      Authorization: `Bearer ${accessToken}`
    });
    assert(newStatsRes.status === 200, 'New user stats returns 200 OK');
    assert(newStatsRes.data.stats.completedCount === 0, 'Brand new user starts with 0 completed sessions');
    assert(newStatsRes.data.stats.averageScore === null, 'Brand new user starts with null averageScore');
    assert(Array.isArray(newStatsRes.data.stats.recent) && newStatsRes.data.stats.recent.length === 0, 'Brand new user starts with empty recent sessions');

    // Start practice session to test in-progress detection
    const startInterviewRes = await request(
      '/interviews/start',
      'POST',
      {
        category: 'Java',
        difficulty: 'Medium',
        totalQuestions: 3,
        interviewMode: 'mixed'
      },
      { Authorization: `Bearer ${accessToken}` }
    );
    assert(startInterviewRes.status === 200 || startInterviewRes.status === 201, 'Started a practice session');
    const inProgressInterviewId = startInterviewRes.data.interview?._id;
    const activeQuestion = startInterviewRes.data.interview?.questions?.[0];

    const answerEvaluation = await request(`/interviews/${inProgressInterviewId}/answer`, 'POST', {
      questionId: activeQuestion?.questionId,
      answer: 'A substantive answer describing the core implementation, trade-offs, and expected behavior for this interview question.'
    }, { Authorization: `Bearer ${accessToken}` });
    if (answerEvaluation.status === 503) {
      assert(
        answerEvaluation.data?.code === 'AI_EVALUATION_UNAVAILABLE',
        'Unavailable AI evaluation returns an explicit unavailable status'
      );
      const interviewAfterUnavailableReview = await request(`/interviews/${inProgressInterviewId}`, 'GET', null, {
        Authorization: `Bearer ${accessToken}`
      });
      const unansweredQuestion = interviewAfterUnavailableReview.data.interview?.questions?.[0];
      assert(
        !unansweredQuestion?.evaluation?.score && !unansweredQuestion?.evaluation?.score100,
        'Unavailable AI evaluation does not persist or expose a heuristic score'
      );
    } else {
      assert(
        answerEvaluation.status === 200
          && answerEvaluation.data?.evaluation?.isFallback === false
          && answerEvaluation.data?.evaluation?.evaluatorLabel === 'AI Evaluation'
          && Number.isFinite(answerEvaluation.data?.evaluation?.score),
        'Successful interview score comes from a validated AI evaluation'
      );
    }

    const blockedCodeExecution = await request(`/interviews/${inProgressInterviewId}/code/execute`, 'POST', {
      code: 'console.log("must not run on the API host")',
      language: 'javascript'
    }, { Authorization: `Bearer ${accessToken}` });
    assert(
      blockedCodeExecution.status === 503
        && blockedCodeExecution.data?.code === 'CODE_RUNNER_UNAVAILABLE',
      'Code execution fails closed when no isolated runner is configured'
    );

    const blockedCodeSubmission = await request(`/interviews/${inProgressInterviewId}/code/submit`, 'POST', {
      code: 'function solve(input) { return input; }',
      language: 'javascript'
    }, { Authorization: `Bearer ${accessToken}` });
    assert(
      blockedCodeSubmission.status === 503
        && blockedCodeSubmission.data?.code === 'CODE_RUNNER_UNAVAILABLE',
      'Code submissions cannot receive fake pass results without an isolated runner'
    );

    const interviewAfterBlockedSubmit = await request(`/interviews/${inProgressInterviewId}`, 'GET', null, {
      Authorization: `Bearer ${accessToken}`
    });
    assert(
      !interviewAfterBlockedSubmit.data.interview?.questions?.[0]?.evaluation,
      'Unavailable code execution does not persist a fake evaluation'
    );

    // Check dashboard detects in-progress session
    const inProgQueryRes = await request('/interviews?status=in_progress&limit=1', 'GET', null, {
      Authorization: `Bearer ${accessToken}`
    });
    assert(inProgQueryRes.data.interviews?.length === 1, 'Dashboard detects incomplete active session to resume');

    // Test discard incomplete session
    const discardRes = await request(`/interviews/${inProgressInterviewId}`, 'DELETE', null, {
      Authorization: `Bearer ${accessToken}`
    });
    assert(discardRes.status === 200, 'Discarding incomplete session returns 200 OK');

    const inProgAfterDiscard = await request('/interviews?status=in_progress&limit=1', 'GET', null, {
      Authorization: `Bearer ${accessToken}`
    });
    assert(inProgAfterDiscard.data.interviews?.length === 0, 'Discarded session cleanly removed');

    const generatedPlan = await request('/prep-plan/generate', 'POST', {
      targetRole: 'Software Engineer',
      level: 'fresher',
      durationDays: 7,
      dailyMinutes: 60
    }, { Authorization: `Bearer ${accessToken}` });
    assert(generatedPlan.status === 201 && generatedPlan.data?.data?.plan?.days?.length === 7, 'Dashboard preparation plan is generated with its daily schedule');

    const currentPlan = await request('/prep-plan/current', 'GET', null, {
      Authorization: `Bearer ${accessToken}`
    });
    assert(
      currentPlan.status === 200
        && Boolean(currentPlan.data?.data?.plan)
        && currentPlan.data?.data?.currentDayNumber === 1
        && currentPlan.data?.data?.streakCount === 0,
      'Current plan endpoint returns the dashboard plan details contract'
    );
    const firstPlanTask = currentPlan.data?.data?.todayTasks?.[0];
    assert(Boolean(firstPlanTask?.taskId), 'Current plan exposes today’s tasks for the dashboard widget');

    const completePlanTask = await request(`/prep-plan/tasks/${firstPlanTask.taskId}/toggle`, 'PUT', {
      completed: true
    }, { Authorization: `Bearer ${accessToken}` });
    assert(
      completePlanTask.status === 200
        && completePlanTask.data?.data?.todayTasks?.[0]?.isCompleted === true
        && completePlanTask.data?.data?.streakCount === 1,
      'Dashboard can persist an explicit task completion state'
    );

    const repeatCompleteTask = await request(`/prep-plan/tasks/${firstPlanTask.taskId}/toggle`, 'PUT', {
      completed: true
    }, { Authorization: `Bearer ${accessToken}` });
    assert(
      repeatCompleteTask.status === 200
        && repeatCompleteTask.data?.data?.todayTasks?.[0]?.isCompleted === true
        && repeatCompleteTask.data?.data?.streakCount === 1,
      'Repeated dashboard completion requests are idempotent'
    );

    // 8. LOGOUT
    console.log('\n[Phase 8] Logout & Session Invalidation');
    const currentAccessClaims = jwt.decode(accessToken);
    const expiredLogoutAccessToken = jwt.sign({
      id: currentAccessClaims.id,
      sv: currentAccessClaims.sv || 0,
      exp: Math.floor(Date.now() / 1000) - 1
    }, getJwtSecret());
    const logoutRes = await request(
      '/auth/logout',
      'POST',
      {},
      {
        Cookie: `token=${expiredLogoutAccessToken}; refreshToken=${refreshTokenCookie}`
      }
    );
    assert(logoutRes.status === 200, 'Logout succeeds with an expired access cookie and valid refresh cookie');

    const logoutCookieStr = logoutRes.headers.get('set-cookie') || '';
    assert(logoutCookieStr.includes('refreshToken=;'), 'Logout clears refreshToken cookie');

    const staleAccessAfterLogout = await request('/auth/me', 'GET', null, {
      Authorization: `Bearer ${accessToken}`
    });
    assert(staleAccessAfterLogout.status === 401, 'Logout revokes previously issued access tokens');

    // Refresh after logout fails
    const postLogoutRefresh = await request(
      '/auth/refresh',
      'POST',
      {},
      { Cookie: `refreshToken=${refreshTokenCookie}` }
    );
    assert(postLogoutRefresh.status === 401, 'Refresh after logout rejected with 401 Unauthorized');

    console.log('\n====================================================');
    console.log(`TEST RESULTS: ${passed} PASSED, ${failed} FAILED`);
    console.log('====================================================\n');

    process.exit(failed > 0 ? 1 : 0);
  } catch (err) {
    console.error('\nUNEXPECTED TEST SUITE ERROR:', err);
    process.exit(1);
  }
};

runTests();
