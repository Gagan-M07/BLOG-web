const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('crypto');

process.env.REQUIRE_ADMIN_MFA = 'true';
process.env.REQUIRE_EMAIL_VERIFICATION = 'true';
process.env.MFA_ENCRYPTION_KEY = crypto.randomBytes(32).toString('hex');

const nodemailer = require('nodemailer');
const { setup, teardown, registerUser, auth, samplePost, request } = require('./helpers');
const { setTransporterForTests } = require('../src/services/emailService');
const totp = require('../src/lib/totp');
const User = require('../src/models/User');

const XHR = { 'X-Requested-With': 'XMLHttpRequest' };
const sent = [];
let app;

before(async () => {
  app = await setup();
  const fake = nodemailer.createTransport({ jsonTransport: true });
  const original = fake.sendMail.bind(fake);
  fake.sendMail = async (message) => { sent.push(message); return original(message); };
  setTransporterForTests(fake);
});
after(async () => {
  setTransporterForTests(undefined);
  delete process.env.REQUIRE_ADMIN_MFA;
  delete process.env.MFA_ENCRYPTION_KEY;
  await teardown();
});

const tokenFrom = (message) => /#token=([a-f0-9]{64})/.exec(message.html)[1];
const codeAt = (secret, offsetSteps = 0) => totp.hotp(totp.base32Decode(secret), totp.currentStep() + offsetSteps);
const cookieOf = (res, name) => (res.headers['set-cookie'] || []).find((c) => c.startsWith(`${name}=`))?.split(';')[0];

test('TOTP matches the RFC 6238 SHA-1 test vectors', () => {
  const key = Buffer.from('12345678901234567890');
  assert.equal(totp.hotp(key, Math.floor(59 / 30), 8), '94287082');
  assert.equal(totp.hotp(key, Math.floor(1111111109 / 30), 8), '07081804');
  assert.equal(totp.hotp(key, Math.floor(20000000000 / 30), 8), '65353130');
  const secret = totp.base32Encode(key);
  assert.deepEqual(totp.base32Decode(secret), key);
});

test('new accounts must confirm their email before publishing, commenting or uploading; drafts are allowed', async () => {
  const writer = await registerUser(app, { name: 'New Writer' });
  assert.equal(writer.user.emailVerified, false);
  const mail = sent.find((m) => m.to === writer.user.email);
  assert.ok(mail, 'verification email sent');

  const publish = await request(app).post('/api/posts').set(auth(writer.token)).send(samplePost());
  assert.equal(publish.status, 403);
  assert.equal(publish.body.code, 'EMAIL_UNVERIFIED');
  const draft = await request(app).post('/api/posts').set(auth(writer.token)).send(samplePost({ isDraft: true }));
  assert.equal(draft.status, 201);
  const upload = await request(app).post('/api/uploads/image').set(auth(writer.token)).send({ image: 'data:image/png;base64,AAAA' });
  assert.equal(upload.status, 403);

  // The token in the link confirms the address once.
  const token = tokenFrom(mail);
  assert.equal((await request(app).post('/api/auth/verify-email').set(XHR).send({ token })).status, 200);
  assert.equal((await request(app).post('/api/auth/verify-email').set(XHR).send({ token })).status, 400);
  const stored = await User.findById(writer.user.id).select('+emailVerificationTokenHash');
  assert.equal(stored.emailVerified, true);
  assert.equal(stored.emailVerificationTokenHash, undefined);

  const published = await request(app).post('/api/posts').set(auth(writer.token)).send(samplePost());
  assert.equal(published.status, 201);
});

test('accounts created before verification existed are treated as confirmed', async () => {
  const legacy = await registerUser(app, { name: 'Legacy Writer' });
  await User.updateOne({ _id: legacy.user.id }, { $unset: { emailVerified: 1 } });
  const res = await request(app).post('/api/posts').set(auth(legacy.token)).send(samplePost());
  assert.equal(res.status, 201);
});

test('resending the confirmation link is throttled and invalid tokens are rejected', async () => {
  const user = await registerUser(app);
  const resend = await request(app).post('/api/auth/verify-email/resend').set(auth(user.token));
  assert.equal(resend.status, 429);
  assert.equal((await request(app).post('/api/auth/verify-email').set(XHR).send({ token: 'a'.repeat(64) })).status, 400);
  assert.equal((await request(app).post('/api/auth/verify-email').set(XHR).send({ token: { $ne: null } })).status, 400);
});

test('admins without two-step sign-in are sent to set it up', async () => {
  const admin = await registerUser(app, { role: 'admin' });
  const res = await request(app).get('/api/admin/stats').set(auth(admin.token));
  assert.equal(res.status, 403);
  assert.equal(res.body.code, 'MFA_SETUP_REQUIRED');
});

