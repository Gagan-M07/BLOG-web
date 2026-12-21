const express = require('express');
const { uploadPostImage } = require('../controllers/uploadController');
const { authMiddleware } = require('../middleware/authMiddleware');
const v = require('../middleware/validationMiddleware');

const router = express.Router();

router.post('/image', authMiddleware, v.validateImageUpload, v.validate, uploadPostImage);

module.exports = router;
