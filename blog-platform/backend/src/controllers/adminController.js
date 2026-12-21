/**
 * Admin-only endpoints. Every route using this controller is mounted behind
 * authMiddleware + adminOnly, and adminOnly checks the role read fresh from the database.
 */

const User = require('../models/User');
const Post = require('../models/Post');
const Comment = require('../models/Comment');
const NewsletterSubscriber = require('../models/NewsletterSubscriber');
const { LIST_FIELDS } = require('./postController');
const { asyncHandler, pagination, paginationMeta, queryString, escapeRegex } = require('../utils/http');

exports.getStats = asyncHandler(async (req, res) => {
  const since = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
  const [users, admins, published, drafts, comments, subscribers, newUsers30d, newPosts30d] = await Promise.all([
    User.countDocuments(),
    User.countDocuments({ role: 'admin' }),
    Post.countDocuments({ isDraft: false }),
    Post.countDocuments({ isDraft: true }),
    Comment.countDocuments(),
    NewsletterSubscriber.countDocuments({ isSubscribed: true }),
    User.countDocuments({ createdAt: { $gte: since } }),
    Post.countDocuments({ createdAt: { $gte: since } })
  ]);
  res.json({ success: true, stats: { users, admins, published, drafts, comments, subscribers, newUsers30d, newPosts30d } });
});

exports.listUsers = asyncHandler(async (req, res) => {
  const { page, limit, skip } = pagination(req.query, { defaultLimit: 20, maxLimit: 100 });
  const q = queryString(req.query.q, 80);
  const filter = q
    ? { $or: [{ name: { $regex: escapeRegex(q), $options: 'i' } }, { email: { $regex: escapeRegex(q), $options: 'i' } }] }
    : {};
  const [users, total] = await Promise.all([
    User.find(filter).select('name email role avatar createdAt').sort({ createdAt: -1 }).skip(skip).limit(limit),
    User.countDocuments(filter)
  ]);
  res.json({ success: true, users, pagination: paginationMeta(page, limit, total) });
});

exports.updateUserRole = asyncHandler(async (req, res) => {
  const { userId } = req.params;
  const { role } = req.body;
  if (userId === req.userId) {
    return res.status(400).json({ success: false, message: 'You cannot change your own role' });
  }
  if (role !== 'user') {
    return res.status(403).json({ success: false, message: 'Admin grants require the server-side make-admin command' });
  }
  // Bumping tokenVersion signs the account out everywhere and voids any pending two-step sign-in.
  const user = await User.findByIdAndUpdate(userId, { $set: { role }, $inc: { tokenVersion: 1 } }, { returnDocument: 'after', runValidators: true }).select('name email role createdAt');
  if (!user) return res.status(404).json({ success: false, message: 'User not found' });
  res.json({ success: true, message: `Role updated to ${role}`, user });
});

exports.listPosts = asyncHandler(async (req, res) => {
  const { page, limit, skip } = pagination(req.query, { defaultLimit: 20, maxLimit: 100 });
  const status = queryString(req.query.status);
  const q = queryString(req.query.q, 80);
  const filter = {};
  if (status === 'draft') filter.isDraft = true;
  if (status === 'published') filter.isDraft = false;
  if (q) filter.title = { $regex: escapeRegex(q), $options: 'i' };

  const [posts, total] = await Promise.all([
    Post.find(filter).select(LIST_FIELDS).sort({ createdAt: -1 }).skip(skip).limit(limit),
    Post.countDocuments(filter)
  ]);
  res.json({ success: true, posts, pagination: paginationMeta(page, limit, total) });
});

exports.listComments = asyncHandler(async (req, res) => {
  const { page, limit, skip } = pagination(req.query, { defaultLimit: 20, maxLimit: 100 });
  const [comments, total] = await Promise.all([
    Comment.find().sort({ createdAt: -1 }).skip(skip).limit(limit).populate({ path: 'postId', select: 'title slug', options: { skipAuthorPopulate: true } }),
    Comment.countDocuments()
  ]);
  res.json({ success: true, comments, pagination: paginationMeta(page, limit, total) });
});
