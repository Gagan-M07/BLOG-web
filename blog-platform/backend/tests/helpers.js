/**
 * Shared test setup. Tests run against a real MongoDB instance:
 *   - locally:  docker run -d -p 27017:27017 mongo:7
 *   - in CI:    the "mongodb" service container in .github/workflows/ci.yml
 * Override with MONGO_URI_TEST. The test database is dropped before each file.
 */

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-secret-that-is-long-enough-for-validation-0123456789';
process.env.JWT_EXPIRE = '1h';
// Explicit non-production bypass; tests that cover verification turn it back on.
process.env.REQUIRE_EMAIL_VERIFICATION = process.env.REQUIRE_EMAIL_VERIFICATION || 'false';
process.env.CORS_ORIGIN = 'https://frontend.example';

const mongoose = require('mongoose');
const request = require('supertest');
const { connectDB, disconnectDB } = require('../src/config/db');
const createApp = require('../app');
const User = require('../src/models/User');

const MONGO_URI_TEST = process.env.MONGO_URI_TEST || 'mongodb://127.0.0.1:27017/wander_world_test';

// Safety: the suite drops its database, so refuse anything that is not clearly a
// local/CI test database (protects production data from a mis-set variable).
const assertSafeTestUri = (uri) => {
  // Only local, single-host MongoDB; a test-ish name alone is not sufficient.
  if (!/^mongodb:\/\/(?:127\.0\.0\.1|localhost|\[::1\])(?::\d{1,5})?\/[a-z0-9_-]*(?:test|ci)[a-z0-9_-]*$/i.test(uri)) {
    throw new Error('Refusing destructive tests: use a local MongoDB URI with a test/ci database name and no URI options.');
  }
};

const setup = async () => {
  assertSafeTestUri(MONGO_URI_TEST);
  await connectDB(MONGO_URI_TEST);
  await mongoose.connection.dropDatabase();
  await Promise.all(Object.values(mongoose.models).map((m) => m.syncIndexes()));
  return createApp();
};

const teardown = async () => {
  await mongoose.connection.dropDatabase();
  await disconnectDB();
};

const PASSWORD = 'Str0ng!Passw0rd';
let counter = 0;

/** Registers a user and returns { agent, user, token, cookie }. */
const registerUser = async (app, overrides = {}) => {
  counter += 1;
  const body = {
    name: overrides.name || `Traveller ${counter}`,
    email: overrides.email || `user${counter}-${Date.now()}@example.com`,
    password: PASSWORD,
    confirmPassword: PASSWORD
  };
  const res = await request(app).post('/api/auth/register').set('X-Requested-With', 'XMLHttpRequest').send(body);
  if (res.status !== 201) throw new Error(`register failed: ${res.status} ${JSON.stringify(res.body)}`);
  if (overrides.role === 'admin') {
    await User.updateOne({ email: body.email }, { role: 'admin' });
  }
  const cookie = res.headers['set-cookie'].find((c) => c.startsWith('ww_session='));
  return { user: res.body.user, token: decodeURIComponent(cookie.split(';')[0].slice('ww_session='.length)), cookie: cookie.split(';')[0], email: body.email };
};

const auth = (token) => ({ Authorization: `Bearer ${token}` });

const samplePost = (overrides = {}) => ({
  title: 'Three slow days in Porto',
  content: 'Porto rewards slow mornings. '.repeat(10),
  category: 'culture',
  tags: ['portugal', 'food'],
  travelType: 'guide',
  destination: { country: 'Portugal', city: 'Porto' },
  ...overrides
});

module.exports = { setup, teardown, registerUser, auth, samplePost, PASSWORD, request };
