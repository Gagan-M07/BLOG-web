const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');

process.env.ENABLE_RATE_LIMIT_IN_TEST = 'true';
const { setup, teardown, request } = require('./helpers');

let app;
before(async () => { app = await setup(); });
after(async () => {
  delete process.env.ENABLE_RATE_LIMIT_IN_TEST;
  await teardown();
});

test('repeated failed logins for one account are throttled', async () => {
  let last;
  for (let i = 0; i < 10; i += 1) {
    last = await request(app).post('/api/auth/login').set('X-Requested-With', 'XMLHttpRequest').send({ email: 'target@example.com', password: `Wrong!Pass${i}` });
  }
  assert.equal(last.status, 429);
  assert.match(last.body.message, /Too many/);
  assert.ok(last.headers.ratelimit || last.headers['ratelimit-policy']);
});
