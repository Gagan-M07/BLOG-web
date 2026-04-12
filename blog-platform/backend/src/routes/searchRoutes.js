/**
 * Search Routes
 */

const express = require('express');
const router = express.Router();
const { searchPosts, filterPosts, getCategories, getTags } = require('../controllers/searchController');

// Search endpoints
router.get('/', searchPosts);
router.get('/filter', filterPosts);

// Category and tag endpoints
router.get('/categories', getCategories);
router.get('/tags', getTags);

module.exports = router;
