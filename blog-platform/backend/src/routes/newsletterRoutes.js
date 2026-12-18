const express = require('express');
const n = require('../controllers/newsletterController');
const { authMiddleware, adminOnly } = require('../middleware/authMiddleware');
const v = require('../middleware/validationMiddleware');
const { newsletterLimiter, newsletterAccountLimiter } = require('../middleware/rateLimiters');

const router = express.Router();

router.post('/subscribe', newsletterLimiter, v.validateNewsletterSubscribe, v.validate, newsletterAccountLimiter, n.subscribe);
router.post('/confirm', newsletterLimiter, require('express-validator').body('token').isString().matches(/^[a-f0-9]{64}$/), v.validate, n.confirmSubscription);
router.post('/unsubscribe', newsletterLimiter, v.validateUnsubscribeToken(), v.validate, n.unsubscribeByToken);
router.post('/unsubscribe/:token', newsletterLimiter, v.validateUnsubscribeToken(require('express-validator').param), v.validate, n.unsubscribeByToken);
router.get('/subscribers', authMiddleware, adminOnly, n.getSubscribers);

module.exports = router;
