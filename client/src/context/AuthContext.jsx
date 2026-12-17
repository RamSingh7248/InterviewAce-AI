import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import api, { setAccessToken, setLogoutHandler } from '../services/api';

const AuthContext = createContext(null);

// Module-level singleton promise to deduplicate concurrent checkAuth calls (e.g. React StrictMode double-mount)
let inflightAuthCheckPromise = null;

const performAuthCheck = async () => {
  try {
    let sessionRes = null;
    let sessionProbeError = null;
    try {
      sessionRes = await api.get('/auth/session');
    } catch (error) {
      sessionProbeError = error;
      console.warn('Could not inspect the current session cookie; trying token recovery.', error.message);
    }

    if (sessionRes?.data?.status === 'success' && !sessionRes.data?.hasSession) {
      return { user: null, token: null, authError: '' };
    }

    try {
      // Attempt to refresh token via httpOnly cookie to get fresh accessToken & user
      const refreshRes = await api.post('/auth/refresh');
      if (refreshRes.data?.status === 'success' && refreshRes.data?.user) {
        return {
          user: refreshRes.data.user,
          token: refreshRes.data.accessToken || refreshRes.data.token || null,
          authError: ''
        };
      }
      throw new Error('Session refresh completed without an authenticated user.');
    } catch (refreshError) {
      if (refreshError.response?.status !== 401 && !sessionProbeError) {
        throw refreshError;
      }

      // Refresh token might not exist; try getting current user if legacy cookie is present
      try {
        const meRes = await api.get('/auth/me', { _skipAuthRefresh: true });
        if (meRes.data?.status === 'success' && meRes.data?.user) {
          return { user: meRes.data.user, token: null, authError: '' };
        }
        throw new Error('Current-user lookup completed without an authenticated user.');
      } catch (meError) {
        if (meError.response?.status !== 401 && !sessionProbeError) {
          throw meError;
        }
        if (sessionProbeError && !meError.response) {
          throw sessionProbeError;
        }
      }
    }

    return { user: null, token: null, authError: '' };
  } catch (error) {
    let errMsg = '';
    if (error.response?.status !== 401) {
      errMsg = 'We could not verify your session. Check your connection and retry.';
      console.error('Session verification failed:', error.message);
    }
    return { user: null, token: null, authError: errMsg };
  }
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState('');
  const justLoggedOutRef = useRef(false);

  // Synchronize API logout callback with Auth state
  useEffect(() => {
    setLogoutHandler(() => {
      setUser(null);
      setAccessToken(null);
    });
  }, []);

  // Check current session: restores token & user state across browser refreshes
  const checkAuth = useCallback(async () => {
    setLoading(true);
    setAuthError('');
    try {
      if (!inflightAuthCheckPromise) {
        inflightAuthCheckPromise = performAuthCheck().finally(() => {
          inflightAuthCheckPromise = null;
        });
      }
      const result = await inflightAuthCheckPromise;
      setAccessToken(result.token);
      setUser(result.user);
      setAuthError(result.authError);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    checkAuth();
  }, [checkAuth]);

  // Log in with email and password
  const login = async (email, password, remember = true) => {
    justLoggedOutRef.current = false;
    const response = await api.post('/auth/login', { email, password, remember });
    if (response.data?.status === 'success' && response.data?.user) {
      const token = response.data.accessToken || response.data.token;
      setAccessToken(token);
      setUser(response.data.user);
      setAuthError('');
    }
    return response.data;
  };

  // Sign up a new user
  const signup = async ({ name, email, password, confirmPassword, termsAccepted }) => {
    justLoggedOutRef.current = false;
    const response = await api.post('/auth/signup', {
      name,
      email,
      password,
      confirmPassword,
      termsAccepted,
    });
    if (response.data?.status === 'success' && response.data?.user) {
      const token = response.data.accessToken || response.data.token;
      setAccessToken(token);
      setUser(response.data.user);
      setAuthError('');
    }
    return response.data;
  };

  // Change password
  const changePassword = async ({ currentPassword, newPassword, confirmPassword }) => {
    const response = await api.post('/auth/change-password', {
      currentPassword,
      newPassword,
      confirmPassword,
    });
    return response.data;
  };

  // Complete onboarding
  const completeOnboarding = async (data) => {
    const response = await api.post('/auth/onboarding', data);
    if (response.data?.status === 'success' && response.data?.user) {
      setUser(response.data.user);
    }
    return response.data;
  };

  // Update profile
  const updateProfile = async (data) => {
    const response = await api.put('/auth/profile', data);
    if (response.data?.status === 'success' && response.data?.user) {
      setUser(response.data.user);
    }
    return response.data;
  };

  // Log out current user
  const logout = async () => {
    justLoggedOutRef.current = true;
    try {
      await api.post('/auth/logout');
    } catch (err) {
      console.warn('Logout API call returned error:', err.message);
    } finally {
      setAccessToken(null);
      setUser(null);
    }
  };

  const isJustLoggedOut = useCallback(() => justLoggedOutRef.current, []);
  const clearJustLoggedOut = useCallback(() => {
    justLoggedOutRef.current = false;
  }, []);

  const updateUser = (updatedFields) => {
    setUser((prev) => (prev ? { ...prev, ...updatedFields } : updatedFields));
  };

  const value = {
    user,
    loading,
    authError,
    login,
    signup,
    logout,
    changePassword,
    completeOnboarding,
    updateProfile,
    updateUser,
    checkAuth,
    isJustLoggedOut,
    clearJustLoggedOut,
    isAuthenticated: Boolean(user),
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export default AuthContext;
