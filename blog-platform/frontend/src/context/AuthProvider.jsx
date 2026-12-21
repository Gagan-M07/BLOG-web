/**
 * Authentication state for the whole app.
 *
 * The browser holds the session only as an HttpOnly cookie, which JavaScript
 * cannot read. On load we ask the API who we are (GET /auth/profile); a 401
 * simply means "signed out". Nothing sensitive is kept in localStorage.
 */

import { useCallback, useEffect, useMemo, useState } from 'react';
import api from '../api/client';
import { AuthContext } from './authContext';

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [status, setStatus] = useState('loading'); // loading | ready

  const refresh = useCallback(async () => {
    try {
      const data = await api.get('/auth/profile', { skipAuthEvent: true });
      setUser(data.user);
      return data.user;
    } catch {
      setUser(null);
      return null;
    } finally {
      setStatus('ready');
    }
  }, []);

  useEffect(() => {
    // Remove tokens written by the previous version of the app (localStorage is readable by any script).
    try {
      localStorage.removeItem('authToken');
      localStorage.removeItem('user');
    } catch {
      /* storage may be unavailable */
    }
    refresh();
    const onUnauthorized = () => setUser(null);
    window.addEventListener('ww:unauthorized', onUnauthorized);
    return () => window.removeEventListener('ww:unauthorized', onUnauthorized);
  }, [refresh]);

  const login = useCallback(async (email, password) => {
    const data = await api.post('/auth/login', { email, password }, { skipAuthEvent: true });
    if (data.mfaRequired) return { mfaRequired: true };
    setUser(data.user);
    return data.user;
  }, []);

  // Second sign-in step: { code } or { recoveryCode }.
  const verifyMfa = useCallback(async (payload) => {
    const data = await api.post('/auth/mfa/verify', payload, { skipAuthEvent: true });
    setUser(data.user);
    return data.user;
  }, []);

  const register = useCallback(async (payload) => {
    const data = await api.post('/auth/register', payload);
    setUser(data.user);
    return { ...data.user, verificationEmail: data.verificationEmail };
  }, []);

  const logout = useCallback(async () => {
    await api.post('/auth/logout');
    setUser(null);
  }, []);

  const updateProfile = useCallback(async (payload) => {
    const data = await api.put('/auth/profile', payload);
    setUser((prev) => ({ ...prev, ...data.user }));
    return data.user;
  }, []);

  const value = useMemo(
    () => ({
      user,
      isAuthenticated: Boolean(user),
      isAdmin: user?.role === 'admin',
      isLoading: status === 'loading',
      login,
      verifyMfa,
      register,
      logout,
      refresh,
      updateProfile,
      setUser
    }),
    [user, status, login, verifyMfa, register, logout, refresh, updateProfile]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
