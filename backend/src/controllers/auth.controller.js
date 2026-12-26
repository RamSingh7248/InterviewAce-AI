import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import User from '../models/User.js';
import { 
  sendAuthResponse, 
  clearAuthCookie, 
  verifyRefreshToken, 
  verifyAccessToken,
  generateAccessToken, 
  generateRefreshToken, 
  hashRefreshToken,
  getCookieOptions 
} from '../utils/token.js';
import {
  getClientOrigin,
  isEmailDeliveryConfigured,
  sendTransactionalEmail
} from '../services/email.service.js';

const createEmailToken = () => {
  const token = crypto.randomBytes(32).toString('hex');
  return {
    token,
    hash: crypto.createHash('sha256').update(token).digest('hex')
  };
};

const buildAuthLink = (req, path) => `${getClientOrigin(req)}${path}`;
const getRequestBody = (req) => (
  req.body && typeof req.body === 'object' && !Array.isArray(req.body)
    ? req.body
    : {}
);

const MAX_NAME_LENGTH = 60;
const MAX_EMAIL_LENGTH = 254;
const MAX_BCRYPT_PASSWORD_BYTES = 72;
const DUMMY_PASSWORD_HASH = bcrypt.hashSync(crypto.randomBytes(32).toString('hex'), 10);

const sendVerificationEmail = (user, verificationUrl) => sendTransactionalEmail({
  to: user.email,
  subject: 'Verify your InterviewAce AI email',
  text: `Confirm your InterviewAce AI email address: ${verificationUrl}\nThis link expires in 24 hours.`,
  html: `<p>Confirm your InterviewAce AI email address to finish creating your account.</p><p><a href="${verificationUrl}">Verify email</a></p><p>This link expires in 24 hours.</p>`
});

const sendPasswordResetEmail = (user, resetUrl) => sendTransactionalEmail({
  to: user.email,
  subject: 'Reset your InterviewAce AI password',
  text: `Reset your InterviewAce AI password: ${resetUrl}\nThis link expires in 1 hour.`,
  html: `<p>Use the link below to reset your InterviewAce AI password.</p><p><a href="${resetUrl}">Reset password</a></p><p>This link expires in 1 hour.</p>`
});

/**
 * Validate password strength:
 * Minimum 8 characters, at least one letter and at least one number
 */
export const isPasswordStrong = (password) => {
  if (!password || typeof password !== 'string') return false;
  if (password.length < 8) return false;
  // bcrypt only considers the first 72 UTF-8 bytes; reject longer new passwords
  // so users do not believe trailing characters are protecting their account.
  if (Buffer.byteLength(password, 'utf8') > MAX_BCRYPT_PASSWORD_BYTES) return false;
  const hasLetter = /[A-Za-z]/.test(password);
  const hasNumber = /\d/.test(password);
  return hasLetter && hasNumber;
};

/**
 * Register a new user
 * POST /api/auth/signup
 */
