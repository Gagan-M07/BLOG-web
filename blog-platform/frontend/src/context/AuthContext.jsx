/**
 * Authentication Context
 * Manages user authentication state and provides auth methods
 */

import React, { useState, useEffect, useCallback } from 'react';
import apiClient from '../api/client';
import { AuthContext } from './authContextObject';

const getErrorMessage = (err, fallbackMessage) => {
  if (!err) return fallbackMessage;
  if (typeof err === 'string') return err;

  if (Array.isArray(err.errors) && err.errors.length > 0) {
    return err.errors[0].message || fallbackMessage;
  }

  return err.message || fallbackMessage;
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  // Initialize auth from localStorage
  useEffect(() => {
    const initAuth = async () => {
      try {
        const savedUser = localStorage.getItem('user');
        const token = localStorage.getItem('authToken');

        if (!token) {
          setUser(null);
          return;
        }

        if (savedUser) {
          setUser(JSON.parse(savedUser));
        }

        const profileResponse = await apiClient.get('/auth/profile');
        const activeUser = profileResponse?.user || (savedUser ? JSON.parse(savedUser) : null);

        if (activeUser) {
          localStorage.setItem('user', JSON.stringify(activeUser));
          setUser(activeUser);
        } else {
          localStorage.removeItem('authToken');
          localStorage.removeItem('user');
          setUser(null);
        }
      } catch (err) {
        const status = Number(err?.status || 0);
        if (status === 401) {
          localStorage.removeItem('authToken');
          localStorage.removeItem('user');
          setUser(null);
        } else {
          // Keep existing local session when transient backend errors happen.
          const fallbackUser = savedUser ? JSON.parse(savedUser) : null;
          setUser(fallbackUser);
        }
      } finally {
        setIsLoading(false);
      }
    };

    initAuth();

    // Listen for logout event
    const handleLogout = () => {
      setUser(null);
    };
    window.addEventListener('logout', handleLogout);

    return () => window.removeEventListener('logout', handleLogout);
  }, []);

  // Register user
  const register = useCallback(async (name, email, password, confirmPassword) => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await apiClient.post('/auth/register', {
        name,
        email,
        password,
        confirmPassword
      });

      localStorage.setItem('authToken', response.token);
      const profileResponse = await apiClient.get('/auth/profile').catch(() => null);
      const activeUser = profileResponse?.user || response.user;

      localStorage.setItem('user', JSON.stringify(activeUser));
      setUser(activeUser);

      return { success: true, user: activeUser };
    } catch (err) {
      const message = getErrorMessage(err, 'Registration failed');
      setError(message);
      throw new Error(message);
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Login user
  const login = useCallback(async (email, password) => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await apiClient.post('/auth/login', {
        email,
        password
      });

      localStorage.setItem('authToken', response.token);
      const profileResponse = await apiClient.get('/auth/profile').catch(() => null);
      const activeUser = profileResponse?.user || response.user;

      localStorage.setItem('user', JSON.stringify(activeUser));
      setUser(activeUser);

      return { success: true, user: activeUser };
    } catch (err) {
      const message = getErrorMessage(err, 'Login failed');
      setError(message);
      throw new Error(message);
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Logout user
  const logout = useCallback(() => {
    localStorage.removeItem('authToken');
    localStorage.removeItem('user');
    setUser(null);
    window.dispatchEvent(new Event('logout'));
  }, []);

  // Update user profile
  const updateProfile = useCallback(async (profileData) => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await apiClient.put('/auth/profile', profileData);

      localStorage.setItem('user', JSON.stringify(response.user));
      setUser(response.user);

      return { success: true, user: response.user };
    } catch (err) {
      const message = getErrorMessage(err, 'Profile update failed');
      setError(message);
      throw new Error(message);
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Get user profile
  const getProfile = useCallback(async () => {
    try {
      const response = await apiClient.get('/auth/profile');
      const updatedUser = response.user;
      localStorage.setItem('user', JSON.stringify(updatedUser));
      setUser(updatedUser);
      return updatedUser;
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to fetch profile'));
      return null;
    }
  }, []);

  const value = {
    user,
    isLoading,
    error,
    isAuthenticated: !!user,
    register,
    login,
    logout,
    updateProfile,
    getProfile,
    setError
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
