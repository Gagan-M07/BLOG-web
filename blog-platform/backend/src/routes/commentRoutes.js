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
const { validateComment, validate } = require('../middleware/validationMiddleware');

// Public route
router.get('/:postId', getCommentsByPost);

// Protected routes
router.post('/', authMiddleware, validateComment, validate, createComment);
router.put('/:commentId', authMiddleware, validateComment, validate, updateComment);
router.delete('/:commentId', authMiddleware, deleteComment);

// Comment interactions
router.post('/:commentId/like', authMiddleware, toggleCommentLike);

module.exports = router;
