/* eslint-disable no-console */
require('dotenv').config();
const { assertLocalDatabase } = require('../src/config/localPortfolio');

const { connectDB, disconnectDB } = require('../src/config/db');
require('../src/models/User');
const Post = require('../src/models/Post');
const { travelPostDetailsBySlug } = require('../src/data/travelPostDetails');

const run = async () => {
  assertLocalDatabase();
  if (!process.env.MONGO_URI) {
    throw new Error('MONGO_URI is required to run travel post enrichment');
  }

  await connectDB(process.env.MONGO_URI);

  const slugs = Object.keys(travelPostDetailsBySlug);
  const posts = await Post.find({ slug: { $in: slugs } });

  let updatedCount = 0;

  for (const post of posts) {
    const details = travelPostDetailsBySlug[post.slug];
    if (!details) continue;

    if (details.excerpt) post.excerpt = details.excerpt;
    if (details.category) post.category = details.category;
    if (Array.isArray(details.tags) && details.tags.length > 0) {
      post.tags = details.tags;
    }
    post.content = details.content;

    await post.save();
    updatedCount += 1;
  }

  const missingSlugs = slugs.filter(
    (slug) => !posts.some((post) => post.slug === slug)
  );

  console.log(`Travel post enrichment complete. Updated posts: ${updatedCount}.`);
  if (missingSlugs.length > 0) {
    console.log(`No matching post found for slugs: ${missingSlugs.join(', ')}`);
  }

  await disconnectDB();
};

run()
  .then(() => process.exit(0))
  .catch(async (error) => {
    console.error('Failed to enrich travel posts:', error.message);
    try {
      await disconnectDB();
    } catch (disconnectError) {
      console.error('Failed to disconnect cleanly:', disconnectError.message);
    }
    process.exit(1);
  });
