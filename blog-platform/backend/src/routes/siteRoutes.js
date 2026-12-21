const express = require('express');
const { getSiteInsights } = require('../controllers/siteController');

const router = express.Router();
router.get('/insights', getSiteInsights);

module.exports = router;
