const express = require('express');
const { uploadPostImage } = require('../controllers/uploadController');
const { authMiddleware } = require('../middleware/authMiddleware');
const v = require('../middleware/validationMiddleware');
const { uploadLimiter } = require('../middleware/rateLimiters');

const router = express.Router();

router.post('/image', authMiddleware, uploadLimiter, v.validateImageUpload, v.validate, uploadPostImage);

module.exports = router;
