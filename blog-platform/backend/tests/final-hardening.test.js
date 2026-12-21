const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('crypto');

process.env.REQUIRE_ADMIN_MFA = 'true';
process.env.REQUIRE_EMAIL_VERIFICATION = 'true';
process.env.MFA_ENCRYPTION_KEY = crypto.randomBytes(32).toString('hex');

const nodemailer = require('nodemailer');
const { setup, teardown, registerUser, auth, samplePost, request, PASSWORD } = require('./helpers');
const { setTransporterForTests } = require('../src/services/emailService');
const totp = require('../src/lib/totp');
const User = require('../src/models/User');
const Post = require('../src/models/Post');
const Comment = require('../src/models/Comment');

const XHR = { 'X-Requested-With': 'XMLHttpRequest' };
const sent = [];
let failDelivery = false;
let app;
let fake;

before(async () => {
  app = await setup();
  fake = nodemailer.createTransport({ jsonTransport: true });
  const original = fake.sendMail.bind(fake);
  fake.sendMail = async (message) => {
    if (failDelivery) throw Object.assign(new Error('SMTP down'), { code: 'ECONNECTION' });
    sent.push(message);
    return original(message);
  };
  setTransporterForTests(fake);
});
after(async () => {
  setTransporterForTests(undefined);
  await teardown();
});

const codeAt = (secret, offset = 0) => totp.hotp(totp.base32Decode(secret), totp.currentStep() + offset);
const cookieOf = (res, name) => (res.headers['set-cookie'] || []).find((c) => c.startsWith(`${name}=`))?.split(';')[0];
const verified = async (overrides) => {
  const u = await registerUser(app, overrides);
  await User.updateOne({ _id: u.user.id }, { $set: { emailVerified: true } });
  return u;
};

/** Verified user with two-step sign-in on (through the real API). Returns the secret too. */
const withMfa = async (overrides) => {
  const u = await verified(overrides);
  const setupRes = await request(app).post('/api/auth/mfa/setup').set(auth(u.token)).send({ password: PASSWORD });
  assert.equal(setupRes.status, 200);
  const enable = await request(app).post('/api/auth/mfa/enable').set(auth(u.token)).send({ code: codeAt(setupRes.body.secret, -1) });
  assert.equal(enable.status, 200);
  return { ...u, secret: setupRes.body.secret, token: decodeURIComponent(cookieOf(enable, 'ww_session').slice('ww_session='.length)), recoveryCodes: enable.body.recoveryCodes };
};
const passwordStep = async (email) => {
  const res = await request(app).post('/api/auth/login').set(XHR).send({ email, password: PASSWORD });
  assert.equal(res.body.mfaRequired, true);
  return cookieOf(res, 'ww_mfa');
};
const verifyWith = (challenge, body) => request(app).post('/api/auth/mfa/verify').set(XHR).set('Cookie', challenge).send(body);

// ---- A. Admin privileges need two-step sign-in everywhere ----

test('admin without two-step sign-in cannot touch other people\'s drafts, stories or comments', async () => {
  const author = await verified();
  const admin = await verified({ role: 'admin' });
  const draft = (await request(app).post('/api/posts').set(auth(author.token)).send(samplePost({ title: 'Secret draft', isDraft: true }))).body.post;
  const live = (await request(app).post('/api/posts').set(auth(author.token)).send(samplePost({ title: 'Live story' }))).body.post;
  const comment = (await request(app).post(`/api/comments`).set(auth(author.token)).send({ postId: live._id, comment: 'Lovely place' })).body.comment;

  assert.equal((await request(app).get(`/api/posts/${draft.slug}`).set(auth(admin.token))).status, 404, 'draft hidden');
  const viewLive = await request(app).get(`/api/posts/${live.slug}`).set(auth(admin.token));
  assert.equal(viewLive.body.viewer.canEdit, false);
  const edit = await request(app).put(`/api/posts/${live.slug}`).set(auth(admin.token)).send({ title: 'Hijacked title' });
  assert.equal(edit.status, 403);
  assert.equal(edit.body.code, 'MFA_SETUP_REQUIRED');
  assert.equal((await request(app).put(`/api/posts/${draft.slug}`).set(auth(admin.token)).send({ isDraft: false })).status, 403);
  assert.equal((await request(app).delete(`/api/posts/${live.slug}`).set(auth(admin.token))).status, 403);
  const delComment = await request(app).delete(`/api/comments/${comment._id}`).set(auth(admin.token));
  assert.equal(delComment.status, 403);
  assert.equal(delComment.body.code, 'MFA_SETUP_REQUIRED');
  assert.equal((await request(app).get('/api/admin/posts').set(auth(admin.token))).status, 403);
  assert.equal((await request(app).get('/api/admin/users').set(auth(admin.token))).status, 403);

  assert.equal((await Post.findById(live._id)).title, 'Live story');
  assert.ok(await Comment.exists({ _id: comment._id }));

  // Their own content still works like any author's.
  const own = (await request(app).post('/api/posts').set(auth(admin.token)).send(samplePost({ title: 'Admin own story' }))).body.post;
  assert.equal((await request(app).put(`/api/posts/${own.slug}`).set(auth(admin.token)).send({ title: 'Admin own story, edited' })).status, 200);
  assert.equal((await request(app).delete(`/api/posts/${own.slug}`).set(auth(admin.token))).status, 200);
});

