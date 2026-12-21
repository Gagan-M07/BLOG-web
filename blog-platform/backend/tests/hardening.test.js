const { test } = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');
const { verifyToken, signToken } = require('../src/lib/tokens');
const { safeLogPath } = require('../src/middleware/securityMiddleware');
const { validateEnv } = require('../src/config/env');
const { generateExcerpt, isHttpsUrl } = require('../src/utils/content');
const createApp = require('../app');

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-secret-not-for-production-0123456789';
process.env.JWT_EXPIRE = '1h';

test('recovery token paths and queries are redacted', () => {
  assert.equal(safeLogPath('/api/auth/reset-password/SECRET?x=abc'), '/api/auth/reset-password/[redacted]');
  assert.equal(safeLogPath('/api/newsletter/unsubscribe/SECRET'), '/api/newsletter/unsubscribe/[redacted]');
  assert.equal(safeLogPath('/api/posts/my-story?q=abc'), '/api/posts/my-story');
});

test('malformed token claims are rejected and valid claims round-trip', () => {
  assert.throws(() => verifyToken(signToken({ _id: 'invalid', tokenVersion: 0 })), /Invalid token claims/);
  const payload = verifyToken(signToken({ _id: '123456789012345678901234', tokenVersion: 2 }));
  assert.equal(payload.tv, 2);
  assert.equal(payload.exp - payload.iat, 3600);
});

test('production rejects insecure or malformed origins and invalid JWT TTL', () => {
  const before = { ...process.env };
  try {
    Object.assign(process.env, { NODE_ENV: 'production', MONGO_URI: 'mongodb://localhost:27017/test', CORS_ORIGIN: 'https://frontend.example', FRONTEND_URL: 'https://frontend.example', JWT_EXPIRE: '7d', MFA_ENCRYPTION_KEY: 'ab'.repeat(32) });
    assert.doesNotThrow(validateEnv);
    delete process.env.MFA_ENCRYPTION_KEY;
    assert.throws(validateEnv, /MFA_ENCRYPTION_KEY/);
    process.env.MFA_ENCRYPTION_KEY = 'ab'.repeat(32);
    process.env.CORS_ORIGIN = 'http://localhost:5173';
    assert.throws(validateEnv, /HTTPS origins/);
    process.env.CORS_ORIGIN = 'https://frontend.example';
    process.env.JWT_EXPIRE = '86400';
    assert.throws(validateEnv, /JWT_EXPIRE/);
    process.env.JWT_EXPIRE = '7d';
    process.env.REQUIRE_EMAIL_VERIFICATION = 'false';
    assert.throws(validateEnv, /REQUIRE_EMAIL_VERIFICATION/, 'verification bypass is development-only');
    delete process.env.REQUIRE_EMAIL_VERIFICATION;
    process.env.GATEWAY_SECRET = 'short';
    assert.throws(validateEnv, /GATEWAY_SECRET/);
    process.env.GATEWAY_SECRET = 'a1'.repeat(16);
    assert.doesNotThrow(validateEnv);
  } finally {
    for (const key of Object.keys(process.env)) if (!(key in before)) delete process.env[key];
    Object.assign(process.env, before);
  }
});

test('bounded excerpt and URL validation', () => {
  assert.ok(generateExcerpt('<'.repeat(100000)).length <= 181);
  assert.equal(isHttpsUrl('https://user:password@example.org/image.png'), false);
  assert.equal(isHttpsUrl('https://example.org/image.png'), true);
});

test('cross-site login without prior cookie fails and API response is non-cacheable', async () => {
  const app = createApp();
  const res = await request(app).post('/api/auth/login').send({});
  assert.equal(res.status, 403);
  assert.equal(res.headers['cache-control'], 'no-store');
  const allowed = await request(app).post('/api/auth/login').set('X-Requested-With', 'XMLHttpRequest').send({});
  assert.equal(allowed.status, 400);
});

test('unauthenticated upload is rejected before parsing its body', async () => {
  const res = await request(createApp()).post('/api/uploads/image').set('Content-Type', 'application/json').send('{"image":');
  assert.equal(res.status, 401);
});
