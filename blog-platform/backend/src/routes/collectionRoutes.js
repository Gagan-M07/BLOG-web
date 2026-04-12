const express = require('express');
const collectionController = require('../controllers/collectionController');
const { authMiddleware } = require('../middleware/authMiddleware');
const {
  validateCollectionCreate,
  validateCollectionPostOperation,
  validateMongoIdParam,
  validate
} = require('../middleware/validationMiddleware');

const router = express.Router();

// Protect all collection routes
router.use(authMiddleware);

router.post('/', validateCollectionCreate, validate, collectionController.createCollection);
router.get('/', collectionController.getCollections);
router.post('/add-post', validateCollectionPostOperation, validate, collectionController.addPostToCollection);
router.post('/remove-post', validateCollectionPostOperation, validate, collectionController.removePostFromCollection);
router.delete('/:collectionId', ...validateMongoIdParam('collectionId', 'Collection ID'), validate, collectionController.deleteCollection);

module.exports = router;