export const signup = async (req, res, next) => {
  try {
    const body = getRequestBody(req);
    const nameValue = body.name || body.fullName;
    const name = typeof nameValue === 'string' ? nameValue : '';
    const { email, password, confirmPassword } = body;

    // 1. Validation
    if (!name || !name.trim()) {
      return res.status(400).json({
        status: 'error',
        message: 'Name is required'
      });
    }

    if (name.trim().length < 2) {
      return res.status(400).json({
        status: 'error',
        message: 'Name must be at least 2 characters long'
      });
    }

    if (name.trim().length > MAX_NAME_LENGTH) {
      return res.status(400).json({
        status: 'error',
        field: 'name',
        message: `Name cannot exceed ${MAX_NAME_LENGTH} characters`
      });
    }

    if (typeof email !== 'string' || !email.trim()) {
      return res.status(400).json({
        status: 'error',
        message: 'Email address is required'
      });
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email.trim())) {
      return res.status(400).json({
        status: 'error',
        message: 'Please provide a valid email address'
      });
    }

    if (email.trim().length > MAX_EMAIL_LENGTH) {
      return res.status(400).json({
        status: 'error',
        field: 'email',
        message: `Email address cannot exceed ${MAX_EMAIL_LENGTH} characters`
      });
    }

    if (!isPasswordStrong(password)) {
      return res.status(400).json({
        status: 'error',
        message: 'Password must be at least 8 characters, no more than 72 UTF-8 bytes, and contain at least one letter and one number'
      });
    }

    if (confirmPassword !== undefined && password !== confirmPassword) {
      return res.status(400).json({
        status: 'error',
        message: 'Passwords do not match'
      });
    }

    // 3. Ensure terms are accepted (frontend sends termsAccepted flag)
    if (body.termsAccepted !== true) {
      return res.status(400).json({
        status: 'error',
        field: 'terms',
        message: 'You must accept the terms & conditions to register'
      });
    }

    // Draft policy outlines must never be treated as a production legal agreement.
    const configuredPolicyVersion = typeof process.env.AUTH_POLICY_VERSION === 'string'
      ? process.env.AUTH_POLICY_VERSION.trim()
      : '';
    const isApprovedPolicyVersion = Boolean(configuredPolicyVersion)
      && !/^(draft|replace-with-approved)/i.test(configuredPolicyVersion);

    if (
      process.env.NODE_ENV === 'production'
      && (process.env.AUTH_POLICIES_PUBLISHED !== 'true' || !isApprovedPolicyVersion)
    ) {
      return res.status(503).json({
        status: 'error',
        code: 'POLICIES_NOT_PUBLISHED',
        message: 'Account registration is temporarily unavailable while the Terms of Service and Privacy Policy are being finalized.'
      });
    }

    if (process.env.NODE_ENV === 'production' && !isEmailDeliveryConfigured()) {
      return res.status(503).json({
        status: 'error',
        code: 'EMAIL_DELIVERY_UNAVAILABLE',
        message: 'Email verification is temporarily unavailable. Please try again later.'
      });
    }

    // 2. Check for existing user (clear 400 error, not generic 500)
    const normalizedEmail = email.trim().toLowerCase();
    const existingUser = await User.findOne({ email: normalizedEmail });

    if (existingUser) {
      return res.status(400).json({
        status: 'error',
        field: 'email',
        message: 'An account with this email address already exists'
      });
    }


    const { token: verificationToken, hash: verificationTokenHash } = createEmailToken();
    const verificationUrl = buildAuthLink(req, `/verify-email/${verificationToken}`);

    // Do not create an authenticated account until its email address is verified.
    let user;
    try {
      user = await User.create({
        name: name.trim(),
        email: normalizedEmail,
        password,
        policiesAcceptedAt: new Date(),
        acceptedPolicyVersion: isApprovedPolicyVersion ? configuredPolicyVersion : 'local-draft',
        onboardingCompleted: false,
        emailVerified: false,
        emailVerificationTokenHash: verificationTokenHash,
        emailVerificationTokenExpires: new Date(Date.now() + 24 * 60 * 60 * 1000)
      });
    } catch (createError) {
      if (createError?.code === 11000 && createError.keyPattern?.email) {
        return res.status(400).json({
          status: 'error',
          field: 'email',
          message: 'An account with this email address already exists'
        });
      }
      throw createError;
    }

    try {
      const delivery = await sendVerificationEmail(user, verificationUrl);
      if (delivery.delivered) {
        return res.status(201).json({
          status: 'success',
          emailVerificationRequired: true,
          message: 'Account created. Check your email to verify your address before signing in.'
        });
      }

      if (process.env.NODE_ENV !== 'production') {
        return res.status(201).json({
          status: 'success',
          emailVerificationRequired: true,
          message: 'Account created. Verify your email to continue.',
          verificationUrl
        });
      }
    } catch (deliveryError) {
      if (process.env.NODE_ENV !== 'production') {
        return res.status(201).json({
          status: 'success',
          emailVerificationRequired: true,
          message: 'Email delivery is unavailable in local development. Use this one-time link to verify the account.',
          verificationUrl
        });
      }
      console.warn('[AUTH] Verification email could not be delivered:', deliveryError.message);
    }

    user.emailVerificationTokenHash = '';
    user.emailVerificationTokenExpires = undefined;
    await user.save();
    return res.status(503).json({
      status: 'error',
      code: 'EMAIL_DELIVERY_FAILED',
      message: 'Your account was created, but the verification email could not be sent. Please request a new link.'
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Verify a newly registered email address
 * POST /api/auth/verify-email
 */
export const verifyEmail = async (req, res, next) => {
  try {
    const token = typeof req.body?.token === 'string' ? req.body.token.trim() : '';
    if (!token || token.length > 256) {
      return res.status(400).json({ status: 'error', message: 'A valid verification token is required.' });
    }

    const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
    const user = await User.findOne({
      emailVerificationTokenHash: tokenHash,
      emailVerificationTokenExpires: { $gt: Date.now() }
    });

    if (!user) {
      return res.status(400).json({
        status: 'error',
        code: 'INVALID_VERIFICATION_TOKEN',
        message: 'This verification link is invalid or has expired. Request a new link and try again.'
      });
    }

    user.emailVerified = true;
    user.emailVerificationTokenHash = '';
    user.emailVerificationTokenExpires = undefined;
    await user.save();

    return await sendAuthResponse(user, 200, res);
  } catch (error) {
    next(error);
  }
};

/**
 * Resend an email verification link without revealing whether an address exists
 * POST /api/auth/resend-verification
 */
export const resendVerificationEmail = async (req, res, next) => {
  try {
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ status: 'error', field: 'email', message: 'Please provide a valid email address.' });
    }

    if (process.env.NODE_ENV === 'production' && !isEmailDeliveryConfigured()) {
      return res.status(503).json({
        status: 'error',
        code: 'EMAIL_DELIVERY_UNAVAILABLE',
        message: 'Email delivery is temporarily unavailable. Please try again later.'
      });
    }

    const user = await User.findOne({ email });
    const genericMessage = 'If an unverified account exists for this address, a verification link has been sent.';
    if (!user || user.emailVerified) {
      return res.status(200).json({ status: 'success', message: genericMessage });
    }

    const { token, hash } = createEmailToken();
    const verificationUrl = buildAuthLink(req, `/verify-email/${token}`);
    user.emailVerificationTokenHash = hash;
    user.emailVerificationTokenExpires = new Date(Date.now() + 24 * 60 * 60 * 1000);
    await user.save();

    try {
      const delivery = await sendVerificationEmail(user, verificationUrl);
      if (delivery.delivered) {
        return res.status(200).json({ status: 'success', message: genericMessage });
      }

      if (process.env.NODE_ENV !== 'production') {
        return res.status(200).json({ status: 'success', message: genericMessage, verificationUrl });
      }
    } catch (deliveryError) {
      console.warn('[AUTH] Verification email delivery failed:', deliveryError.message);
      if (process.env.NODE_ENV !== 'production') {
        return res.status(200).json({ status: 'success', message: genericMessage, verificationUrl });
      }
    }

    // Keep response content identical for known and unknown addresses when the
    // mail provider is having trouble. A fresh request can issue another token.
    user.emailVerificationTokenHash = '';
    user.emailVerificationTokenExpires = undefined;
    await user.save();
    return res.status(200).json({ status: 'success', message: genericMessage });
  } catch (error) {
    next(error);
  }
};