test('owners and story authors keep their rights; an admin with two-step sign-in has full rights', async () => {
  const author = await verified();
  const reader = await verified();
  const live = (await request(app).post('/api/posts').set(auth(author.token)).send(samplePost({ title: 'Owner rights' }))).body.post;
  const c1 = (await request(app).post('/api/comments').set(auth(reader.token)).send({ postId: live._id, comment: 'First' })).body.comment;
  const c2 = (await request(app).post('/api/comments').set(auth(reader.token)).send({ postId: live._id, comment: 'Second' })).body.comment;
  assert.equal((await request(app).delete(`/api/comments/${c1._id}`).set(auth(author.token))).status, 200, 'story author moderates');
  assert.equal((await request(app).delete(`/api/comments/${c2._id}`).set(auth(reader.token))).status, 200, 'comment owner deletes');

  const admin = await withMfa({ role: 'admin' });
  const draft = (await request(app).post('/api/posts').set(auth(author.token)).send(samplePost({ title: 'Draft for admin', isDraft: true }))).body.post;
  assert.equal((await request(app).get(`/api/posts/${draft.slug}`).set(auth(admin.token))).status, 200);
  assert.equal((await request(app).put(`/api/posts/${live.slug}`).set(auth(admin.token)).send({ title: 'Edited by admin' })).status, 200);
  const c3 = (await request(app).post('/api/comments').set(auth(reader.token)).send({ postId: live._id, comment: 'Third' })).body.comment;
  assert.equal((await request(app).delete(`/api/comments/${c3._id}`).set(auth(admin.token))).status, 200);
  assert.equal((await request(app).delete(`/api/posts/${live.slug}`).set(auth(admin.token))).status, 200);
});

// ---- C/D. Second-step brute force, concurrency and revocation ----

test('parallel requests with the same valid code create exactly one session', async () => {
  const u = await withMfa();
  await User.updateOne({ _id: u.user.id }, { $unset: { mfaLastStep: 1 } });
  const challenge = await passwordStep(u.email);
  const code = codeAt(u.secret);
  const results = await Promise.all(Array.from({ length: 6 }, () => verifyWith(challenge, { code })));
  assert.equal(results.filter((r) => r.status === 200).length, 1);
  assert.ok(results.every((r) => r.status === 200 || r.status === 401));
});

test('parallel guesses cannot exceed the per-challenge limit, and a new password step does not reset the account limit', async () => {
  const u = await withMfa();
  const first = await passwordStep(u.email);
  const wrong = await Promise.all(Array.from({ length: 8 }, () => verifyWith(first, { code: '000000' })));
  assert.equal(wrong.filter((r) => r.body.code === 'MFA_INVALID').length, 5, 'only 5 guesses per challenge');
  assert.ok(wrong.filter((r) => r.body.code !== 'MFA_INVALID').every((r) => r.body.code === 'MFA_EXPIRED'));

  const second = await passwordStep(u.email);
  const more = [];
  for (let i = 0; i < 5; i += 1) more.push(await verifyWith(second, { recoveryCode: 'aaaaa-bbbbb' }));
  assert.equal(more.at(-1).status, 429);
  assert.equal(more.at(-1).body.code, 'MFA_LOCKED');

  // Locked: even the right code (or a recovery code) is refused until the lock ends.
  const third = await passwordStep(u.email);
  const blocked = await verifyWith(third, { code: codeAt(u.secret) });
  assert.equal(blocked.status, 429);
  assert.equal((await verifyWith(third, { recoveryCode: u.recoveryCodes[0] })).status, 429);
  const stored = await User.findById(u.user.id).select('+mfaRecoveryCodes');
  assert.equal(stored.mfaRecoveryCodes.length, 8, 'recovery code not spent while locked');
});

