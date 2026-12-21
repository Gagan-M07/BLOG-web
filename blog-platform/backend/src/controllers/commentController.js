/**
 * Comment controller.
 */

const Comment = require('../models/Comment');
const Post = require('../models/Post');
const { canManageResource, adminNeedsMfa } = require('../lib/access');
const { asyncHandler, pagination, paginationMeta } = require('../utils/http');

exports.createComment = asyncHandler(async (req, res) => {
  const { postId, comment } = req.body;
  const post = await Post.exists({ _id: postId, isDraft: false });
  if (!post) return res.status(404).json({ success: false, message: 'Story not found' });

  const created = await Comment.create({ postId, userId: req.userId, comment });
  await created.populate({ path: 'userId', select: 'name avatar' });
  res.status(201).json({ success: true, message: 'Comment added', comment: created });
});

exports.getCommentsByPost = asyncHandler(async (req, res) => {
  const { postId } = req.params;
  const { page, limit, skip } = pagination(req.query, { defaultLimit: 10, maxLimit: 50 });

  const post = await Post.exists({ _id: postId, isDraft: false });
  if (!post) return res.status(404).json({ success: false, message: 'Story not found' });

  const [comments, total] = await Promise.all([
    Comment.find({ postId }).sort({ createdAt: -1 }).skip(skip).limit(limit),
    Comment.countDocuments({ postId })
  ]);

  res.json({ success: true, comments, pagination: paginationMeta(page, limit, total) });
});

exports.updateComment = asyncHandler(async (req, res) => {
  const existing = await Comment.findById(req.params.commentId).setOptions({ skipUserPopulate: true });
  if (!existing) return res.status(404).json({ success: false, message: 'Comment not found' });
  if (String(existing.userId) !== req.userId) {
    return res.status(403).json({ success: false, message: 'You can only edit your own comments' });
  }
  existing.comment = req.body.comment;
  await existing.save();
  await existing.populate({ path: 'userId', select: 'name avatar' });
  res.json({ success: true, message: 'Comment updated', comment: existing });
});

exports.deleteComment = asyncHandler(async (req, res) => {
  const comment = await Comment.findById(req.params.commentId).setOptions({ skipUserPopulate: true });
  if (!comment) return res.status(404).json({ success: false, message: 'Comment not found' });

  // Allowed: the comment's author, the author of the story it belongs to (moderation), or an admin.
  let allowed = canManageResource(comment.userId, req.user);
  if (!allowed) {
    allowed = Boolean(await Post.exists({ _id: comment.postId, author: req.userId }));
  }
  if (!allowed) {
    if (adminNeedsMfa(req.user)) {
      return res.status(403).json({ success: false, code: 'MFA_SETUP_REQUIRED', message: 'Turn on two-step sign-in in your account settings to moderate comments.' });
    }
    return res.status(403).json({ success: false, message: 'You do not have permission to delete this comment' });
  }

  await Comment.deleteOne({ _id: comment._id });
  res.json({ success: true, message: 'Comment deleted' });
});

exports.toggleCommentLike = asyncHandler(async (req, res) => {
  const comment = await Comment.findById(req.params.commentId).select('likes postId').setOptions({ skipUserPopulate: true });
  if (!comment) return res.status(404).json({ success: false, message: 'Comment not found' });

  if (!await Post.exists({ _id: comment.postId, isDraft: false })) {
    return res.status(404).json({ success: false, message: 'Story not found' });
  }
  const isLiked = comment.likes.some((id) => String(id) === req.userId);
  const updated = await Comment.findByIdAndUpdate(
    comment._id,
    isLiked ? { $pull: { likes: req.userId } } : { $addToSet: { likes: req.userId } },
    { returnDocument: 'after', projection: { likes: 1 } }
  ).setOptions({ skipUserPopulate: true });

  if (!updated) return res.status(404).json({ success: false, message: 'Comment not found' });
  res.json({ success: true, isLiked: !isLiked, likesCount: updated.likes.length });
});
