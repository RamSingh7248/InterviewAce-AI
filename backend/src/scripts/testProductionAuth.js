import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import dotenv from 'dotenv';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import path from 'path';
import { fileURLToPath } from 'url';
import User from '../models/User.js';
import { getJwtSecret, getRefreshSecret } from '../utils/token.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const apiBase = process.env.TEST_API_URL?.replace(/\/$/, '');
const testMongoUri = process.env.TEST_MONGODB_URI;
if (!apiBase || !testMongoUri) {
  throw new Error('Set TEST_API_URL and TEST_MONGODB_URI to run production auth checks.');
}

const databaseName = new URL(testMongoUri).pathname.replace(/^\/+/, '').split(/[/?]/)[0];
if (!databaseName || !/test/i.test(databaseName)) {
  throw new Error('TEST_MONGODB_URI must point to an isolated database whose name includes "test".');
}

const testEmail = `production.auth.${Date.now()}@example.com`;
const legacyTestEmail = `production.legacy.${Date.now()}@example.com`;
const testPassword = 'ProductionPass123';
let testUserId = null;
let legacyTestUserId = null;

const responseCookies = (headers) => {
  if (typeof headers.getSetCookie === 'function') return headers.getSetCookie();
  const combined = headers.get('set-cookie') || '';
  return combined.split(/,(?=\s*[^;,]+=)/g).map((cookie) => cookie.trim()).filter(Boolean);
};

const cookieValue = (cookies, name) => {
  const value = cookies.find((cookie) => cookie.startsWith(`${name}=`));
  return value ? value.split(';', 1)[0].slice(name.length + 1) : '';
};

const assertSecureSessionCookie = (cookies, name) => {
  const cookie = cookies.find((entry) => entry.startsWith(`${name}=`));
  assert.ok(cookie, `${name} cookie should be present`);
  assert.match(cookie, /;\s*HttpOnly/i, `${name} cookie should be HttpOnly`);
  assert.match(cookie, /;\s*Secure/i, `${name} cookie should be Secure in production`);
  assert.match(cookie, /;\s*SameSite=Strict/i, `${name} cookie should use SameSite=Strict`);
  assert.doesNotMatch(cookie, /;\s*Max-Age=/i, `${name} cookie should be session-scoped when Remember Me is off`);
};

