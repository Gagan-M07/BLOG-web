/**
 * Site Routes
 */

const express = require('express');
const router = express.Router();
const { getSiteInsights } = require('../controllers/siteController');

router.get('/insights', getSiteInsights);

module.exports = router;
