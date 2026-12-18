/**
 * Small helpers shared by controllers.
 */

const mongoose = require('mongoose');

class HttpError extends Error {
  constructor(statusCode, message, details) {
    super(message);
    this.statusCode = statusCode;
    this.details = details;
  }
}

/** Wraps an async route handler so rejected promises reach the error middleware. */
const asyncHandler = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

/** Returns a trimmed string for a query value, ignoring arrays/objects (HTTP parameter pollution). */
const queryString = (value, maxLength = 120) => {
  if (Array.isArray(value)) return queryString(value[0], maxLength);
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLength);
};

/** Parses page/limit with hard upper bounds so a client can never request unbounded result sets. */
const pagination = (query, { defaultLimit = 10, maxLimit = 50 } = {}) => {
  const page = Math.min(1000, Math.max(1, parseInt(queryString(query.page), 10) || 1));
  const limit = Math.min(maxLimit, Math.max(1, parseInt(queryString(query.limit), 10) || defaultLimit));
  return { page, limit, skip: (page - 1) * limit };
};

const paginationMeta = (page, limit, total) => ({
  page,
  limit,
  total,
  pages: Math.max(1, Math.ceil(total / limit))
});

const isObjectId = (value) => typeof value === 'string' && mongoose.Types.ObjectId.isValid(value) && /^[a-f\d]{24}$/i.test(value);

/** Escapes a user string for literal use inside a RegExp (prevents ReDoS / regex injection). */
const escapeRegex = (value) => String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Escapes text for safe interpolation into HTML email templates. */
const escapeHtml = (value) =>
  String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

module.exports = {
  HttpError,
  asyncHandler,
  queryString,
  pagination,
  paginationMeta,
  isObjectId,
  escapeRegex,
  escapeHtml
};
