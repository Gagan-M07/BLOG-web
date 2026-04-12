/**
 * Search Routes
 */

const express = require('express');
const router = express.Router();
const { searchPosts, filterPosts, getCategories, getTags } = require('../controllers/searchController');
const { validateSearchQuery, validateFilterQuery, validate } = require('../middleware/validationMiddleware');

// Search endpoints
router.get('/', validateSearchQuery, validate, searchPosts);
router.get('/filter', validateFilterQuery, validate, filterPosts);

// Category and tag endpoints
router.get('/categories', getCategories);
router.get('/tags', getTags);

module.exports = router;