test('a pending challenge dies on password reset, sign-out everywhere, role change and MFA reset', async () => {
  const u = await withMfa();
  const scenarios = [
    async () => request(app).post('/api/auth/logout').set(XHR).set(auth(u.token)), // sign-out everywhere (token still current)
    async () => User.updateOne({ _id: u.user.id }, { $inc: { tokenVersion: 1 } }), // what password reset/change do
    async () => User.updateOne({ _id: u.user.id }, { $set: { mfaEnabled: false } })
  ];
  for (const change of scenarios) {
    await User.updateOne({ _id: u.user.id }, { $set: { mfaEnabled: true }, $unset: { mfaLastStep: 1 } });
    const challenge = await passwordStep(u.email);
    await change();
    const res = await verifyWith(challenge, { code: codeAt(u.secret) });
    assert.equal(res.status, 401);
    assert.equal(cookieOf(res, 'ww_session'), undefined);
  }

  // A real password reset through the API.
  await User.updateOne({ _id: u.user.id }, { $set: { mfaEnabled: true }, $unset: { mfaLastStep: 1 } });
  const pending = await passwordStep(u.email);
  const resetToken = crypto.randomBytes(32).toString('hex');
  await User.updateOne({ _id: u.user.id }, { $set: { passwordResetTokenHash: crypto.createHash('sha256').update(resetToken).digest('hex'), passwordResetExpires: new Date(Date.now() + 60000) } });
  assert.equal((await request(app).post('/api/auth/reset-password').set(XHR).send({ token: resetToken, password: PASSWORD, confirmPassword: PASSWORD })).status, 200);
  assert.equal((await verifyWith(pending, { code: codeAt(u.secret) })).status, 401);

  // Role change through the admin API bumps the session version too.
  await User.updateOne({ _id: u.user.id }, { $set: { mfaEnabled: true, role: 'admin' }, $unset: { mfaLastStep: 1 } });
  const challenge = await passwordStep(u.email);
  const boss = await withMfa({ role: 'admin' });
  assert.equal((await request(app).patch(`/api/admin/users/${u.user.id}/role`).set(auth(boss.token)).send({ role: 'user' })).status, 200);
  assert.equal((await verifyWith(challenge, { code: codeAt(u.secret) })).status, 401);

  // An old challenge is replaced by the next password step.
  await User.updateOne({ _id: u.user.id }, { $unset: { mfaLastStep: 1 } });
  const older = await passwordStep(u.email);
  const newer = await passwordStep(u.email);
  assert.equal((await verifyWith(older, { code: codeAt(u.secret) })).body.code, 'MFA_EXPIRED');
  assert.equal((await verifyWith(newer, { code: codeAt(u.secret) })).status, 200);
});

test('setup is a short transaction: expires, dies with the session version, and limits guesses', async () => {
  const u = await verified();
  const start = () => request(app).post('/api/auth/mfa/setup').set(auth(u.token)).send({ password: PASSWORD });
  let s = await start();
  await User.updateOne({ _id: u.user.id }, { $set: { mfaPendingExpires: new Date(Date.now() - 1000) } });
  const expired = await request(app).post('/api/auth/mfa/enable').set(auth(u.token)).send({ code: codeAt(s.body.secret) });
  assert.equal(expired.body.code, 'MFA_SETUP_EXPIRED');

  s = await start();
  for (let i = 0; i < 5; i += 1) {
    assert.equal((await request(app).post('/api/auth/mfa/enable').set(auth(u.token)).send({ code: '000000' })).status, 400);
  }
  const afterLimit = await request(app).post('/api/auth/mfa/enable').set(auth(u.token)).send({ code: codeAt(s.body.secret) });
  assert.equal(afterLimit.body.code, 'MFA_SETUP_EXPIRED', 'right code refused after 5 wrong ones');

  // Two windows: only the latest setup can be confirmed.
  const a = await start();
  const b = await start();
  assert.equal((await request(app).post('/api/auth/mfa/enable').set(auth(u.token)).send({ code: codeAt(a.body.secret) })).status, 400);

  // A password change voids the pending setup.
  const changed = await request(app).put('/api/auth/password').set(auth(u.token)).send({ currentPassword: PASSWORD, newPassword: 'N3w!Passw0rd!', confirmPassword: 'N3w!Passw0rd!' });
  assert.equal(changed.status, 200);
  const fresh = decodeURIComponent(cookieOf(changed, 'ww_session').slice('ww_session='.length));
  const stale = await request(app).post('/api/auth/mfa/enable').set(auth(fresh)).send({ code: codeAt(b.body.secret) });
  assert.equal(stale.body.code, 'MFA_SETUP_EXPIRED');
});

