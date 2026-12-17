const express = require('express');
const a = require('../controllers/adminController');
const { authMiddleware, adminOnly } = require('../middleware/authMiddleware');
const v = require('../middleware/validationMiddleware');

const router = express.Router();
router.use(authMiddleware, adminOnly);

router.get('/stats', a.getStats);
router.get('/users', a.listUsers);
router.patch('/users/:userId/role', v.validateRoleUpdate, v.validate, a.updateUserRole);
router.get('/posts', a.listPosts);
router.get('/comments', a.listComments);

module.exports = router;
