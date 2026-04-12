/**
 * Comment Routes
 */

const express = require('express');
const router = express.Router();
const {
  createComment,
  getCommentsByPost,
  updateComment,
  deleteComment,
  toggleCommentLike
} = require('../controllers/commentController');
const { authMiddleware } = require('../middleware/authMiddleware');
const { validateComment, validateCommentCreate, validateMongoIdParam, validate } = require('../middleware/validationMiddleware');

// Public route
router.get('/:postId', validateMongoIdParam('postId', 'Post ID'), validate, getCommentsByPost);

// Protected routes
router.post('/', authMiddleware, validateCommentCreate, validate, createComment);
router.put('/:commentId', authMiddleware, ...validateMongoIdParam('commentId', 'Comment ID'), validateComment, validate, updateComment);
router.delete('/:commentId', authMiddleware, ...validateMongoIdParam('commentId', 'Comment ID'), validate, deleteComment);

// Comment interactions
router.post('/:commentId/like', authMiddleware, ...validateMongoIdParam('commentId', 'Comment ID'), validate, toggleCommentLike);

module.exports = router;
