const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const jwt = require('jsonwebtoken');
const { setup, teardown, registerUser, auth, PASSWORD, request } = require('./helpers');
const User = require('../src/models/User');

let app;
before(async () => { app = await setup(); });
after(teardown);

test('register sets an HttpOnly SameSite session cookie and never returns the password', async () => {
  const res = await request(app).post('/api/auth/register').send({
    name: 'Ana', email: 'ana@example.com', password: PASSWORD, confirmPassword: PASSWORD
  });
  assert.equal(res.status, 201);
  const cookie = res.headers['set-cookie'].join(';');
  assert.match(cookie, /ww_session=/);
  assert.match(cookie, /HttpOnly/i);
  assert.match(cookie, /SameSite=Lax/i);
  assert.equal(res.body.user.password, undefined);
  assert.equal(res.body.user.role, 'user');
  const stored = await User.findOne({ email: 'ana@example.com' }).select('+password');
  assert.match(stored.password, /^\$2[aby]\$12\$/, 'password is stored as a bcrypt hash with cost 12');
});

test('register ignores a role supplied by the client (mass assignment)', async () => {
  const res = await request(app).post('/api/auth/register').send({
    name: 'Mallory', email: 'mallory@example.com', password: PASSWORD, confirmPassword: PASSWORD, role: 'admin'
  });
  assert.equal(res.status, 201);
  assert.equal(res.body.user.role, 'user');
});

test('register rejects weak passwords and duplicate emails', async () => {
  const weak = await request(app).post('/api/auth/register').send({
    name: 'Weak', email: 'weak@example.com', password: 'password', confirmPassword: 'password'
  });
  assert.equal(weak.status, 400);
  const dup = await request(app).post('/api/auth/register').send({
    name: 'Ana Again', email: 'ana@example.com', password: PASSWORD, confirmPassword: PASSWORD
  });
  assert.equal(dup.status, 409);
});

test('login returns the same error for unknown email and wrong password', async () => {
  const wrong = await request(app).post('/api/auth/login').send({ email: 'ana@example.com', password: 'Wrong!Pass1' });
  const unknown = await request(app).post('/api/auth/login').send({ email: 'nobody@example.com', password: 'Wrong!Pass1' });
  assert.equal(wrong.status, 401);
  assert.equal(unknown.status, 401);
  assert.equal(wrong.body.message, unknown.body.message);
});

test('login works with the session cookie and profile is reachable', async () => {
  const res = await request(app).post('/api/auth/login').send({ email: 'ana@example.com', password: PASSWORD });
  assert.equal(res.status, 200);
  const cookie = res.headers['set-cookie'][0].split(';')[0];
  const profile = await request(app).get('/api/auth/profile').set('Cookie', cookie);
  assert.equal(profile.status, 200);
  assert.equal(profile.body.user.email, 'ana@example.com');
});

test('NoSQL operator injection in login body is rejected', async () => {
  const res = await request(app).post('/api/auth/login').send({ email: { $ne: null }, password: { $ne: null } });
  assert.equal(res.status, 400);
  assert.equal(res.body.success, false);
});

test('protected route without a token returns 401', async () => {
  const res = await request(app).get('/api/auth/profile');
  assert.equal(res.status, 401);
});

test('tampered, wrong-algorithm and expired tokens are rejected', async () => {
  const { token, user } = await registerUser(app);
  const tampered = `${token.slice(0, -2)}xx`;
  assert.equal((await request(app).get('/api/auth/profile').set(auth(tampered))).status, 401);

  const noneAlg = jwt.sign({ sub: user.id, tv: 0 }, '', { algorithm: 'none' });
  assert.equal((await request(app).get('/api/auth/profile').set(auth(noneAlg))).status, 401);

  const expired = jwt.sign({ sub: user.id, tv: 0 }, process.env.JWT_SECRET, {
    algorithm: 'HS256', expiresIn: -10, issuer: 'wander-world-api', audience: 'wander-world-web'
  });
  const res = await request(app).get('/api/auth/profile').set(auth(expired));
  assert.equal(res.status, 401);
  assert.equal(res.body.code, 'AUTH_EXPIRED');
});

test('changing the password revokes previously issued tokens', async () => {
  const { token } = await registerUser(app);
  const change = await request(app).put('/api/auth/password').set(auth(token)).send({
    currentPassword: PASSWORD, newPassword: 'N3w!Password'
  });
  assert.equal(change.status, 200);
  assert.equal((await request(app).get('/api/auth/profile').set(auth(token))).status, 401);
  assert.equal((await request(app).get('/api/auth/profile').set(auth(change.body.token))).status, 200);
});

test('demoting an admin takes effect immediately (role is not trusted from the JWT)', async () => {
  const admin = await registerUser(app, { role: 'admin' });
  assert.equal((await request(app).get('/api/admin/stats').set(auth(admin.token))).status, 200);
  await User.updateOne({ email: admin.email }, { role: 'user' });
  assert.equal((await request(app).get('/api/admin/stats').set(auth(admin.token))).status, 403);
});

test('profile update cannot change role or email', async () => {
  const { token } = await registerUser(app);
  const res = await request(app).put('/api/auth/profile').set(auth(token)).send({
    name: 'Renamed', role: 'admin', email: 'evil@example.com'
  });
  assert.equal(res.status, 200);
  assert.equal(res.body.user.name, 'Renamed');
  assert.equal(res.body.user.role, 'user');
  assert.notEqual(res.body.user.email, 'evil@example.com');
});

test('profile avatar must be https and avatar uploads reject non-images', async () => {
  const { token } = await registerUser(app);
  const js = await request(app).put('/api/auth/profile').set(auth(token)).send({ avatar: 'javascript:alert(1)' });
  assert.equal(js.status, 400);
  const fake = Buffer.from('<svg onload=alert(1)>').toString('base64');
  const svg = await request(app).put('/api/auth/profile').set(auth(token)).send({ avatarData: `data:image/svg+xml;base64,${fake}` });
  assert.equal(svg.status, 400);
  const spoof = await request(app).put('/api/auth/profile').set(auth(token)).send({ avatarData: `data:image/png;base64,${fake}` });
  assert.equal(spoof.status, 400, 'content that is not really a PNG is rejected by signature check');
});

test('logout clears the cookie', async () => {
  const res = await request(app).post('/api/auth/logout');
  assert.equal(res.status, 200);
  assert.match(res.headers['set-cookie'].join(';'), /ww_session=;/);
});

test('forgot-password is unavailable without SMTP and does not leak account existence', async () => {
  const res = await request(app).post('/api/auth/forgot-password').send({ email: 'ana@example.com' });
  assert.equal(res.status, 503);
});
