const express = require('express');
const { body } = require('express-validator');
const { submitContactMessage } = require('../controllers/contactController');
const { validate } = require('../middleware/validationMiddleware');

const router = express.Router();

router.post(
  '/',
  [
    body('name').trim().isLength({ min: 2, max: 80 }).withMessage('Name must be between 2-80 characters'),
    body('email').trim().isEmail().withMessage('Please provide a valid email').normalizeEmail(),
    body('subject').trim().isLength({ min: 4, max: 140 }).withMessage('Subject must be between 4-140 characters'),
    body('message').trim().isLength({ min: 10, max: 2000 }).withMessage('Message must be between 10-2000 characters')
  ],
  validate,
  submitContactMessage
);

module.exports = router;
