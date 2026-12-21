const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');

process.env.ENABLE_RATE_LIMIT_IN_TEST = 'true';
// This suite simulates the former hosted proxy, not the local runtime.
process.env.TRUST_PROXY = '1';
process.env.GATEWAY_SECRET = 'gw_' + 'a1'.repeat(20);

const { setup, teardown, request } = require('./helpers');
const { resolveClientIp } = require('../src/lib/clientIp');

const XHR = { 'X-Requested-With': 'XMLHttpRequest' };
const SECRET = process.env.GATEWAY_SECRET;
let app;

before(async () => { app = await setup(); });
after(async () => {
  delete process.env.ENABLE_RATE_LIMIT_IN_TEST;
  delete process.env.GATEWAY_SECRET;
  await teardown();
});

// Render's load balancer appends the address that connected to it as the last X-Forwarded-For entry.
// With "trust proxy" = 1 that last entry is req.ip; anything before it is client-controlled.
const hit = (headers) => request(app).post('/api/auth/mfa/verify').set(XHR).set(headers).send({ code: '123456' });

test('direct callers cannot dodge limits by rotating X-Forwarded-For', async () => {
  for (let i = 0; i < 10; i += 1) {
    assert.equal((await hit({ 'X-Forwarded-For': `10.0.0.${i}, 203.0.113.7`, 'X-Vercel-Forwarded-For': `10.1.1.${i}` })).status, 401);
  }
  const blocked = await hit({ 'X-Forwarded-For': '10.9.9.9, 203.0.113.7', 'X-Real-IP': '10.8.8.8' });
  assert.equal(blocked.status, 429, 'same real peer, same bucket');
  assert.equal((await hit({ 'X-Forwarded-For': '203.0.113.8' })).status, 401, 'a different real peer has its own bucket');
});

test('a wrong gateway secret is ignored', async () => {
  for (let i = 0; i < 10; i += 1) {
    await hit({ 'X-Forwarded-For': '198.51.100.1', 'x-ww-gateway': 'wrong-secret', 'X-Vercel-Forwarded-For': `192.0.2.${i}` });
  }
  const res = await hit({ 'X-Forwarded-For': '198.51.100.1', 'x-ww-gateway': 'wrong-secret', 'X-Vercel-Forwarded-For': '192.0.2.200' });
  assert.equal(res.status, 429);
});

test('through the Vercel gateway each visitor gets their own bucket', async () => {
  // All of these arrive from the same Vercel egress address.
  const viaVercel = (visitor) => ({ 'X-Forwarded-For': `${visitor}, 76.76.21.21`, 'x-ww-gateway': SECRET, 'X-Vercel-Forwarded-For': visitor });
  for (let i = 0; i < 10; i += 1) assert.equal((await hit(viaVercel('192.0.2.10'))).status, 401);
  assert.equal((await hit(viaVercel('192.0.2.10'))).status, 429, 'the noisy visitor is limited');
  assert.equal((await hit(viaVercel('192.0.2.11'))).status, 401, 'other visitors behind the same Vercel address are not');
});

test('health reports how the visitor IP was resolved without exposing it or the secret', async () => {
  const direct = await request(app).get('/api/health').set('X-Forwarded-For', '203.0.113.50');
  assert.equal(direct.body.clientIpSource, 'direct');
  const gw = await request(app).get('/api/health').set({ 'X-Forwarded-For': '203.0.113.51', 'x-ww-gateway': SECRET, 'X-Vercel-Forwarded-For': '192.0.2.99' });
  assert.equal(gw.body.clientIpSource, 'gateway');
  assert.ok(!JSON.stringify(gw.body).includes('192.0.2.99'));
});

test('resolveClientIp only trusts a well-formed IP from the gateway', () => {
  const req = (headers) => ({ ip: '203.0.113.1', headers });
  assert.deepEqual(resolveClientIp(req({ 'x-ww-gateway': SECRET, 'x-vercel-forwarded-for': 'not-an-ip' })), { ip: '203.0.113.1', via: 'gateway-without-ip' });
  assert.deepEqual(resolveClientIp(req({ 'x-ww-gateway': SECRET, 'x-real-ip': '2001:db8::1' })), { ip: '2001:db8::1', via: 'gateway' });
  assert.deepEqual(resolveClientIp(req({ 'x-vercel-forwarded-for': '192.0.2.1' })), { ip: '203.0.113.1', via: 'direct' });
  assert.deepEqual(resolveClientIp(req({ 'x-ww-gateway': [SECRET], 'x-real-ip': '192.0.2.1' })), { ip: '203.0.113.1', via: 'direct' });
});
