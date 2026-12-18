const express = require('express');
const { submitContactMessage } = require('../controllers/contactController');
const v = require('../middleware/validationMiddleware');
const { contactLimiter } = require('../middleware/rateLimiters');

const router = express.Router();
router.post('/', contactLimiter, v.validateContact, v.validate, submitContactMessage);

module.exports = router;
