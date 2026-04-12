/**
 * Post Routes
 */

const express = require('express');
const router = express.Router();
const {
  createPost,
  getAllPosts,
  getPostBySlug,
  updatePost,
  deletePost,
  toggleLike,
  toggleBookmark,
  getTrendingPosts,
  getUserPosts
} = require('../controllers/postController');
const { authMiddleware, optionalAuth } = require('../middleware/authMiddleware');
const { validatePostCreate, validatePostUpdate, validate } = require('../middleware/validationMiddleware');

// Public routes
router.get('/', optionalAuth, getAllPosts);
router.get('/trending', getTrendingPosts);
router.get('/user/my-posts', authMiddleware, getUserPosts);
router.get('/:slug', getPostBySlug);

// Protected routes
router.post('/', authMiddleware, validatePostCreate, validate, createPost);
router.put('/:slug', authMiddleware, validatePostUpdate, validate, updatePost);
router.delete('/:slug', authMiddleware, deletePost);

// Post interactions (require authentication)
router.post('/:slug/like', authMiddleware, toggleLike);
router.post('/:slug/bookmark', authMiddleware, toggleBookmark);

module.exports = router;