/**
 * Log in an existing user
 * POST /api/auth/login
 */
export const login = async (req, res, next) => {
  try {
    const body = getRequestBody(req);
    const { email, password } = body;
    const remember = body.remember === undefined ? true : body.remember;

    if (!email || !String(email).trim() || !password || typeof password !== 'string') {
      return res.status(400).json({
        status: 'error',
        message: 'Please provide both email and password'
      });
    }
    if (Buffer.byteLength(password, 'utf8') > 1024) {
      return res.status(400).json({
        status: 'error',
        field: 'password',
        message: 'Password input is too long'
      });
    }
    if (typeof remember !== 'boolean') {
      return res.status(400).json({
        status: 'error',
        field: 'remember',
        message: 'Remember me must be true or false'
      });
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(normalizedEmail)) {
      return res.status(400).json({
        status: 'error',
        field: 'email',
        message: 'Please provide a valid email address'
      });
    }
    if (normalizedEmail.length > MAX_EMAIL_LENGTH) {
      return res.status(400).json({
        status: 'error',
        field: 'email',
        message: `Email address cannot exceed ${MAX_EMAIL_LENGTH} characters`
      });
    }

    // Query user with password hash explicitly selected
    const user = await User.findOne({ email: normalizedEmail }).select('+password');

    // Generic error message for both non-existent user and wrong password to prevent user enumeration
    if (!user) {
      // Match the password-hash work performed for an existing account so a
      // missing address is harder to distinguish by response timing.
      await bcrypt.compare(password, DUMMY_PASSWORD_HASH);
      return res.status(401).json({
        status: 'error',
        message: 'Invalid email or password'
      });
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({
        status: 'error',
        message: 'Invalid email or password'
      });
    }

    if (!user.emailVerified) {
      return res.status(403).json({
        status: 'error',
        code: 'EMAIL_NOT_VERIFIED',
        message: 'Verify your email address before signing in.'
      });
    }

    if (user.status && user.status !== 'active') {
      return res.status(403).json({
        status: 'error',
        message: 'Your account is currently inactive. Please contact support.'
      });
    }

    return await sendAuthResponse(user, 200, res, { remember: remember !== false });
  } catch (error) {
    next(error);
  }
};