const postJson = async (pathName, body, cookie = '') => {
  const response = await fetch(`${apiBase}${pathName}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(cookie ? { Cookie: cookie } : {})
    },
    body: JSON.stringify(body)
  });
  const text = await response.text();
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    data = { message: text };
  }
  return { status: response.status, headers: response.headers, data };
};

const removeTestUser = async () => {
  const ids = [testUserId, legacyTestUserId].filter(Boolean);
  if (!ids.length) return;
  await mongoose.connect(testMongoUri);
  await User.deleteMany({ _id: { $in: ids } });
  await mongoose.disconnect();
  testUserId = null;
  legacyTestUserId = null;
};

const readStoredRefreshToken = async (userId = testUserId) => {
  await mongoose.connect(testMongoUri);
  try {
    const user = await User.findById(userId).select('+refreshToken');
    return user?.refreshToken || '';
  } finally {
    await mongoose.disconnect();
  }
};

const run = async () => {
  console.log('INTERVIEWACE AI - PRODUCTION AUTH SECURITY CHECKS');
  console.log(`API: ${apiBase}`);
  console.log(`Database: ${databaseName}`);

  try {
    await mongoose.connect(testMongoUri);
    const user = await User.create({
      name: 'Production Auth Test',
      email: testEmail,
      password: testPassword,
      emailVerified: true,
      policiesAcceptedAt: new Date(),
      acceptedPolicyVersion: 'test-v1'
    });
    testUserId = user._id;

    const legacyUser = await User.create({
      name: 'Legacy Production Auth Test',
      email: legacyTestEmail,
      password: testPassword,
      emailVerified: true,
      policiesAcceptedAt: new Date(),
      acceptedPolicyVersion: 'test-v1'
    });
    legacyTestUserId = legacyUser._id;
    const legacyRefreshToken = jwt.sign(
      { id: legacyUser._id, remember: false, sv: 0 },
      getRefreshSecret(),
      { expiresIn: '7d' }
    );
    legacyUser.refreshToken = legacyRefreshToken;
    await legacyUser.save();
    await mongoose.disconnect();

    const login = await postJson('/auth/login', {
      email: testEmail,
      password: testPassword,
      remember: false
    });
    assert.equal(login.status, 200, 'Production login should succeed for the seeded verified test user.');
    assert.equal(login.data.user?.email, testEmail, 'Login should return the authenticated user.');
    assert.equal(Object.hasOwn(login.data, 'token'), false, 'Production login must not include a token in JSON.');
    assert.equal(Object.hasOwn(login.data, 'accessToken'), false, 'Production login must not include an access token in JSON.');
    console.log('  PASS: production login keeps bearer credentials out of JSON');

    const loginCookies = responseCookies(login.headers);
    assertSecureSessionCookie(loginCookies, 'token');
    assertSecureSessionCookie(loginCookies, 'refreshToken');
    const accessToken = cookieValue(loginCookies, 'token');
    const originalRefreshToken = cookieValue(loginCookies, 'refreshToken');
    assert.ok(accessToken && originalRefreshToken, 'Login should issue access and refresh cookies.');
    assert.equal(
      await readStoredRefreshToken(),
      createHash('sha256').update(originalRefreshToken).digest('hex'),
      'Database should store a hash of the refresh token, not the credential itself.'
    );
    console.log('  PASS: login cookies are Secure, HttpOnly, SameSite=Strict, and session-scoped');
    console.log('  PASS: database stores a hash rather than the raw refresh token');

    const refreshAttempts = await Promise.all([1, 2].map(() =>
      postJson('/auth/refresh', {}, `refreshToken=${originalRefreshToken}`)
    ));
    const refresh = refreshAttempts.find((result) => result.status === 200) || refreshAttempts[0];
    const rejectedConcurrentRefresh = refreshAttempts.find((result) => result.status !== 200);
    assert.equal(refreshAttempts.filter((result) => result.status === 200).length, 1, 'Only one simultaneous refresh should spend a refresh token.');
    assert.equal(rejectedConcurrentRefresh?.status, 401, 'Concurrent refresh using the spent token should be rejected.');
    assert.equal(refresh.status, 200, 'Refresh should succeed with the valid HttpOnly refresh cookie.');
    assert.equal(Object.hasOwn(refresh.data, 'token'), false, 'Production refresh must not include a token in JSON.');
    assert.equal(Object.hasOwn(refresh.data, 'accessToken'), false, 'Production refresh must not include an access token in JSON.');
    const refreshCookies = responseCookies(refresh.headers);
    assertSecureSessionCookie(refreshCookies, 'token');
    assertSecureSessionCookie(refreshCookies, 'refreshToken');
    const newAccessToken = cookieValue(refreshCookies, 'token');
    const newRefreshToken = cookieValue(refreshCookies, 'refreshToken');
    assert.ok(newAccessToken && newRefreshToken, 'Refresh should issue replacement cookies.');
    assert.notEqual(newRefreshToken, originalRefreshToken, 'Refresh rotation must create a distinct refresh token.');
    assert.equal(
      await readStoredRefreshToken(),
      createHash('sha256').update(newRefreshToken).digest('hex'),
      'Database should store the rotated refresh token as a hash.'
    );
    console.log('  PASS: production refresh rotates both cookies without returning tokens in JSON');

    const replay = await postJson('/auth/refresh', {}, `refreshToken=${originalRefreshToken}`);
    assert.equal(replay.status, 401, 'A refresh token replaced during rotation must not be reusable.');
    assert.equal(replay.data.code, 'REVOKED_REFRESH_TOKEN', 'Replayed refresh token should be identified as revoked.');
    console.log('  PASS: replay of the replaced refresh token is rejected');

    const expiredLogoutAccessToken = jwt.sign({
      id: testUserId,
      sv: 0,
      exp: Math.floor(Date.now() / 1000) - 1
    }, getJwtSecret());
    const logout = await postJson(
      '/auth/logout',
      {},
      `token=${expiredLogoutAccessToken}; refreshToken=${newRefreshToken}`
    );
    assert.equal(logout.status, 200, 'Logout should succeed with an expired access cookie and valid refresh cookie.');
    const logoutCookies = responseCookies(logout.headers);
    assert.ok(logoutCookies.some((cookie) => cookie.startsWith('refreshToken=;')), 'Logout should clear the refresh cookie.');
    const refreshAfterLogout = await postJson('/auth/refresh', {}, `refreshToken=${newRefreshToken}`);
    assert.equal(refreshAfterLogout.status, 401, 'Logout should revoke refresh tokens.');
    console.log('  PASS: logout clears and revokes the session');

    const resetRequest = await postJson('/auth/forgot-password', { email: testEmail });
    const unknownResetRequest = await postJson('/auth/forgot-password', { email: `unknown.${Date.now()}@example.com` });
    assert.equal(resetRequest.status, 503, 'Password reset should fail honestly when email delivery is not configured.');
    assert.equal(resetRequest.data.code, 'EMAIL_DELIVERY_UNAVAILABLE');
    assert.equal(unknownResetRequest.status, resetRequest.status, 'Reset response should be address-independent when email delivery is unconfigured.');
    assert.equal(unknownResetRequest.data.code, resetRequest.data.code, 'Unknown addresses should receive the same provider-configuration response.');
    console.log('  PASS: password reset fails closed without revealing whether the address exists');

    const signupForExistingAddress = await postJson('/auth/signup', {
      name: 'Existing Auth Test',
      email: testEmail,
      password: testPassword,
      confirmPassword: testPassword,
      termsAccepted: true
    });
    const signupForUnknownAddress = await postJson('/auth/signup', {
      name: 'New Auth Test',
      email: `new.${Date.now()}@example.com`,
      password: testPassword,
      confirmPassword: testPassword,
      termsAccepted: true
    });
    assert.equal(signupForExistingAddress.status, 503, 'Signup should fail closed before checking duplicate addresses when email delivery is unconfigured.');
    assert.equal(signupForUnknownAddress.status, signupForExistingAddress.status);
    assert.equal(signupForUnknownAddress.data.code, signupForExistingAddress.data.code);
    console.log('  PASS: unavailable signup email delivery does not reveal account existence');

    const legacyRefresh = await postJson(
      '/auth/refresh',
      {},
      `refreshToken=${legacyRefreshToken}`
    );
    assert.equal(legacyRefresh.status, 200, 'A legacy session with a raw stored refresh token should remain usable once.');
    const upgradedRefreshToken = cookieValue(responseCookies(legacyRefresh.headers), 'refreshToken');
    assert.ok(upgradedRefreshToken, 'Legacy refresh should issue a replacement refresh token.');
    assert.equal(
      await readStoredRefreshToken(legacyTestUserId),
      createHash('sha256').update(upgradedRefreshToken).digest('hex'),
      'Legacy session should upgrade to hashed storage on refresh.'
    );
    const legacyReplay = await postJson('/auth/refresh', {}, `refreshToken=${legacyRefreshToken}`);
    assert.equal(legacyReplay.status, 401, 'The legacy raw refresh token should be revoked after it is upgraded.');
    console.log('  PASS: legacy raw refresh tokens upgrade to hashed storage and cannot be replayed');

    console.log('RESULT: all production auth security checks passed');
  } finally {
    await removeTestUser();
  }
};

run().catch(async (error) => {
  console.error('Production auth checks failed:', error.message);
  try {
    await removeTestUser();
  } catch (cleanupError) {
    console.error('Could not remove the isolated test user:', cleanupError.message);
  }
  process.exitCode = 1;
});
