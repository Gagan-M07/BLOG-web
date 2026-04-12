/**
 * Request Validation Middleware
 */

const { body, param, query, validationResult } = require('express-validator');

// Validation rule checker
const validate = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors: errors.array().map(err => ({
        field: err.param,
        message: err.msg
      }))
    });
  }
  next();
};

// Auth validation rules
const validateRegister = [
  body('name')
    .trim()
    .notEmpty().withMessage('Name is required')
    .isLength({ min: 2, max: 50 }).withMessage('Name must be between 2-50 characters'),
  body('email')
    .trim()
    .isEmail().withMessage('Please provide a valid email')
    .normalizeEmail(),
  body('password')
    .isLength({ min: 8 }).withMessage('Password must be at least 8 characters')
    .matches(/[A-Z]/).withMessage('Password must include at least one uppercase letter')
    .matches(/[!@#$%^&*(),.?":{}|<>]/).withMessage('Password must include at least one special character')
    .matches(/[A-Za-z]/).withMessage('Password must include at least one letter')
    .matches(/\d/).withMessage('Password must include at least one number'),
  body('confirmPassword')
    .notEmpty().withMessage('Please confirm your password')
    .custom((value, { req }) => value === req.body.password)
    .withMessage('Passwords do not match')
];

const validateLogin = [
  body('email')
    .trim()
    .isEmail().withMessage('Please provide a valid email')
    .normalizeEmail(),
  body('password')
    .notEmpty().withMessage('Password is required')
];

// Post validation rules
const validatePostCreate = [
  body('title')
    .trim()
    .notEmpty().withMessage('Title is required')
    .isLength({ min: 5, max: 200 }).withMessage('Title must be between 5-200 characters'),
  body('content')
    .trim()
    .notEmpty().withMessage('Content is required')
    .isLength({ min: 10 }).withMessage('Content must be at least 10 characters'),
  body('slug')
    .optional()
    .trim()
    .matches(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).withMessage('Slug must be lowercase with hyphens only'),
  body('excerpt')
    .optional()
    .trim()
    .isLength({ max: 500 }).withMessage('Excerpt cannot exceed 500 characters'),
  body('category')
    .optional()
    .trim(),
  body('tags')
    .optional()
    .isArray().withMessage('Tags must be an array'),
  body('destination.country')
    .optional({ checkFalsy: true })
    .trim()
    .isLength({ min: 2, max: 80 }).withMessage('Country must be between 2-80 characters'),
  body('destination.city')
    .optional({ checkFalsy: true })
    .trim()
    .isLength({ min: 2, max: 80 }).withMessage('City must be between 2-80 characters'),
  body('destination.mapEmbedUrl')
    .optional({ checkFalsy: true })
    .trim()
    .isURL({ protocols: ['https'], require_protocol: true }).withMessage('Map embed URL must be a valid HTTPS URL'),
  body('gallery')
    .optional()
    .isArray({ max: 12 }).withMessage('Gallery must be an array with up to 12 images'),
  body('gallery.*')
    .optional()
    .trim()
    .isURL({ protocols: ['https'], require_protocol: true }).withMessage('Gallery images must be valid HTTPS URLs'),
  body('bestPlaces')
    .optional()
    .isArray({ max: 20 }).withMessage('Best places must be an array with up to 20 items'),
  body('bestPlaces.*.name')
    .optional()
    .trim()
    .isLength({ min: 2, max: 120 }).withMessage('Best place name must be between 2-120 characters'),
  body('itineraryDays')
    .optional()
    .isArray({ max: 30 }).withMessage('Itinerary days must be an array with up to 30 items'),
  body('itineraryDays.*.title')
    .optional()
    .trim()
    .isLength({ min: 2, max: 120 }).withMessage('Itinerary day title must be between 2-120 characters'),
  body('itineraryDays.*.description')
    .optional()
    .trim()
    .isLength({ max: 2000 }).withMessage('Itinerary day description cannot exceed 2000 characters')
];

const validatePostUpdate = [
  body('title')
    .optional()
    .trim()
    .isLength({ min: 5, max: 200 }).withMessage('Title must be between 5-200 characters'),
  body('content')
    .optional()
    .trim()
    .isLength({ min: 10 }).withMessage('Content must be at least 10 characters'),
  body('excerpt')
    .optional()
    .trim()
    .isLength({ max: 500 }).withMessage('Excerpt cannot exceed 500 characters'),
  body('category')
    .optional()
    .trim(),
  body('tags')
    .optional()
    .isArray().withMessage('Tags must be an array'),
  body('destination.country')
    .optional({ checkFalsy: true })
    .trim()
    .isLength({ min: 2, max: 80 }).withMessage('Country must be between 2-80 characters'),
  body('destination.city')
    .optional({ checkFalsy: true })
    .trim()
    .isLength({ min: 2, max: 80 }).withMessage('City must be between 2-80 characters'),
  body('destination.mapEmbedUrl')
    .optional({ checkFalsy: true })
    .trim()
    .isURL({ protocols: ['https'], require_protocol: true }).withMessage('Map embed URL must be a valid HTTPS URL'),
  body('gallery')
    .optional()
    .isArray({ max: 12 }).withMessage('Gallery must be an array with up to 12 images'),
  body('gallery.*')
    .optional()
    .trim()
    .isURL({ protocols: ['https'], require_protocol: true }).withMessage('Gallery images must be valid HTTPS URLs'),
  body('bestPlaces')
    .optional()
    .isArray({ max: 20 }).withMessage('Best places must be an array with up to 20 items'),
  body('itineraryDays')
    .optional()
    .isArray({ max: 30 }).withMessage('Itinerary days must be an array with up to 30 items'),
  body('itineraryDays.*.title')
    .optional()
    .trim()
    .isLength({ min: 2, max: 120 }).withMessage('Itinerary day title must be between 2-120 characters'),
  body('itineraryDays.*.description')
    .optional()
    .trim()
    .isLength({ max: 2000 }).withMessage('Itinerary day description cannot exceed 2000 characters')
];

// Comment validation rules
const validateComment = [
  body('comment')
    .trim()
    .notEmpty().withMessage('Comment is required')
    .isLength({ min: 1, max: 1000 }).withMessage('Comment must be between 1-1000 characters')
];

const validateNewsletterSubscribe = [
  body('email')
    .trim()
    .notEmpty().withMessage('Email is required')
    .isEmail().withMessage('Please provide a valid email')
    .normalizeEmail(),
  body('name')
    .optional()
    .trim()
    .isLength({ min: 2, max: 80 }).withMessage('Name must be between 2-80 characters')
];

const validateCollectionCreate = [
  body('name')
    .trim()
    .notEmpty().withMessage('Collection name is required')
    .isLength({ min: 2, max: 80 }).withMessage('Collection name must be between 2-80 characters'),
  body('description')
    .optional()
    .trim()
    .isLength({ max: 300 }).withMessage('Description cannot exceed 300 characters'),
  body('color')
    .optional()
    .trim()
    .matches(/^#([0-9a-fA-F]{6}|[0-9a-fA-F]{3})$/).withMessage('Color must be a valid hex code')
];

const validateCollectionPostOperation = [
  body('collectionId')
    .trim()
    .notEmpty().withMessage('Collection ID is required')
    .isMongoId().withMessage('Collection ID must be a valid identifier'),
  body('postId')
    .trim()
    .notEmpty().withMessage('Post ID is required')
    .isMongoId().withMessage('Post ID must be a valid identifier')
];

const validateCommentCreate = [
  body('postId')
    .trim()
    .notEmpty().withMessage('Post ID is required')
    .isMongoId().withMessage('Post ID must be a valid identifier'),
  body('comment')
    .trim()
    .notEmpty().withMessage('Comment is required')
    .isLength({ min: 1, max: 1000 }).withMessage('Comment must be between 1-1000 characters')
];

const validateMongoIdParam = (paramName, label) => [
  param(paramName)
    .trim()
    .notEmpty().withMessage(`${label} is required`)
    .isMongoId().withMessage(`${label} must be a valid identifier`)
];

const validateProfileUpdate = [
  body('name')
    .optional()
    .trim()
    .isLength({ min: 2, max: 50 }).withMessage('Name must be between 2-50 characters'),
  body('bio')
    .optional()
    .trim()
    .isLength({ max: 500 }).withMessage('Bio cannot exceed 500 characters'),
  body('avatar')
    .optional()
    .trim()
    .custom((value) => value === '' || /^https:\/\/.+/i.test(value))
    .withMessage('Avatar must be a valid HTTPS URL'),
  body('avatarData')
    .optional()
    .isString().withMessage('Avatar data must be a string')
    .matches(/^data:image\/(jpeg|jpg|png|webp|gif);base64,/i).withMessage('Avatar data must be a valid image data URI')
];

const validateSearchQuery = [
  query('q')
    .trim()
    .notEmpty().withMessage('Search query is required')
    .isLength({ min: 1, max: 120 }).withMessage('Search query must be between 1-120 characters'),
  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 }).withMessage('Limit must be between 1-100'),
  query('page')
    .optional()
    .isInt({ min: 1 }).withMessage('Page must be at least 1'),
  query('category')
    .optional()
    .trim()
    .isLength({ max: 80 }).withMessage('Category must be less than 80 characters'),
  query('tags')
    .optional()
    .custom((value) => {
      if (Array.isArray(value)) return value.every((v) => String(v).length <= 60);
      return String(value).length <= 300;
    }).withMessage('Tags are too long'),
  query('country')
    .optional()
    .trim()
    .isLength({ max: 80 }).withMessage('Country must be less than 80 characters'),
  query('city')
    .optional()
    .trim()
    .isLength({ max: 80 }).withMessage('City must be less than 80 characters'),
  query('travelType')
    .optional()
    .trim()
    .isIn(['guide', 'story', 'itinerary', 'tips', 'review']).withMessage('Invalid travel type')
];

const validateFilterQuery = [
  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 }).withMessage('Limit must be between 1-100'),
  query('page')
    .optional()
    .isInt({ min: 1 }).withMessage('Page must be at least 1'),
  query('sort')
    .optional()
    .trim()
    .matches(/^-?[a-zA-Z]+$/).withMessage('Invalid sort value'),
  query('category')
    .optional()
    .trim()
    .isLength({ max: 80 }).withMessage('Category must be less than 80 characters'),
  query('tags')
    .optional()
    .custom((value) => {
      if (Array.isArray(value)) return value.every((v) => String(v).length <= 60);
      return String(value).length <= 300;
    }).withMessage('Tags are too long'),
  query('country')
    .optional()
    .trim()
    .isLength({ max: 80 }).withMessage('Country must be less than 80 characters'),
  query('city')
    .optional()
    .trim()
    .isLength({ max: 80 }).withMessage('City must be less than 80 characters'),
  query('travelType')
    .optional()
    .trim()
    .isIn(['guide', 'story', 'itinerary', 'tips', 'review']).withMessage('Invalid travel type')
];

module.exports = {
  validate,
  validateRegister,
  validateLogin,
  validatePostCreate,
  validatePostUpdate,
  validateComment,
  validateNewsletterSubscribe,
  validateCollectionCreate,
  validateCollectionPostOperation,
  validateCommentCreate,
  validateProfileUpdate,
  validateSearchQuery,
  validateFilterQuery,
  validateMongoIdParam
};