test('parallel enable requests switch two-step sign-in on once', async () => {
  const u = await verified();
  const s = await request(app).post('/api/auth/mfa/setup').set(auth(u.token)).send({ password: PASSWORD });
  const code = codeAt(s.body.secret);
  const results = await Promise.all(Array.from({ length: 4 }, () => request(app).post('/api/auth/mfa/enable').set(auth(u.token)).send({ code })));
  assert.equal(results.filter((r) => r.status === 200).length, 1);
});

// ---- 3. Email verification ----

test('avatar uploads need a confirmed email, ordinary profile edits do not', async () => {
  const u = await registerUser(app);
  const edit = await request(app).put('/api/auth/profile').set(auth(u.token)).send({ name: 'New Name', bio: 'Hello' });
  assert.equal(edit.status, 200);
  const avatar = await request(app).put('/api/auth/profile').set(auth(u.token)).send({ avatarData: 'data:image/png;base64,AAAA' });
  assert.equal(avatar.status, 403);
  assert.equal(avatar.body.code, 'EMAIL_UNVERIFIED');
});

test('an unconfirmed account cannot edit a story that is already live', async () => {
  const u = await verified();
  const live = (await request(app).post('/api/posts').set(auth(u.token)).send(samplePost({ title: 'Already live' }))).body.post;
  const draft = (await request(app).post('/api/posts').set(auth(u.token)).send(samplePost({ title: 'Still a draft', isDraft: true }))).body.post;
  await User.updateOne({ _id: u.user.id }, { $set: { emailVerified: false } });
  const res = await request(app).put(`/api/posts/${live.slug}`).set(auth(u.token)).send({ content: 'Changed content '.repeat(10) });
  assert.equal(res.status, 403);
  assert.equal((await request(app).put(`/api/posts/${draft.slug}`).set(auth(u.token)).send({ title: 'Draft edit' })).status, 200);
  assert.equal((await request(app).put(`/api/posts/${draft.slug}`).set(auth(u.token)).send({ isDraft: false })).status, 403);
  assert.equal((await request(app).put(`/api/posts/${live.slug}`).set(auth(u.token)).send({ isDraft: true })).status, 200, 'unpublishing is allowed');
});

test('parallel resends issue one link; delivery failures are reported and release the cooldown', async () => {
  const u = await registerUser(app);
  assert.equal(u.user.emailVerified, false);
  await User.updateOne({ _id: u.user.id }, { $unset: { emailVerificationSentAt: 1 } });
  const before = sent.length;
  const results = await Promise.all(Array.from({ length: 5 }, () => request(app).post('/api/auth/verify-email/resend').set(auth(u.token))));
  assert.equal(results.filter((r) => r.status === 200).length, 1);
  assert.equal(results.filter((r) => r.status === 429).length, 4);
  assert.equal(sent.length - before, 1, 'exactly one email');

  await User.updateOne({ _id: u.user.id }, { $unset: { emailVerificationSentAt: 1 } });
  failDelivery = true;
  try {
    const failed = await request(app).post('/api/auth/verify-email/resend').set(auth(u.token));
    assert.equal(failed.status, 502);
    assert.equal(failed.body.code, 'EMAIL_DELIVERY_FAILED');
    const reg = await request(app).post('/api/auth/register').set(XHR).send({ name: 'Mail Down', email: `down-${Date.now()}@example.com`, password: PASSWORD, confirmPassword: PASSWORD });
    assert.equal(reg.status, 201);
    assert.equal(reg.body.verificationEmail, 'failed');
  } finally {
    failDelivery = false;
  }
  assert.equal((await request(app).post('/api/auth/verify-email/resend').set(auth(u.token))).status, 200, 'can retry right away');
});

test('fails closed when verification is required but email is not configured', async () => {
  const u = await registerUser(app);
  setTransporterForTests(null);
  try {
    const res = await request(app).post('/api/posts').set(auth(u.token)).send(samplePost());
    assert.equal(res.status, 503);
    assert.equal(res.body.code, 'EMAIL_NOT_CONFIGURED');
  } finally {
    setTransporterForTests(fake);
  }
});
