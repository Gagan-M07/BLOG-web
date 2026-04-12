/**
 * Axios API Client
 * Configured with base URL, interceptors, and auth header handling
 */

import axios from 'axios';

const configuredBaseUrl = (import.meta.env.VITE_API_BASE_URL || '').trim();
const API_BASE_URL = configuredBaseUrl || '/api';
const isProd = import.meta.env.PROD;

if (isProd && /localhost|127\.0\.0\.1/i.test(API_BASE_URL)) {
  throw new Error('VITE_API_BASE_URL points to localhost in production. Set a deployed API URL.');
}

// Create axios instance
const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json'
  }
});

// Request interceptor - Add auth token
apiClient.interceptors.request.use(
  config => {
    const token = localStorage.getItem('authToken');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  error => Promise.reject(error)
);

// Response interceptor - Handle errors
apiClient.interceptors.response.use(
  response => response.data,
  error => {
    const status = error.response?.status;
    const payload = error.response?.data;
    const messageFromPayload = payload && typeof payload === 'object' ? payload.message : '';
    const requestUrl = String(error.config?.url || '');

    if (error.code === 'ECONNABORTED') {
      return Promise.reject({ message: 'Request timed out. Please try again.' });
    }

    if (!error.response) {
      return Promise.reject({ message: 'Unable to reach server. Check your connection and backend status.' });
    }

    if (status === 401) {
      const shouldInvalidateSession =
        /token expired|invalid token|invalid jwt token|jwt token has expired|no token provided/i.test(messageFromPayload) ||
        requestUrl.includes('/auth/profile');

      if (shouldInvalidateSession) {
        localStorage.removeItem('authToken');
        localStorage.removeItem('user');
        window.dispatchEvent(new Event('logout'));
      }
    }

    if (payload && typeof payload === 'object') {
      return Promise.reject({ status, ...payload });
    }

    return Promise.reject({ status, message: payload || error.message || 'Unexpected request error' });
  }
);

export default apiClient;
