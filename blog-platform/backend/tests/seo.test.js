const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { setup, teardown, registerUser, auth, samplePost, request } = require('./helpers');
const { resetSitemapCache } = require('../src/controllers/seoController');

let app;
let published;
let draft;

before(async () => {
  app = await setup();
  const writer = await registerUser(app, { name: 'Writer' });
  published = (await request(app).post('/api/posts').set(auth(writer.token)).send(samplePost({ title: 'Published <story> & more' }))).body.post;
  draft = (await request(app).post('/api/posts').set(auth(writer.token)).send(samplePost({ title: 'Secret draft story', isDraft: true }))).body.post;
  resetSitemapCache();
});
after(teardown);

test('sitemap lists published stories only, as escaped XML', async () => {
  const res = await request(app).get('/api/seo/sitemap.xml');
  assert.equal(res.status, 200);
  assert.match(res.headers['content-type'], /application\/xml/);
  assert.ok(res.text.includes(`/post/${published.slug}`));
  assert.ok(!res.text.includes(draft.slug));
  assert.ok(!res.text.includes('<story>'));
});

test('robots.txt points to the sitemap and keeps private areas out', async () => {
  const res = await request(app).get('/api/seo/robots.txt');
  assert.equal(res.status, 200);
  assert.match(res.text, /Sitemap: .*\/sitemap\.xml/);
  assert.match(res.text, /Disallow: \/admin/);
});
