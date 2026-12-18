const express = require('express');
const posts = require('../controllers/postController');
const { authMiddleware, optionalAuth } = require('../middleware/authMiddleware');
const v = require('../middleware/validationMiddleware');

const router = express.Router();

// Static paths are registered before "/:slug" so they are not captured as slugs.
router.get('/', v.validateFilterQuery, v.validate, posts.getAllPosts);
router.get('/trending', posts.getTrendingPosts);
router.get('/user/my-posts', authMiddleware, posts.getUserPosts);
router.get('/:slug', v.validateSlugParam, v.validate, optionalAuth, posts.getPostBySlug);

router.post('/', authMiddleware, v.validatePostCreate, v.validate, posts.createPost);
router.put('/:slug', authMiddleware, v.validateSlugParam, v.validatePostUpdate, v.validate, posts.updatePost);
router.delete('/:slug', authMiddleware, v.validateSlugParam, v.validate, posts.deletePost);

router.post('/:slug/like', authMiddleware, v.validateSlugParam, v.validate, posts.toggleLike);
router.post('/:slug/bookmark', authMiddleware, v.validateSlugParam, v.validate, posts.toggleBookmark);

module.exports = router;
