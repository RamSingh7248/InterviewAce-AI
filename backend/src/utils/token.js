import { createHash, randomUUID } from 'crypto';
import jwt from 'jsonwebtoken';

const ACCESS_TOKEN_EXPIRES_IN = '1h';
const REFRESH_TOKEN_EXPIRES_IN = '7d';

const ACCESS_COOKIE_MAX_AGE = 60 * 60 * 1000; // 1 hour in ms
const REFRESH_COOKIE_MAX_AGE = 7 * 24 * 60 * 60 * 1000; // 7 days in ms

export const getJwtSecret = () => {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error('JWT_SECRET is not configured in environment variables');
  }
  return secret;
};

export const getRefreshSecret = () => {
  return process.env.JWT_REFRESH_SECRET || `${getJwtSecret()}_refresh`;
};

export const generateAccessToken = (userId, sessionVersion = 0) => {
  return jwt.sign({ id: userId, sv: sessionVersion }, getJwtSecret(), {
    expiresIn: ACCESS_TOKEN_EXPIRES_IN
  });
};

export const generateRefreshToken = (userId, remember = true, sessionVersion = 0) => {
  return jwt.sign({
    id: userId,
    remember: remember !== false,
    sv: sessionVersion,
    jti: randomUUID()
  }, getRefreshSecret(), {
    expiresIn: REFRESH_TOKEN_EXPIRES_IN
  });
};

// Backward-compatible alias
export const generateToken = generateAccessToken;

export const verifyAccessToken = (token) => {
  return jwt.verify(token, getJwtSecret());
};

export const verifyRefreshToken = (token) => {
  return jwt.verify(token, getRefreshSecret());
};

export const hashRefreshToken = (token) => {
  return createHash('sha256').update(String(token)).digest('hex');
};

export const getCookieOptions = (isRefresh = false, remember = true) => {
  // Always use Strict SameSite for better CSRF protection. Secure flag is set only in production.
  const isProd = process.env.NODE_ENV === 'production';
  const options = {
    httpOnly: true,
    secure: isProd,
    sameSite: 'strict',
    path: '/'
  };

  if (remember !== false) {
    options.maxAge = isRefresh ? REFRESH_COOKIE_MAX_AGE : ACCESS_COOKIE_MAX_AGE;
  }

  return options;
};

export const sendAuthResponse = async (user, statusCode, res, { remember = true } = {}) => {
  const sessionVersion = user.sessionVersion || 0;
  const accessToken = generateAccessToken(user._id, sessionVersion);
  const refreshToken = generateRefreshToken(user._id, remember, sessionVersion);

  // Store refresh token on user if model instance provided
  if (user && typeof user.save === 'function') {
    user.refreshToken = hashRefreshToken(refreshToken);
    await user.save();
  }

  // Set httpOnly cookies (persistent when remember=true, session-scoped when remember=false)
  res.cookie('token', accessToken, getCookieOptions(false, remember));
  res.cookie('refreshToken', refreshToken, getCookieOptions(true, remember));

  const response = {
    status: 'success',
    user
  };

  // Keep token compatibility for local scripts while production browser sessions
  // rely on the HttpOnly cookies instead of exposing bearer credentials to JS.
  if (process.env.NODE_ENV !== 'production') {
    response.token = accessToken;
    response.accessToken = accessToken;
  }

  return res.status(statusCode).json(response);
};

export const clearAuthCookie = (res) => {
  const isProd = process.env.NODE_ENV === 'production';
  const baseOptions = {
    httpOnly: true,
    secure: isProd,
    sameSite: 'strict',
    path: '/',
    expires: new Date(0),
    maxAge: 0
  };

  res.cookie('token', '', baseOptions);
  res.cookie('accessToken', '', baseOptions);
  res.cookie('refreshToken', '', baseOptions);
};

export default {
  generateAccessToken,
  generateRefreshToken,
  generateToken,
  verifyAccessToken,
  verifyRefreshToken,
  hashRefreshToken,
  getCookieOptions,
  sendAuthResponse,
  clearAuthCookie
};
