/**
 * Comment Controller
 * Handles blog post comments
 */

const Comment = require('../models/Comment');
const Post = require('../models/Post');

// Create comment
exports.createComment = async (req, res, next) => {
  try {
    const { postId, comment } = req.body;

    // Check if post exists
    const post = await Post.findById(postId);
    if (!post) {
      return res.status(404).json({
        success: false,
        message: 'Post not found'
      });
    }

    const newComment = new Comment({
      postId,
      userId: req.userId,
      comment
    });

    await newComment.save();
    await newComment.populate('userId', 'name email avatar');

    res.status(201).json({
      success: true,
      message: 'Comment added successfully',
      comment: newComment
    });
  } catch (error) {
    next(error);
  }
};

// Get comments for a post
exports.getCommentsByPost = async (req, res, next) => {
  try {
    const { postId } = req.params;
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    // Check if post exists
    const post = await Post.findById(postId);
    if (!post) {
      return res.status(404).json({
        success: false,
        message: 'Post not found'
      });
    }

    const comments = await Comment.find({ postId })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate('userId', 'name email avatar');

    const total = await Comment.countDocuments({ postId });

    res.json({
      success: true,
      comments,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    next(error);
  }
};

// Update comment
exports.updateComment = async (req, res, next) => {
  try {
    const { commentId } = req.params;
    const { comment } = req.body;

    const existingComment = await Comment.findById(commentId);
    if (!existingComment) {
      return res.status(404).json({
        success: false,
        message: 'Comment not found'
      });
    }

    // Check if user is comment author
    if (existingComment.userId.toString() !== req.userId) {
      return res.status(403).json({
        success: false,
        message: 'You do not have permission to update this comment'
      });
    }

    existingComment.comment = comment || existingComment.comment;
    await existingComment.save();

    res.json({
      success: true,
      message: 'Comment updated successfully',
      comment: existingComment
    });
  } catch (error) {
    next(error);
  }
};

// Delete comment
exports.deleteComment = async (req, res, next) => {
  try {
    const { commentId } = req.params;

    const comment = await Comment.findById(commentId);
    if (!comment) {
      return res.status(404).json({
        success: false,
        message: 'Comment not found'
      });
    }

    // Check if user is comment author or admin
    if (comment.userId.toString() !== req.userId && req.user?.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'You do not have permission to delete this comment'
      });
    }

    await Comment.findByIdAndDelete(commentId);

    res.json({
      success: true,
      message: 'Comment deleted successfully'
    });
  } catch (error) {
    next(error);
  }
};

// Toggle like on comment
exports.toggleCommentLike = async (req, res, next) => {
  try {
    const { commentId } = req.params;

    const comment = await Comment.findById(commentId);
    if (!comment) {
      return res.status(404).json({
        success: false,
        message: 'Comment not found'
      });
    }

    const userIndex = comment.likes.indexOf(req.userId);
    if (userIndex > -1) {
      comment.likes.splice(userIndex, 1);
    } else {
      comment.likes.push(req.userId);
    }

    await comment.save();

    res.json({
      success: true,
      message: userIndex > -1 ? 'Like removed' : 'Comment liked',
      likes: comment.likes.length,
      isLiked: userIndex === -1
    });
  } catch (error) {
    next(error);
  }
};
