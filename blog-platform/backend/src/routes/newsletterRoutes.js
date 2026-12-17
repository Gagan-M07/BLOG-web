const express = require('express');
const n = require('../controllers/newsletterController');
const { authMiddleware, adminOnly } = require('../middleware/authMiddleware');
const v = require('../middleware/validationMiddleware');
const { newsletterLimiter } = require('../middleware/rateLimiters');

const router = express.Router();

router.post('/subscribe', newsletterLimiter, v.validateNewsletterSubscribe, v.validate, n.subscribe);
router.post('/unsubscribe/:token', newsletterLimiter, v.validateUnsubscribeToken, v.validate, n.unsubscribeByToken);
router.get('/subscribers', authMiddleware, adminOnly, n.getSubscribers);

module.exports = router;
