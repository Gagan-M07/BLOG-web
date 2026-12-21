const express = require('express');
const c = require('../controllers/commentController');
const { authMiddleware, requireVerifiedEmail } = require('../middleware/authMiddleware');
const v = require('../middleware/validationMiddleware');
const { commentLimiter } = require('../middleware/rateLimiters');

const router = express.Router();
router.use(commentLimiter);

router.get('/:postId', v.validateMongoIdParam('postId', 'Post ID'), v.validate, c.getCommentsByPost);
router.post('/', authMiddleware, requireVerifiedEmail, v.validateCommentCreate, v.validate, c.createComment);
router.put('/:commentId', authMiddleware, requireVerifiedEmail, v.validateMongoIdParam('commentId', 'Comment ID'), v.validateComment, v.validate, c.updateComment);
router.delete('/:commentId', authMiddleware, v.validateMongoIdParam('commentId', 'Comment ID'), v.validate, c.deleteComment);
router.post('/:commentId/like', authMiddleware, v.validateMongoIdParam('commentId', 'Comment ID'), v.validate, c.toggleCommentLike);

module.exports = router;