/**
 * Check whether browser holds an auth cookie without emitting 401 console errors
 * GET /api/auth/session
 */
export const getSessionStatus = (req, res) => {
  const hasSession = Boolean(
    req.cookies?.refreshToken || req.cookies?.token || req.cookies?.accessToken
  );
  return res.status(200).json({
    status: 'success',
    hasSession
  });
};

/**
 * Silent Refresh Access Token
 * POST /api/auth/refresh
 */
export const refreshSession = async (req, res, next) => {
  try {
    const refreshToken = req.cookies?.refreshToken || req.body?.refreshToken;

    if (!refreshToken) {
      return res.status(401).json({
        status: 'error',
        code: 'NO_REFRESH_TOKEN',
        message: 'No refresh token provided. Please log in.'
      });
    }

    let decoded;
    try {
      decoded = verifyRefreshToken(refreshToken);
    } catch (err) {
      clearAuthCookie(res);
      return res.status(401).json({
        status: 'error',
        code: 'INVALID_REFRESH_TOKEN',
        message: 'Session has expired or is invalid. Please log in again.'
      });
    }

    const user = await User.findById(decoded.id).select('+refreshToken +sessionVersion');
    if (!user) {
      clearAuthCookie(res);
      return res.status(401).json({
        status: 'error',
        code: 'USER_NOT_FOUND',
        message: 'User account not found.'
      });
    }

    // Verify stored refresh token is active and matches
    const refreshTokenHash = hashRefreshToken(refreshToken);
    const storedTokenMatches = user.refreshToken === refreshTokenHash || user.refreshToken === refreshToken;
    if (!user.refreshToken || !storedTokenMatches) {
      clearAuthCookie(res);
      return res.status(401).json({
        status: 'error',
        code: 'REVOKED_REFRESH_TOKEN',
        message: 'Refresh token has been revoked or logged out. Please log in again.'
      });
    }

    if ((decoded.sv || 0) !== (user.sessionVersion || 0)) {
      clearAuthCookie(res);
      return res.status(401).json({
        status: 'error',
        code: 'REVOKED_REFRESH_TOKEN',
        message: 'Refresh token has been revoked. Please log in again.'
      });
    }

    // Rotate tokens
    const remember = decoded.remember !== false;
    const sessionVersion = user.sessionVersion || 0;
    const newAccessToken = generateAccessToken(user._id, sessionVersion);
    const newRefreshToken = generateRefreshToken(user._id, remember, sessionVersion);

    // Atomically compare-and-rotate so concurrent refresh requests cannot both
    // spend the same refresh token. Missing sessionVersion matches legacy users.
    const sessionVersionFilter = sessionVersion === 0
      ? { $or: [{ sessionVersion: 0 }, { sessionVersion: { $exists: false } }] }
      : { sessionVersion };
    const rotatedUser = await User.findOneAndUpdate(
      {
        _id: user._id,
        refreshToken: user.refreshToken,
        ...sessionVersionFilter
      },
      { $set: { refreshToken: hashRefreshToken(newRefreshToken) } },
      { returnDocument: 'after' }
    ).select('+sessionVersion');

    if (!rotatedUser) {
      clearAuthCookie(res);
      return res.status(401).json({
        status: 'error',
        code: 'REVOKED_REFRESH_TOKEN',
        message: 'Refresh token has already been rotated or revoked. Please log in again.'
      });
    }

    res.cookie('token', newAccessToken, getCookieOptions(false, remember));
    res.cookie('refreshToken', newRefreshToken, getCookieOptions(true, remember));

    const response = {
      status: 'success',
      user: rotatedUser
    };
    if (process.env.NODE_ENV !== 'production') {
      response.token = newAccessToken;
      response.accessToken = newAccessToken;
    }
    return res.status(200).json(response);
  } catch (error) {
    next(error);
  }
};

/**
 * Log out current user (clear both cookies and invalidate token)
 * POST /api/auth/logout
 */
