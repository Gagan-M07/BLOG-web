const { test } = require('node:test');
const assert = require('node:assert/strict');
const { isPortfolioUri, assertLocalRuntime, assertLocalDatabase, localHostOnly, LOOPBACK_HOST } = require('../src/config/localPortfolio');
const env = { NODE_ENV: 'development', MONGO_URI: 'mongodb://127.0.0.1:27017/wander_world_portfolio', JWT_SECRET: 'a'.repeat(96), TRUST_PROXY: '0' };

test('portfolio database is local and isolated from real data', () => {
  assert.equal(LOOPBACK_HOST, '127.0.0.1');
  assert.ok(isPortfolioUri(env.MONGO_URI));
  assert.doesNotThrow(() => assertLocalDatabase(env));
  for (const uri of ['mongodb+srv://example.invalid/wander_world_portfolio', 'mongodb://example.invalid/wander_world_portfolio', 'mongodb://127.0.0.1:27017/blogDB', 'mongodb://127.0.0.1:27017/wander_world_portfolio?replicaSet=remote']) {
    assert.throws(() => assertLocalDatabase({ ...env, MONGO_URI: uri }));
  }
});
test('startup denies external deployment, proxy trust, weak secrets and remote origins', () => {
  assert.doesNotThrow(() => assertLocalRuntime(env));
  for (const override of [{ NODE_ENV: 'production' }, { PORT: '8080' }, { RENDER: 'true' }, { VERCEL: 'true' }, { TRUST_PROXY: '1' }, { GATEWAY_SECRET: 'secret' }, { JWT_SECRET: 'replace-with-a-long-random-string' }, { CORS_ORIGIN: 'https://example.invalid' }, { FRONTEND_URL: 'https://example.invalid' }, { REQUIRE_ADMIN_MFA: 'true' }]) {
    assert.throws(() => assertLocalRuntime({ ...env, ...override }));
  }
});
test('host guard refuses unknown hosts and allows localhost', () => {
  for (const host of ['127.0.0.1:5000', 'localhost:5000', 'example.invalid', '127.0.0.1.example.invalid']) {
    let passed = false, status;
    const res = { status: (value) => { status = value; return res; }, json() {} };
    localHostOnly({ headers: { host } }, res, () => { passed = true; });
    assert.equal(passed, host === '127.0.0.1:5000' || host === 'localhost:5000');
    if (!passed) assert.equal(status, 403);
  }
});
