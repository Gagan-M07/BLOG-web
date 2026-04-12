const express = require('express');
const router = express.Router();
const {
  subscribe,
  unsubscribeByToken,
  getSubscribers
} = require('../controllers/newsletterController');
const { authMiddleware, adminOnly } = require('../middleware/authMiddleware');
const { validateNewsletterSubscribe, validate } = require('../middleware/validationMiddleware');

router.post('/subscribe', validateNewsletterSubscribe, validate, subscribe);
router.post('/unsubscribe/:token', unsubscribeByToken);
router.get('/subscribers', authMiddleware, adminOnly, getSubscribers);

module.exports = router;