export const logout = async (req, res, next) => {
  try {
    const refreshToken = req.cookies?.refreshToken;
    const authorization = req.headers.authorization || '';
    const bearerToken = authorization.startsWith('Bearer ')
      ? authorization.slice('Bearer '.length)
      : '';
    const accessToken = bearerToken || req.cookies?.accessToken || req.cookies?.token;

    let claims = null;
    let presentedRefreshToken = false;

    if (refreshToken) {
      try {
        claims = verifyRefreshToken(refreshToken);
        presentedRefreshToken = true;
      } catch {
        claims = null;
      }
    }

    if (!claims && accessToken) {
      try {
        claims = verifyAccessToken(accessToken);
      } catch {
        claims = null;
      }
    }

    if (claims?.id) {
      const user = await User.findById(claims.id).select('+refreshToken +sessionVersion');
      if (user) {
        const currentVersion = user.sessionVersion || 0;
        const tokenVersion = claims.sv || 0;
        const refreshMatches = !presentedRefreshToken
          || user.refreshToken === hashRefreshToken(refreshToken)
          || user.refreshToken === refreshToken;

        if (tokenVersion === currentVersion && refreshMatches) {
          const versionFilter = currentVersion === 0
            ? { $or: [{ sessionVersion: 0 }, { sessionVersion: { $exists: false } }] }
            : { sessionVersion: currentVersion };

          // Match the session generation atomically. This also revokes a token
          // that rotated concurrently after the presented refresh was checked.
          await User.findOneAndUpdate(
            { _id: user._id, ...versionFilter },
            {
              $set: { refreshToken: '' },
              $inc: { sessionVersion: 1 }
            }
          );
        }
      }
    }

    clearAuthCookie(res);

    return res.status(200).json({
      status: 'success',
      message: 'Logged out successfully'
    });
  } catch (error) {
    clearAuthCookie(res);
    next(error);
  }
};

/**
 * Request Password Reset Token
 * POST /api/auth/forgot-password
 */
export const forgotPassword = async (req, res, next) => {
  try {
    const { email } = getRequestBody(req);

    if (typeof email !== 'string' || !email.trim()) {
      return res.status(400).json({
        status: 'error',
        field: 'email',
        message: 'Please provide an email address'
      });
    }

    const normalizedEmail = email.trim().toLowerCase();
    if (normalizedEmail.length > MAX_EMAIL_LENGTH || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      return res.status(400).json({
        status: 'error',
        field: 'email',
        message: 'Please provide a valid email address'
      });
    }

    if (process.env.NODE_ENV === 'production' && !isEmailDeliveryConfigured()) {
      return res.status(503).json({
        status: 'error',
        code: 'EMAIL_DELIVERY_UNAVAILABLE',
        message: 'Password reset email delivery is temporarily unavailable. Please try again later.'
      });
    }

    const user = await User.findOne({ email: normalizedEmail });
    const genericMessage = 'If an account exists with that email address, password reset instructions have been sent.';

    // For security: return identical generic message even if email is not found
    if (!user) {
      return res.status(200).json({
        status: 'success',
        message: genericMessage
      });
    }

    const { token: resetToken, hash: hashedToken } = createEmailToken();

    user.passwordResetToken = hashedToken;
    user.passwordResetExpires = new Date(Date.now() + 60 * 60 * 1000); // 1 hour validity
    await user.save();

    const resetUrl = buildAuthLink(req, `/reset-password/${resetToken}`);

    try {
      const delivery = await sendPasswordResetEmail(user, resetUrl);
      if (delivery.delivered) {
        return res.status(200).json({ status: 'success', message: genericMessage });
      }

      if (process.env.NODE_ENV !== 'production') {
        return res.status(200).json({
          status: 'success',
          message: genericMessage,
          resetToken,
          resetUrl
        });
      }
    } catch (deliveryError) {
      console.warn('[AUTH] Password reset email delivery failed:', deliveryError.message);
      if (process.env.NODE_ENV !== 'production') {
        return res.status(200).json({
          status: 'success',
          message: genericMessage,
          resetToken,
          resetUrl
        });
      }
    }

    user.passwordResetToken = '';
    user.passwordResetExpires = undefined;
    await user.save();
    return res.status(200).json({ status: 'success', message: genericMessage });
  } catch (error) {
    next(error);
  }
};

/**
 * Reset Password using Token
 * POST /api/auth/reset-password/:token
 */
