const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { setup, teardown, registerUser, auth, request } = require('./helpers');

let app;
let user;
let admin;
before(async () => {
  app = await setup();
  user = await registerUser(app);
  admin = await registerUser(app, { role: 'admin' });
});
after(teardown);

test('health endpoint reports liveness without secrets', async () => {
  const res = await request(app).get('/api/health');
  assert.equal(res.status, 200);
  assert.equal(res.body.status, 'ok');
  assert.equal(res.body.database, 'connected');
  const text = JSON.stringify(res.body);
  assert.ok(!/mongodb|secret|password/i.test(text));
  assert.equal((await request(app).get('/api/ready')).status, 200);
});

test('security headers are present', async () => {
  const res = await request(app).get('/api/health');
  assert.equal(res.headers['x-content-type-options'], 'nosniff');
  assert.equal(res.headers['x-frame-options'], 'SAMEORIGIN');
  assert.match(res.headers['content-security-policy'], /default-src 'none'/);
  assert.equal(res.headers['x-powered-by'], undefined);
  assert.ok(res.headers['x-request-id']);
});

test('CORS allows the configured origin only', async () => {
  const ok = await request(app).get('/api/health').set('Origin', 'https://frontend.example');
  assert.equal(ok.headers['access-control-allow-origin'], 'https://frontend.example');
  assert.equal(ok.headers['access-control-allow-credentials'], 'true');
  const bad = await request(app).get('/api/posts').set('Origin', 'https://evil.example');
  assert.equal(bad.status, 403);
  assert.equal(bad.headers['access-control-allow-origin'], undefined);
});

test('cookie-authenticated writes require the CSRF header and an allowed origin', async () => {
  const noHeader = await request(app).post('/api/collections').set('Cookie', user.cookie).send({ name: 'Trips' });
  assert.equal(noHeader.status, 403);
  const badOrigin = await request(app)
    .post('/api/collections')
    .set('Cookie', user.cookie)
    .set('X-Requested-With', 'XMLHttpRequest')
    .set('Origin', 'https://evil.example')
    .send({ name: 'Trips' });
  assert.equal(badOrigin.status, 403);
  const good = await request(app)
    .post('/api/collections')
    .set('Cookie', user.cookie)
    .set('X-Requested-With', 'XMLHttpRequest')
    .set('Origin', 'https://frontend.example')
    .send({ name: 'Trips' });
  assert.equal(good.status, 201);
});

test('non-admins cannot reach admin endpoints', async () => {
  assert.equal((await request(app).get('/api/admin/users')).status, 401);
  assert.equal((await request(app).get('/api/admin/users').set(auth(user.token))).status, 403);
  assert.equal((await request(app).get('/api/newsletter/subscribers').set(auth(user.token))).status, 403);
  assert.equal((await request(app).get('/api/admin/users').set(auth(admin.token))).status, 200);
});

test('users cannot promote themselves; admins cannot change their own role', async () => {
  const self = await request(app).patch(`/api/admin/users/${user.user.id}/role`).set(auth(user.token)).send({ role: 'admin' });
  assert.equal(self.status, 403);
  const own = await request(app).patch(`/api/admin/users/${admin.user.id}/role`).set(auth(admin.token)).send({ role: 'user' });
  assert.equal(own.status, 400);
});

test('invalid ObjectIds return 400, not 500', async () => {
  assert.equal((await request(app).get('/api/comments/not-an-id')).status, 400);
  assert.equal((await request(app).get('/api/users/123')).status, 400);
});

test('malformed and oversized JSON are rejected cleanly', async () => {
  const bad = await request(app).post('/api/auth/login').set('X-Requested-With', 'XMLHttpRequest').set('Content-Type', 'application/json').send('{"email":');
  assert.equal(bad.status, 400);
  assert.equal(bad.body.stack, undefined);
  const big = await request(app).post('/api/contact').send({ name: 'x', message: 'a'.repeat(300 * 1024) });
  assert.equal(big.status, 413);
});

