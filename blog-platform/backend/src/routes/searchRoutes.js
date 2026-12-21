const express = require('express');
const s = require('../controllers/searchController');
const v = require('../middleware/validationMiddleware');
const { searchLimiter } = require('../middleware/rateLimiters');

const router = express.Router();

router.get('/', searchLimiter, v.validateSearchQuery, v.validate, s.searchPosts);
router.get('/filter', searchLimiter, v.validateFilterQuery, v.validate, s.filterPosts);
router.get('/categories', s.getCategories);
router.get('/tags', s.getTags);
router.get('/destinations', s.getDestinations);

module.exports = router;