export const resetPassword = async (req, res, next) => {
  try {
    const { token } = req.params;
    const { password, confirmPassword } = getRequestBody(req);

    if (!token || typeof token !== 'string' || !token.trim() || token.length > 256) {
      return res.status(400).json({
        status: 'error',
        message: 'A valid reset token is required'
      });
    }

    if (!isPasswordStrong(password)) {
      return res.status(400).json({
        status: 'error',
        field: 'password',
        message: 'Password must be at least 8 characters, no more than 72 UTF-8 bytes, and contain at least one letter and one number'
      });
    }

    if (confirmPassword !== undefined && password !== confirmPassword) {
      return res.status(400).json({
        status: 'error',
        field: 'confirmPassword',
        message: 'Passwords do not match'
      });
    }

    const hashedToken = crypto.createHash('sha256').update(token.trim()).digest('hex');

    const user = await User.findOne({
      passwordResetToken: hashedToken,
      passwordResetExpires: { $gt: Date.now() }
    }).select('+password');

    if (!user) {
      return res.status(400).json({
        status: 'error',
        message: 'Password reset token is invalid or has expired. Please request a new link.'
      });
    }

    user.password = password;
    user.passwordResetToken = '';
    user.passwordResetExpires = undefined;
    user.refreshToken = '';
    user.sessionVersion = (user.sessionVersion || 0) + 1;
    await user.save();

    clearAuthCookie(res);

    return res.status(200).json({
      status: 'success',
      message: 'Password has been reset successfully. You can now sign in with your new password.'
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Change Password (Authenticated)
 * POST /api/auth/change-password
 */
export const changePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword, confirmPassword } = getRequestBody(req);

    if (typeof currentPassword !== 'string' || !currentPassword) {
      return res.status(400).json({
        status: 'error',
        message: 'Please provide your current password'
      });
    }

    if (!isPasswordStrong(newPassword)) {
      return res.status(400).json({
        status: 'error',
        message: 'New password must be at least 8 characters, no more than 72 UTF-8 bytes, and contain at least one letter and one number'
      });
    }

    if (confirmPassword !== undefined && newPassword !== confirmPassword) {
      return res.status(400).json({
        status: 'error',
        message: 'New password and confirmation do not match'
      });
    }

    const user = await User.findById(req.user._id).select('+password');
    if (!user) {
      return res.status(404).json({
        status: 'error',
        message: 'User account not found'
      });
    }

    const isMatch = await user.comparePassword(currentPassword);
    if (!isMatch) {
      return res.status(400).json({
        status: 'error',
        message: 'Current password is incorrect'
      });
    }

    user.password = newPassword;
    user.sessionVersion = (user.sessionVersion || 0) + 1;
    await user.save();

    return await sendAuthResponse(user, 200, res);
  } catch (error) {
    next(error);
  }
};

/**
 * Get current authenticated user profile
 * GET /api/auth/me
 */
export const getMe = (req, res) => {
  return res.status(200).json({
    status: 'success',
    user: req.user
  });
};

/**
 * First-Time Onboarding
 * POST /api/auth/onboarding
 */
export const completeOnboarding = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({
        status: 'error',
        message: 'User not found'
      });
    }

    const { targetRole, experienceLevel, preferredCategories, preferredDifficulty } = getRequestBody(req);

    if (!user.preferences) user.preferences = {};

    if (targetRole) user.preferences.targetRole = String(targetRole).trim();
    if (preferredDifficulty && ['Easy', 'Medium', 'Hard'].includes(preferredDifficulty)) {
      user.preferences.preferredDifficulty = preferredDifficulty;
    }
    if (Array.isArray(preferredCategories)) {
      user.preferences.preferredCategories = preferredCategories.slice(0, 10);
    }
    user.onboardingCompleted = true;
    await user.save();

    return res.status(200).json({
      status: 'success',
      message: 'Onboarding completed successfully',
      user
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Update authenticated user profile
 * PATCH /api/auth/profile
 */
export const updateProfile = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);

    if (!user) {
      return res.status(404).json({
        status: 'error',
        message: 'User account not found'
      });
    }

    const {
      name,
      phoneNumber,
      college,
      graduationYear,
      avatarUrl,
      resumeSkillsText,
      preferences = {},
      notificationSettings,
      privacySettings
    } = getRequestBody(req);

    // Optional profile photo URL or bounded raster image data URL (never SVG / javascript:)
    if (avatarUrl !== undefined) {
      const trimmedAvatar = String(avatarUrl || '').trim();
      if (!trimmedAvatar) {
        user.avatarUrl = '';
      } else if (trimmedAvatar.length > 200000) {
        return res.status(400).json({
          status: 'error',
          message: 'Profile photo exceeds the maximum supported size (approx. 150 KB).'
        });
      } else {
        const isRasterDataUrl = /^data:image\/(png|jpeg|jpg|webp);base64,[A-Za-z0-9+/=]+$/.test(trimmedAvatar);
        let isSafeHttp = false;
        if (!isRasterDataUrl) {
          try {
            const parsed = new URL(trimmedAvatar);
            isSafeHttp = parsed.protocol === 'https:' || parsed.protocol === 'http:';
          } catch {
            isSafeHttp = false;
          }
        }
        if (!isRasterDataUrl && !isSafeHttp) {
          return res.status(400).json({
            status: 'error',
            message: 'Profile photo must be an https:// image URL or a PNG/JPEG/WebP upload.'
          });
        }
        user.avatarUrl = trimmedAvatar;
      }
    }

    // Optional notification settings (explicit boolean allowlist)
    if (notificationSettings && typeof notificationSettings === 'object') {
      if (!user.notificationSettings) user.notificationSettings = {};
      for (const key of ['emailUpdates', 'studyReminders', 'weeklyDigest', 'communityReplies']) {
        if (typeof notificationSettings[key] === 'boolean') {
          user.notificationSettings[key] = notificationSettings[key];
        }
      }
    }

    // Optional privacy settings (explicit boolean allowlist)
    if (privacySettings && typeof privacySettings === 'object') {
      if (!user.privacySettings) user.privacySettings = {};
      for (const key of ['showOnLeaderboard', 'publicProfile', 'showCollege']) {
        if (typeof privacySettings[key] === 'boolean') {
          user.privacySettings[key] = privacySettings[key];
        }
      }
    }

    // Optional resume skills / project text for interview personalization
    if (resumeSkillsText !== undefined) {
      user.resumeSkillsText = String(resumeSkillsText).trim().slice(0, 10000);
    }

    // Validate and update name if provided
    if (name !== undefined) {
      const trimmedName = String(name).trim();
      if (!trimmedName || trimmedName.length < 2) {
        return res.status(400).json({
          status: 'error',
          message: 'Full Name must be at least 2 characters long'
        });
      }
      if (trimmedName.length > 60) {
        return res.status(400).json({
          status: 'error',
          message: 'Full Name cannot exceed 60 characters'
        });
      }
      user.name = trimmedName;
    }

    // Optional phone number
    if (phoneNumber !== undefined) {
      user.phoneNumber = String(phoneNumber).trim().slice(0, 25);
    }

    // Optional college / university
    if (college !== undefined) {
      user.college = String(college).trim().slice(0, 120);
    }

    // Optional graduation year
    if (graduationYear !== undefined) {
      const trimmedYear = String(graduationYear).trim();
      if (trimmedYear && !/^\d{4}$/.test(trimmedYear)) {
        return res.status(400).json({
          status: 'error',
          message: 'Please provide a valid 4-digit graduation year'
        });
      }
      user.graduationYear = trimmedYear;
    }

    // Update career preferences
    if (preferences && typeof preferences === 'object') {
      if (preferences.targetRole !== undefined) {
        user.preferences.targetRole = String(preferences.targetRole).trim().slice(0, 80) || 'Software Engineer';
      }

      if (preferences.preferredDifficulty !== undefined) {
        if (['Easy', 'Medium', 'Hard'].includes(preferences.preferredDifficulty)) {
          user.preferences.preferredDifficulty = preferences.preferredDifficulty;
        }
      }

      if (Array.isArray(preferences.preferredCategories)) {
        user.preferences.preferredCategories = preferences.preferredCategories
          .map(c => String(c).trim())
          .filter(Boolean)
          .slice(0, 15);
      }

      if (preferences.preferredQuestionCount !== undefined) {
        const count = parseInt(preferences.preferredQuestionCount, 10);
        if (!isNaN(count) && count >= 1 && count <= 10) {
          user.preferences.preferredQuestionCount = count;
        }
      }
    }

    await user.save();

    return res.status(200).json({
      status: 'success',
      message: 'Profile updated successfully',
      user
    });
  } catch (error) {
    next(error);
  }
};
