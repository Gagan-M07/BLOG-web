const express = require('express');
const posts = require('../controllers/postController');
const { authMiddleware, optionalAuth, requireVerifiedEmail } = require('../middleware/authMiddleware');
const v = require('../middleware/validationMiddleware');

const router = express.Router();

// Static paths are registered before "/:slug" so they are not captured as slugs.
router.get('/', v.validateFilterQuery, v.validate, posts.getAllPosts);
router.get('/trending', posts.getTrendingPosts);
router.get('/user/my-posts', authMiddleware, posts.getUserPosts);
router.get('/:slug', v.validateSlugParam, v.validate, optionalAuth, posts.getPostBySlug);

// Drafts are always allowed; publishing needs a confirmed email address.
// Updates are checked in the controller, which knows whether the story is already live.
const publishGate = (req, res, next) => (req.body?.isDraft !== true ? requireVerifiedEmail(req, res, next) : next());

router.post('/', authMiddleware, v.validatePostCreate, v.validate, publishGate, posts.createPost);
router.put('/:slug', authMiddleware, v.validateSlugParam, v.validatePostUpdate, v.validate, posts.updatePost);
router.delete('/:slug', authMiddleware, v.validateSlugParam, v.validate, posts.deletePost);

router.post('/:slug/like', authMiddleware, v.validateSlugParam, v.validate, posts.toggleLike);
router.post('/:slug/bookmark', authMiddleware, v.validateSlugParam, v.validate, posts.toggleBookmark);

module.exports = router;
