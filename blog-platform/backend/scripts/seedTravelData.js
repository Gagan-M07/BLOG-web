/* eslint-disable no-console */
require('dotenv').config();

const { connectDB, disconnectDB } = require('../src/config/db');
const User = require('../src/models/User');
const Post = require('../src/models/Post');
const { seedUsers, seedPosts } = require('../src/data/travelSeedData');
const { travelPostDetailsBySlug } = require('../src/data/travelPostDetails');

const ensureUser = async (userData) => {
  const existing = await User.findOne({ email: userData.email });

  if (existing) {
    existing.name = userData.name;
    existing.bio = userData.bio;
    existing.avatar = userData.avatar;
    if (userData.role) {
      existing.role = userData.role;
    }
    await existing.save();
    return { user: existing, created: false };
  }

  const user = new User(userData);
  await user.save();
  return { user, created: true };
};

const upsertPost = async (postData, userMap) => {
  const enrichedDetails = travelPostDetailsBySlug[postData.slug] || {};
  const author = userMap.get(postData.authorEmail);
  if (!author) {
    throw new Error(`Missing author for post ${postData.slug}`);
  }

  const likedByIds = (postData.likedByEmails || [])
    .map((email) => userMap.get(email))
    .filter(Boolean)
    .map((user) => user._id);

  const payload = {
    title: postData.title,
    slug: postData.slug,
    content: enrichedDetails.content || postData.content,
    excerpt: enrichedDetails.excerpt || postData.excerpt,
    author: author._id,
    tags: enrichedDetails.tags || postData.tags || [],
    category: enrichedDetails.category || postData.category || '',
    coverImage: postData.coverImage || null,
    views: Number(postData.views || 0),
    likes: likedByIds,
    isDraft: false,
    createdAt: postData.createdAt ? new Date(postData.createdAt) : undefined
  };

  const existing = await Post.findOne({ slug: postData.slug });
  if (existing) {
    Object.assign(existing, payload);
    await existing.save();
    return false;
  }

  const post = new Post(payload);
  await post.save();
  return true;
};

const run = async () => {
  if (!process.env.MONGO_URI) {
    throw new Error('MONGO_URI is required to run travel data seed');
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
    const created = await upsertPost(postData, userMap);
    if (created) createdPosts += 1;
  }

  console.log(`Seed complete. Users created: ${createdUsers}, posts created: ${createdPosts}.`);
  await disconnectDB();
};

run()
  .then(() => process.exit(0))
  .catch(async (error) => {
    console.error('Failed to seed travel data:', error.message);
    try {
      await disconnectDB();
    } catch (disconnectError) {
      console.error('Failed to disconnect cleanly:', disconnectError.message);
    }
    process.exit(1);
  });
