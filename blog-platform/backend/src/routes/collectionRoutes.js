const express = require('express');
const collectionController = require('../controllers/collectionController');
const { authMiddleware } = require('../middleware/authMiddleware');

const router = express.Router();

// Protect all collection routes
router.use(authMiddleware);

router.post('/', collectionController.createCollection);
router.get('/', collectionController.getCollections);
router.post('/add-post', collectionController.addPostToCollection);
router.post('/remove-post', collectionController.removePostFromCollection);
router.delete('/:collectionId', collectionController.deleteCollection);

module.exports = router;
