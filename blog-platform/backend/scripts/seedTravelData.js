/* eslint-disable no-console */
/**
 * Seeds sample authors and travel stories for local development and demos.
 *
 * - Refuses to run when NODE_ENV=production or MongoDB is non-local unless ALLOW_PRODUCTION_SEED=true.
 * - Sample authors get a random password that is never printed, so they cannot
 *   be used to sign in. No sample account is ever an admin.
 * - Existing posts with the same slug are updated in place; nothing is deleted.
 */
require('dotenv').config();

const crypto = require('crypto');
const { connectDB, disconnectDB } = require('../src/config/db');
const User = require('../src/models/User');
const Post = require('../src/models/Post');
const { seedUsers, seedPosts } = require('../src/data/travelSeedData');
const { travelPostDetailsBySlug } = require('../src/data/travelPostDetails');

const randomPassword = () => `${crypto.randomBytes(24).toString('base64url')}aA1!`;

const ensureUser = async (userData) => {
  const existing = await User.findOne({ email: userData.email });
  if (existing) {
    existing.name = userData.name;
    existing.bio = userData.bio;
    existing.avatar = userData.avatar;
    await existing.save();
    return { user: existing, created: false };
  }
  const user = await User.create({ ...userData, role: 'user', password: randomPassword() });
  return { user, created: true };
};

const upsertPost = async (postData, userMap) => {
  const details = travelPostDetailsBySlug[postData.slug] || {};
  const author = userMap.get(postData.authorEmail);
  if (!author) throw new Error(`Missing author for post ${postData.slug}`);

  const payload = {
    title: postData.title,
    slug: postData.slug,
    content: details.content || postData.content,
    excerpt: details.excerpt || postData.excerpt,
    author: author._id,
    tags: details.tags || postData.tags || [],
    category: details.category || postData.category || '',
    destination: postData.destination || details.destination || undefined,
    travelType: postData.travelType || details.travelType || 'guide',
    coverImage: postData.coverImage || null,
    coverImageAlt: postData.coverImageAlt || postData.title,
    isDraft: false,
    createdAt: postData.createdAt ? new Date(postData.createdAt) : undefined,
    publishedAt: postData.createdAt ? new Date(postData.createdAt) : undefined
  };

  const existing = await Post.findOne({ slug: postData.slug });
  if (existing) {
    Object.assign(existing, payload);
    await existing.save();
    return false;
  }
  await Post.create(payload);
  return true;
};

const run = async () => {
  if (!process.env.MONGO_URI) throw new Error('MONGO_URI is required');
  const local = /^mongodb:\/\/(?:localhost|127\.0\.0\.1|\[::1\])(?::\d+)?\//i.test(process.env.MONGO_URI);
  if ((process.env.NODE_ENV === 'production' || !local) && process.env.ALLOW_PRODUCTION_SEED !== 'true') {
    throw new Error('Refusing to seed production or a non-local database. Set ALLOW_PRODUCTION_SEED=true if you really mean it.');
  }

  await connectDB(process.env.MONGO_URI);
  const userMap = new Map();
  let createdUsers = 0;
  let createdPosts = 0;

  for (const userData of seedUsers) {
    const { user, created } = await ensureUser(userData);
    userMap.set(user.email, user);
    if (created) createdUsers += 1;
  }
  for (const postData of seedPosts) {
    if (await upsertPost(postData, userMap)) createdPosts += 1;
  }

  console.log(`Seed complete. Users created: ${createdUsers}, posts created: ${createdPosts}.`);
  await disconnectDB();
};

run()
  .then(() => process.exit(0))
  .catch(async (error) => {
    console.error('Seed failed:', error.message);
    await disconnectDB().catch(() => {});
    process.exit(1);
  });