test('full two-step flow: setup, enable, sign in with code, replay blocked, recovery code works once', async () => {
  const email = `mfa-${Date.now()}@example.com`;
  const admin = await registerUser(app, { role: 'admin', email });

  assert.equal((await request(app).post('/api/auth/mfa/setup').set(auth(admin.token)).send({ password: 'wrong' })).status, 400);
  const setupRes = await request(app).post('/api/auth/mfa/setup').set(auth(admin.token)).send({ password: 'Str0ng!Passw0rd' });
  assert.equal(setupRes.status, 200);
  const { secret } = setupRes.body;
  assert.match(setupRes.body.otpauthUrl, /^otpauth:\/\/totp\//);

  const stored = await User.findOne({ email }).select('+mfaPendingSecret');
  assert.ok(!stored.mfaPendingSecret.includes(secret), 'secret is encrypted at rest');

  assert.equal((await request(app).post('/api/auth/mfa/enable').set(auth(admin.token)).send({ code: '000000' })).status, 400);
  const enable = await request(app).post('/api/auth/mfa/enable').set(auth(admin.token)).send({ code: codeAt(secret, -1) });
  assert.equal(enable.status, 200);
  assert.equal(enable.body.recoveryCodes.length, 8);
  // Enabling signs out older sessions.
  assert.equal((await request(app).get('/api/auth/profile').set(auth(admin.token))).status, 401);

  // Password alone gives no session.
  const login = await request(app).post('/api/auth/login').set(XHR).send({ email, password: 'Str0ng!Passw0rd' });
  assert.equal(login.status, 200);
  assert.equal(login.body.mfaRequired, true);
  assert.equal(cookieOf(login, 'ww_session'), undefined);
  const challenge = cookieOf(login, 'ww_mfa');
  assert.ok(challenge);
  // The challenge cookie cannot be used as a session.
  const asBearer = challenge.split('=')[1];
  assert.equal((await request(app).get('/api/auth/profile').set('Authorization', `Bearer ${asBearer}`)).status, 401);

  assert.equal((await request(app).post('/api/auth/mfa/verify').set(XHR).set('Cookie', challenge).send({ code: '123456' })).status, 401);
  const code = codeAt(secret);
  const ok = await request(app).post('/api/auth/mfa/verify').set(XHR).set('Cookie', challenge).send({ code });
  assert.equal(ok.status, 200);
  const session = cookieOf(ok, 'ww_session');
  assert.ok(session);
  assert.equal((await request(app).get('/api/admin/stats').set(XHR).set('Cookie', session)).status, 200);

  // Same code cannot be replayed.
  const again = await request(app).post('/api/auth/login').set(XHR).send({ email, password: 'Str0ng!Passw0rd' });
  assert.equal((await request(app).post('/api/auth/mfa/verify').set(XHR).set('Cookie', cookieOf(again, 'ww_mfa')).send({ code })).status, 401);

  // Recovery code: works once.
  const recoveryCode = enable.body.recoveryCodes[0];
  const third = await request(app).post('/api/auth/login').set(XHR).send({ email, password: 'Str0ng!Passw0rd' });
  const viaRecovery = await request(app).post('/api/auth/mfa/verify').set(XHR).set('Cookie', cookieOf(third, 'ww_mfa')).send({ recoveryCode });
  assert.equal(viaRecovery.status, 200);
  const fourth = await request(app).post('/api/auth/login').set(XHR).send({ email, password: 'Str0ng!Passw0rd' });
  assert.equal((await request(app).post('/api/auth/mfa/verify').set(XHR).set('Cookie', cookieOf(fourth, 'ww_mfa')).send({ recoveryCode })).status, 401);

  // Admins cannot switch it off while it is required.
  const disable = await request(app).post('/api/auth/mfa/disable').set(XHR).set('Cookie', cookieOf(viaRecovery, 'ww_session')).send({ password: 'Str0ng!Passw0rd', code: codeAt(secret, 1) });
  assert.equal(disable.status, 403);

  // Secrets never appear in API responses.
  const profile = await request(app).get('/api/auth/profile').set(XHR).set('Cookie', cookieOf(viaRecovery, 'ww_session'));
  assert.equal(profile.body.user.mfaEnabled, true);
  assert.ok(!JSON.stringify(profile.body).includes('mfaSecret'));
});

test('two-step verify needs a valid challenge and requires the CSRF header', async () => {
  assert.equal((await request(app).post('/api/auth/mfa/verify').set(XHR).send({ code: '123456' })).status, 401);
  const noHeader = await request(app).post('/api/auth/mfa/verify').send({ code: '123456' });
  assert.equal(noHeader.status, 403);
});
