const express = require('express');
const { getPublicProfile } = require('../controllers/authController');
const v = require('../middleware/validationMiddleware');

const router = express.Router();

router.get('/:userId', v.validateMongoIdParam('userId', 'Author ID'), v.validate, getPublicProfile);

module.exports = router;
