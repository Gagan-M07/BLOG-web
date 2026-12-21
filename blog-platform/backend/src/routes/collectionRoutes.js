const express = require('express');
const c = require('../controllers/collectionController');
const { authMiddleware } = require('../middleware/authMiddleware');
const v = require('../middleware/validationMiddleware');

const router = express.Router();
router.use(authMiddleware);

router.get('/', c.getCollections);
router.post('/', v.validateCollectionCreate, v.validate, c.createCollection);
router.post('/add-post', v.validateCollectionPostOperation, v.validate, c.addPostToCollection);
router.post('/remove-post', v.validateCollectionPostOperation, v.validate, c.removePostFromCollection);
router.delete('/:collectionId', v.validateMongoIdParam('collectionId', 'Collection ID'), v.validate, c.deleteCollection);

module.exports = router;
