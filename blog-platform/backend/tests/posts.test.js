const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { setup, teardown, registerUser, auth, samplePost, request } = require('./helpers');

let app;
let alice;
let bob;
let admin;
let slug;

before(async () => {
  app = await setup();
  alice = await registerUser(app, { name: 'Alice' });
  bob = await registerUser(app, { name: 'Bob' });
  admin = await registerUser(app, { name: 'Admin', role: 'admin' });
});
after(teardown);

test('creating a post requires authentication', async () => {
  const res = await request(app).post('/api/posts').send(samplePost());
  assert.equal(res.status, 401);
});

test('author is always the authenticated user, never the request body', async () => {
  const res = await request(app).post('/api/posts').set(auth(alice.token)).send(samplePost({ author: bob.user.id, views: 999999, likes: [bob.user.id] }));
  assert.equal(res.status, 201);
  slug = res.body.post.slug;
  assert.equal(String(res.body.post.author._id), String(alice.user.id));
  assert.equal(res.body.post.views, 0);
  assert.equal(res.body.post.likesCount, 0);
});

test('public post responses never contain author email addresses', async () => {
  const res = await request(app).get(`/api/posts/${slug}`);
  assert.equal(res.status, 200);
  assert.equal(res.body.post.author.email, undefined);
  const list = await request(app).get('/api/posts');
  assert.ok(list.body.posts.every((p) => p.author.email === undefined));
  assert.ok(list.body.posts.every((p) => p.content === undefined), 'lists do not ship the full article body');
});

test('another user cannot edit or delete the post (BOLA)', async () => {
  const edit = await request(app).put(`/api/posts/${slug}`).set(auth(bob.token)).send({ title: 'Hijacked title here' });
  assert.equal(edit.status, 403);
  const del = await request(app).delete(`/api/posts/${slug}`).set(auth(bob.token));
  assert.equal(del.status, 403);
});

test('admin can edit any post', async () => {
  const res = await request(app).put(`/api/posts/${slug}`).set(auth(admin.token)).send({ title: 'Three slow days in Porto, revised' });
  assert.equal(res.status, 200);
});

test('unsafe URLs and non-allowlisted map embeds are rejected', async () => {
  const js = await request(app).post('/api/posts').set(auth(alice.token)).send(samplePost({ coverImage: 'javascript:alert(1)' }));
  assert.equal(js.status, 400);
  const iframe = await request(app).post('/api/posts').set(auth(alice.token)).send(
    samplePost({ destination: { country: 'Portugal', mapEmbedUrl: 'https://evil.example/phish' } })
  );
  assert.equal(iframe.status, 400);
  const ok = await request(app).post('/api/posts').set(auth(alice.token)).send(
    samplePost({ title: 'Map test story', destination: { country: 'Portugal', mapEmbedUrl: 'https://www.google.com/maps/embed?pb=abc' } })
  );
  assert.equal(ok.status, 201);
});

test('drafts are hidden from everyone except the author and admins', async () => {
  const draft = await request(app).post('/api/posts').set(auth(alice.token)).send(samplePost({ title: 'Secret draft story', isDraft: true }));
  assert.equal(draft.status, 201);
  const draftSlug = draft.body.post.slug;
  assert.equal((await request(app).get(`/api/posts/${draftSlug}`)).status, 404);
  assert.equal((await request(app).get(`/api/posts/${draftSlug}`).set(auth(bob.token))).status, 404);
  assert.equal((await request(app).get(`/api/posts/${draftSlug}`).set(auth(alice.token))).status, 200);
  assert.equal((await request(app).get(`/api/posts/${draftSlug}`).set(auth(admin.token))).status, 200);
  const list = await request(app).get('/api/posts?limit=50');
  assert.ok(!list.body.posts.some((p) => p.slug === draftSlug));
});

test('pagination is bounded', async () => {
  const res = await request(app).get('/api/posts?limit=100000');
  assert.equal(res.status, 400);
});

test('query parameter injection is treated as plain text', async () => {
  const res = await request(app).get('/api/posts?category[$ne]=x');
  assert.equal(res.status, 200);
  const arr = await request(app).get('/api/posts?category=a&category=b');
  assert.ok([200, 400].includes(arr.status));
});

test('like and bookmark toggle atomically and report viewer state', async () => {
  const like = await request(app).post(`/api/posts/${slug}/like`).set(auth(bob.token));
  assert.equal(like.body.isLiked, true);
  assert.equal(like.body.likesCount, 1);
  const bm = await request(app).post(`/api/posts/${slug}/bookmark`).set(auth(bob.token));
  assert.equal(bm.body.isBookmarked, true);
  const view = await request(app).get(`/api/posts/${slug}`).set(auth(bob.token));
  assert.equal(view.body.viewer.isLiked, true);
  assert.equal(view.body.viewer.isBookmarked, true);
  assert.equal(view.body.viewer.canEdit, false);
  const unlike = await request(app).post(`/api/posts/${slug}/like`).set(auth(bob.token));
  assert.equal(unlike.body.likesCount, 0);
});

test('search finds published posts and validates the query', async () => {
  const res = await request(app).get('/api/search?q=porto');
  assert.equal(res.status, 200);
  assert.ok(res.body.pagination.total >= 1);
  assert.equal((await request(app).get('/api/search?q=')).status, 400);
  assert.equal((await request(app).get(`/api/search?q=${'a'.repeat(500)}`)).status, 400);
});

test('comments: owner can delete, stranger cannot, post author can moderate', async () => {
  const post = await request(app).get(`/api/posts/${slug}`);
  const postId = post.body.post._id;
  const c = await request(app).post('/api/comments').set(auth(bob.token)).send({ postId, comment: 'Lovely route!' });
  assert.equal(c.status, 201);
  assert.equal(c.body.comment.userId.email, undefined);
  const stranger = await registerUser(app);
  assert.equal((await request(app).delete(`/api/comments/${c.body.comment._id}`).set(auth(stranger.token))).status, 403);
  assert.equal((await request(app).put(`/api/comments/${c.body.comment._id}`).set(auth(alice.token)).send({ comment: 'edited' })).status, 403);
  assert.equal((await request(app).delete(`/api/comments/${c.body.comment._id}`).set(auth(alice.token))).status, 200);
});

test('collections are private to their owner (IDOR)', async () => {
  const post = await request(app).get(`/api/posts/${slug}`);
  const created = await request(app).post('/api/collections').set(auth(alice.token)).send({ name: 'Portugal' });
  assert.equal(created.status, 201);
  const id = created.body.collection._id;
  const steal = await request(app).post('/api/collections/add-post').set(auth(bob.token)).send({ collectionId: id, postId: post.body.post._id });
  assert.equal(steal.status, 404);
  assert.equal((await request(app).delete(`/api/collections/${id}`).set(auth(bob.token))).status, 404);
  const bobs = await request(app).get('/api/collections').set(auth(bob.token));
  assert.equal(bobs.body.collections.length, 0);
});

test('deleting a post removes its comments and bookmarks', async () => {
  const res = await request(app).delete(`/api/posts/${slug}`).set(auth(alice.token));
  assert.equal(res.status, 200);
  const profile = await request(app).get('/api/auth/profile').set(auth(bob.token));
  assert.equal(profile.body.user.bookmarks.length, 0);
});
