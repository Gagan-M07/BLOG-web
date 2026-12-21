/**
 * Collections: private, user-owned lists of saved stories.
 * Every query is scoped to { user: req.userId } so one user can never read or
 * change another user's collections (prevents IDOR/BOLA).
 */

const Collection = require('../models/Collection');
const Post = require('../models/Post');
const { asyncHandler } = require('../utils/http');

const POST_FIELDS = 'slug title excerpt coverImage coverImageAlt destination travelType readingTime createdAt';
const MAX_COLLECTIONS = 50;
const MAX_POSTS_PER_COLLECTION = 200;

const populatePosts = (query) => query.populate({ path: 'posts', match: { isDraft: false }, select: POST_FIELDS });

exports.createCollection = asyncHandler(async (req, res) => {
  const count = await Collection.countDocuments({ user: req.userId });
  if (count >= MAX_COLLECTIONS) {
    return res.status(400).json({ success: false, message: `You can create up to ${MAX_COLLECTIONS} collections` });
  }
  const { name, description, color } = req.body;
  const collection = await Collection.create({ user: req.userId, name, description: description || '', color: color || undefined });
  res.status(201).json({ success: true, message: 'Collection created', collection });
});

exports.getCollections = asyncHandler(async (req, res) => {
  const collections = await populatePosts(Collection.find({ user: req.userId }).sort({ createdAt: -1 }));
  res.json({ success: true, collections });
});

exports.addPostToCollection = asyncHandler(async (req, res) => {
  const { collectionId, postId } = req.body;
  const post = await Post.exists({ _id: postId, isDraft: false });
  if (!post) return res.status(404).json({ success: false, message: 'Story not found' });

  const collection = await populatePosts(
    Collection.findOneAndUpdate(
      { _id: collectionId, user: req.userId, [`posts.${MAX_POSTS_PER_COLLECTION - 1}`]: { $exists: false } },
      { $addToSet: { posts: postId } },
      { returnDocument: 'after' }
    )
  );
  if (!collection) return res.status(404).json({ success: false, message: 'Collection not found or full' });
  res.json({ success: true, message: 'Added to collection', collection });
});

exports.removePostFromCollection = asyncHandler(async (req, res) => {
  const { collectionId, postId } = req.body;
  const collection = await populatePosts(
    Collection.findOneAndUpdate({ _id: collectionId, user: req.userId }, { $pull: { posts: postId } }, { returnDocument: 'after' })
  );
  if (!collection) return res.status(404).json({ success: false, message: 'Collection not found' });
  res.json({ success: true, message: 'Removed from collection', collection });
});

exports.deleteCollection = asyncHandler(async (req, res) => {
  const result = await Collection.findOneAndDelete({ _id: req.params.collectionId, user: req.userId });
  if (!result) return res.status(404).json({ success: false, message: 'Collection not found' });
  res.json({ success: true, message: 'Collection deleted' });
});