test('prototype pollution keys are stripped from bodies', async () => {
  const res = await request(app)
    .put('/api/auth/profile')
    .set(auth(user.token))
    .set('Content-Type', 'application/json')
    .send('{"bio":"hi","__proto__":{"role":"admin"},"constructor":{"prototype":{"isAdmin":true}}}');
  assert.equal(res.status, 200);
  assert.equal(res.body.user.role, 'user');
  assert.equal({}.isAdmin, undefined);
});

test('contact form validates input and honeypot, and fails safely without SMTP', async () => {
  const invalid = await request(app).post('/api/contact').send({ name: 'A', email: 'nope', subject: 'x', message: 'short' });
  assert.equal(invalid.status, 400);
  const bot = await request(app).post('/api/contact').send({ name: 'Bot', email: 'bot@example.com', subject: 'Hello there', message: 'Buy cheap things now', website: 'spam.example' });
  assert.equal(bot.status, 400);
  const ok = await request(app).post('/api/contact').send({ name: 'Real', email: 'real@example.com', subject: 'Hello there', message: '<script>alert(1)</script> hi' });
  assert.equal(ok.status, 503);
});

test('newsletter responses do not reveal whether an email is already subscribed', async () => {
  const first = await request(app).post('/api/newsletter/subscribe').send({ email: 'reader@example.com' });
  const second = await request(app).post('/api/newsletter/subscribe').send({ email: 'reader@example.com' });
  assert.equal(first.status, 503);
  assert.deepEqual(first.body, second.body);
  assert.equal((await request(app).post('/api/newsletter/unsubscribe/abc')).status, 400);
});

test('upload endpoint requires auth and rejects disguised files', async () => {
  const fake = Buffer.from('#!/bin/sh\necho pwned').toString('base64');
  assert.equal((await request(app).post('/api/uploads/image').send({ image: `data:image/png;base64,${fake}` })).status, 401);
  const res = await request(app).post('/api/uploads/image').set(auth(user.token)).send({ image: `data:image/png;base64,${fake}` });
  assert.equal(res.status, 400);
  const svg = await request(app).post('/api/uploads/image').set(auth(user.token)).send({ image: `data:image/svg+xml;base64,${fake}` });
  assert.equal(svg.status, 400);
});

test('unknown routes return JSON 404', async () => {
  const res = await request(app).get('/api/does-not-exist');
  assert.equal(res.status, 404);
  assert.equal(res.body.success, false);
});

test('session issuance is CSRF-protected even without an existing cookie', async () => {
  const res = await request(app).post('/api/auth/login')
    .set('Origin', 'https://frontend.example').send({ email: user.email, password: 'anything' });
  assert.equal(res.status, 403);
});

test('private API responses cannot be stored by shared caches', async () => {
  const res = await request(app).get('/api/auth/profile').set(auth(user.token));
  assert.equal(res.status, 200);
  assert.equal(res.headers['cache-control'], 'no-store');
});

test('admin grants require the server-side command even for existing admins', async () => {
  const res = await request(app).patch(`/api/admin/users/${user.user.id}/role`).set(auth(admin.token)).send({ role: 'admin' });
  assert.equal(res.status, 403);
});

test('large unauthenticated upload is rejected before JSON parsing', async () => {
  const res = await request(app).post('/api/uploads/image').set('Content-Type', 'application/json').send('{"image":');
  assert.equal(res.status, 401);
});

test('newsletter confirmation requires possession of a single-use token', async () => {
  const crypto = require('node:crypto');
  const Subscriber = require('../src/models/NewsletterSubscriber');
  const token = crypto.randomBytes(32).toString('hex');
  const email = 'pending@example.com';
  await Subscriber.create({ email, isSubscribed: false, unsubscribeToken: crypto.randomBytes(24).toString('hex'), confirmationTokenHash: crypto.createHash('sha256').update(token).digest('hex'), confirmationExpires: new Date(Date.now() + 60000) });
  const [one, two] = await Promise.all([1, 2].map(() => request(app).post('/api/newsletter/confirm').send({ token })));
  assert.deepEqual([one.status, two.status].sort(), [200, 400]);
  assert.equal((await Subscriber.findOne({ email })).isSubscribed, true);
});
