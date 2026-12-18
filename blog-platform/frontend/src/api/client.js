/**
 * Centralised API client (axios).
 *
 * - The session lives in an HttpOnly cookie set by the API, so this file never
 *   reads or stores tokens. `withCredentials` makes the browser send the cookie.
 * - `X-Requested-With` is required by the API's CSRF protection for writes.
 * - GET requests are retried while the free-tier Render backend wakes up from
 *   sleep (it answers 502/503 or an HTML "loading" page for up to ~60s), and a
 *   "server waking up" event is broadcast so the UI can explain the delay.
 */

import axios from 'axios';

const configuredBaseUrl = (import.meta.env.VITE_API_BASE_URL || '/api').trim();

if (import.meta.env.PROD && /localhost|127\.0\.0\.1/i.test(configuredBaseUrl)) {
  // Fail loudly in the console rather than silently calling a developer machine.
  console.error('VITE_API_BASE_URL points to localhost in a production build.');
}

export const API_BASE_URL = configuredBaseUrl.replace(/\/$/, '');

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 20000,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
    'X-Requested-With': 'XMLHttpRequest'
  }
});

const WAKE_EVENT = 'ww:server-status';
const MAX_WAKE_RETRIES = 6;
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export const emitServerStatus = (status) => {
  window.dispatchEvent(new CustomEvent(WAKE_EVENT, { detail: status }));
};
export const SERVER_STATUS_EVENT = WAKE_EVENT;

const looksLikeColdStart = (error) => {
  const status = error.response?.status;
  const contentType = String(error.response?.headers?.['content-type'] || '');
  if ([502, 503, 504].includes(status)) return true;
  if (error.code === 'ECONNABORTED' || !error.response) return true;
  return status === 200 && contentType.includes('text/html');
};

// An HTML page where JSON was expected means a proxy/interstitial answered, not the API.
api.interceptors.response.use((response) => {
  const contentType = String(response.headers?.['content-type'] || '');
  if (contentType.includes('text/html')) {
    const error = new Error('Unexpected HTML response');
    error.response = response;
    error.config = response.config;
    return Promise.reject(error);
  }
  return response;
});

api.interceptors.response.use(
  (response) => {
    if (response.config.__wakeAttempt) emitServerStatus('awake');
    return response.data;
  },
  async (error) => {
    const config = error.config || {};

    if (axios.isCancel(error) || error.code === 'ERR_CANCELED') {
      return Promise.reject({ canceled: true, message: 'Request canceled' });
    }

    const method = String(config.method || 'get').toLowerCase();
    if (method === 'get' && looksLikeColdStart(error) && !config.noRetry) {
      const attempt = (config.__wakeAttempt || 0) + 1;
      if (attempt <= MAX_WAKE_RETRIES) {
        emitServerStatus('waking');
        await wait(Math.min(2000 * attempt, 10000));
        return api.request({ ...config, __wakeAttempt: attempt });
      }
      emitServerStatus('unavailable');
    }

    const status = error.response?.status;
    const payload = error.response?.data;

    if (status === 401 && !config.skipAuthEvent) {
      window.dispatchEvent(new Event('ww:unauthorized'));
    }

    if (!error.response) {
      return Promise.reject({ status: 0, message: 'We could not reach the server. Check your connection and try again.' });
    }
    if (payload && typeof payload === 'object') {
      return Promise.reject({ status, ...payload, message: payload.message || 'Request failed' });
    }
    if (status === 429) {
      return Promise.reject({ status, message: 'Too many requests. Please wait a moment and try again.' });
    }
    return Promise.reject({ status, message: 'The server is temporarily unavailable. Please try again shortly.' });
  }
);

/** Turns an API error object into a single readable sentence. */
export const errorMessage = (error, fallback = 'Something went wrong. Please try again.') => {
  if (!error) return fallback;
  if (typeof error === 'string') return error;
  return error.message || fallback;
};

/** Maps API validation errors ({ field, message }[]) to { field: message }. */
export const fieldErrors = (error) =>
  Object.fromEntries((error?.errors || []).map((item) => [String(item.field || '').split('.')[0], item.message]));

export default api;
