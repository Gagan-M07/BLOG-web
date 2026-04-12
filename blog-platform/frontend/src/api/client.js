/**
 * Axios API Client
 * Configured with base URL, interceptors, and auth header handling
 */

import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api';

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
    if (error.code === 'ECONNABORTED') {
      return Promise.reject({ message: 'Request timed out. Please try again.' });
    }

    if (!error.response) {
      return Promise.reject({ message: 'Unable to reach server. Check your connection and backend status.' });
    }

    if (error.response?.status === 401) {
      // Clear token and redirect to login
      localStorage.removeItem('authToken');
      localStorage.removeItem('user');
      // Trigger logout event
      window.dispatchEvent(new Event('logout'));
    }

    const payload = error.response?.data;
    if (payload && typeof payload === 'object') {
      return Promise.reject(payload);
    }

    return Promise.reject({ message: payload || error.message || 'Unexpected request error' });
  }
);

export default apiClient;
