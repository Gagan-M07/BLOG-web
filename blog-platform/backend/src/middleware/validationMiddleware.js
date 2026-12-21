/**
 * Request validation rules (express-validator).
 *
 * Every rule checks the *type* as well as the content, so values such as
 * {"$gt": ""} or arrays cannot slip into places where a string is expected.
 */

const { body, param, query, validationResult } = require('express-validator');
const { isHttpsUrl, isAllowedMapEmbed } = require('../utils/content');
const { TRAVEL_TYPES } = require('../models/Post');

const validate = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    const list = errors.array({ onlyFirstError: true }).map((err) => ({ field: err.path, message: err.msg }));
    return res.status(400).json({
      success: false,
      message: list[0]?.message || 'Validation failed',
      errors: list
    });
  }
  return next();
};

const str = (field, location = body) => location(field).isString().withMessage(`${field} must be text`).bail();

// bcrypt only uses the first 72 bytes of a password, so longer passwords are rejected.
const passwordRules = (field = 'password') =>
  str(field)
    .isLength({ min: 8, max: 72 }).withMessage('Password must be at least 8 characters').bail()
    .custom((value) => Buffer.byteLength(value, 'utf8') <= 72).withMessage('Password must be at most 72 UTF-8 bytes')
    .matches(/[a-z]/).withMessage('Password must include a lowercase letter')
    .matches(/[A-Z]/).withMessage('Password must include an uppercase letter')
    .matches(/\d/).withMessage('Password must include a number')
    .matches(/[^A-Za-z0-9]/).withMessage('Password must include a symbol');

const emailRule = (field = 'email') =>
  str(field).trim().isLength({ max: 254 }).isEmail().withMessage('Please provide a valid email').normalizeEmail({ gmail_remove_dots: false });

const validateRegister = [
  str('name').trim().isLength({ min: 2, max: 50 }).withMessage('Name must be 2-50 characters'),
  emailRule(),
  passwordRules(),
  body('confirmPassword').custom((value, { req }) => value === req.body.password).withMessage('Passwords do not match')
];

const validateLogin = [
  emailRule(),
  str('password').isLength({ min: 1, max: 200 }).withMessage('Password is required')
];

const validateForgotPassword = [emailRule()];

const validatePasswordOnly = [str('password').isLength({ min: 1, max: 200 }).withMessage('Password is required')];
const validateMfaCode = [str('code').trim().matches(/^\d{6}$/).withMessage('Enter the 6-digit code from your app')];
const validateMfaLogin = [
  body('code').optional().isString().trim().matches(/^\d{6}$/).withMessage('Enter the 6-digit code from your app'),
  body('recoveryCode').optional().isString().trim().matches(/^[a-f0-9]{5}-?[a-f0-9]{5}$/i).withMessage('Recovery codes look like abcde-12345'),
  body().custom((value) => Boolean(value?.code) !== Boolean(value?.recoveryCode)).withMessage('Send either a code or a recovery code')
];
const validateTokenBody = [str('token').matches(/^[a-f0-9]{64}$/).withMessage('This link is invalid')];

const validateResetPassword = (location = body) => [
  str('token', location).matches(/^[a-f0-9]{64}$/).withMessage('Invalid or expired reset link'),
  passwordRules(),
  body('confirmPassword').custom((value, { req }) => value === req.body.password).withMessage('Passwords do not match')
];

const validateChangePassword = [
  str('currentPassword').isLength({ min: 1, max: 200 }).withMessage('Current password is required'),
  passwordRules('newPassword')
];

const httpsUrl = (field) =>
  body(field)
    .optional({ values: 'falsy' })
    .isString().bail()
    .trim()
    .custom(isHttpsUrl).withMessage(`${field} must be a valid https:// URL`);

const postRules = (isUpdate) => {
  const required = (chain) => (isUpdate ? chain.optional() : chain);
  return [
    required(str('title')).trim().isLength({ min: 5, max: 200 }).withMessage('Title must be 5-200 characters'),
    required(str('content')).trim().isLength({ min: 50, max: 100000 }).withMessage('Content must be 50-100,000 characters'),
    body('excerpt').optional({ values: 'null' }).isString().trim().isLength({ max: 500 }).withMessage('Excerpt cannot exceed 500 characters'),
    body('category').optional({ values: 'null' }).isString().trim().isLength({ max: 40 }).withMessage('Category is too long'),
    body('tags').optional().isArray({ max: 10 }).withMessage('Up to 10 tags are allowed'),
    body('tags.*').isString().trim().isLength({ min: 1, max: 30 }).withMessage('Tags must be 1-30 characters'),
    body('travelType').optional().isString().isIn(TRAVEL_TYPES).withMessage('Invalid travel type'),
    body('isDraft').optional().isBoolean({ strict: true }).withMessage('isDraft must be true or false'),
    httpsUrl('coverImage'),
    body('coverImageAlt').optional({ values: 'null' }).isString().trim().isLength({ max: 200 }),
    body('destination').optional().isObject().withMessage('Destination must be an object'),
    body('destination.country').optional({ values: 'falsy' }).isString().trim().isLength({ min: 2, max: 80 }).withMessage('Country must be 2-80 characters'),
    body('destination.city').optional({ values: 'falsy' }).isString().trim().isLength({ min: 2, max: 80 }).withMessage('City must be 2-80 characters'),
    body('destination.mapEmbedUrl')
      .optional({ values: 'falsy' })
      .isString().bail()
      .trim()
      .custom(isAllowedMapEmbed)
      .withMessage('Map embeds must be Google Maps (https://www.google.com/maps/embed?...) or OpenStreetMap embed URLs'),
    body('gallery').optional().isArray({ max: 12 }).withMessage('Gallery can hold up to 12 images'),
    body('gallery.*').isString().trim().custom(isHttpsUrl).withMessage('Gallery images must be https:// URLs'),
    body('bestPlaces').optional().isArray({ max: 20 }).withMessage('Up to 20 places are allowed'),
    body('bestPlaces.*.name').isString().trim().isLength({ min: 2, max: 120 }).withMessage('Place names must be 2-120 characters'),
    body('bestPlaces.*.description').optional({ values: 'falsy' }).isString().trim().isLength({ max: 500 }),
    body('bestPlaces.*.mapLink').optional({ values: 'falsy' }).isString().trim().custom(isHttpsUrl).withMessage('Place map links must be https:// URLs'),
    body('itineraryDays').optional().isArray({ max: 30 }).withMessage('Up to 30 itinerary days are allowed'),
    body('itineraryDays.*.title').isString().trim().isLength({ min: 2, max: 120 }).withMessage('Each itinerary day needs a 2-120 character title'),
    body('itineraryDays.*.description').optional({ values: 'falsy' }).isString().trim().isLength({ max: 2000 })
  ];
};

const validatePostCreate = postRules(false);
const validatePostUpdate = postRules(true);

const validateSlugParam = [
  param('slug').isString().isLength({ min: 1, max: 120 }).matches(/^[a-z0-9-]+$/).withMessage('Invalid post address')
];

const validateComment = [
  str('comment').trim().isLength({ min: 1, max: 1000 }).withMessage('Comment must be 1-1000 characters')
];

const validateCommentCreate = [
  str('postId').isMongoId().withMessage('Post ID must be a valid identifier'),
  ...validateComment
];

const validateNewsletterSubscribe = [
  emailRule(),
  body('name').optional({ values: 'falsy' }).isString().trim().isLength({ min: 2, max: 80 }).withMessage('Name must be 2-80 characters')
];

const validateUnsubscribeToken = (location = body) => [
  str('token', location).matches(/^[a-f0-9]{48}$/).withMessage('Invalid unsubscribe link')
];

const validateContact = [
  str('name').trim().isLength({ min: 2, max: 80 }).withMessage('Name must be 2-80 characters'),
  emailRule(),
  str('subject').trim().isLength({ min: 4, max: 140 }).withMessage('Subject must be 4-140 characters'),
  str('message').trim().isLength({ min: 10, max: 2000 }).withMessage('Message must be 10-2000 characters'),
  // Honeypot field: real users never fill it.
  body('website').optional().isString().isLength({ max: 0 }).withMessage('Message rejected')
];

const validateCollectionCreate = [
  str('name').trim().isLength({ min: 2, max: 80 }).withMessage('Collection name must be 2-80 characters'),
  body('description').optional({ values: 'falsy' }).isString().trim().isLength({ max: 300 }).withMessage('Description cannot exceed 300 characters'),
  body('color').optional({ values: 'falsy' }).isString().trim().matches(/^#([0-9a-fA-F]{6}|[0-9a-fA-F]{3})$/).withMessage('Color must be a hex code')
];

const validateCollectionPostOperation = [
  str('collectionId').isMongoId().withMessage('Collection ID must be a valid identifier'),
  str('postId').isMongoId().withMessage('Post ID must be a valid identifier')
];

const validateMongoIdParam = (paramName, label) => [
  param(paramName).isMongoId().withMessage(`${label} must be a valid identifier`)
];

const validateProfileUpdate = [
  body('name').optional().isString().trim().isLength({ min: 2, max: 50 }).withMessage('Name must be 2-50 characters'),
  body('bio').optional().isString().trim().isLength({ max: 500 }).withMessage('Bio cannot exceed 500 characters'),
  body('avatar')
    .optional({ values: 'null' })
    .isString().bail()
    .trim()
    .custom((value) => value === '' || isHttpsUrl(value))
    .withMessage('Avatar must be an https:// URL'),
  body('avatarData').optional().isString().isLength({ max: 4 * 1024 * 1024 }).withMessage('Avatar image is too large')
];

const validateImageUpload = [
  str('image').isLength({ min: 32, max: 8 * 1024 * 1024 }).withMessage('Image must be under 5 MB'),
  body('purpose').optional().isIn(['cover', 'gallery', 'inline']).withMessage('Invalid upload purpose')
];

const listQueryRules = [
  query('limit').optional().isInt({ min: 1, max: 50 }).withMessage('Limit must be between 1 and 50'),
  query('page').optional().isInt({ min: 1, max: 1000 }).withMessage('Page must be between 1 and 1000'),
  query('sort').optional().isIn(['newest', 'oldest', 'popular', 'relevance', 'title']).withMessage('Invalid sort option'),
  query('category').optional().isString().isLength({ max: 40 }),
  query('tags').optional().isString().isLength({ max: 300 }).withMessage('Tags are too long'),
  query('tag').optional().isString().isLength({ max: 30 }),
  query('country').optional().isString().isLength({ max: 80 }),
  query('city').optional().isString().isLength({ max: 80 }),
  query('author').optional().isMongoId().withMessage('Invalid author'),
  query('travelType').optional().isIn(TRAVEL_TYPES).withMessage('Invalid travel type')
];

const validateSearchQuery = [
  query('q').isString().trim().isLength({ min: 1, max: 120 }).withMessage('Search query must be 1-120 characters'),
  ...listQueryRules
];

const validateFilterQuery = listQueryRules;

const validateRoleUpdate = [
  ...validateMongoIdParam('userId', 'User ID'),
  str('role').isIn(['user', 'admin']).withMessage('Role must be user or admin')
];

module.exports = {
  validatePasswordOnly,
  validateMfaCode,
  validateMfaLogin,
  validateTokenBody,
  validate,
  validateRegister,
  validateLogin,
  validateForgotPassword,
  validateResetPassword,
  validateChangePassword,
  validatePostCreate,
  validatePostUpdate,
  validateSlugParam,
  validateComment,
  validateCommentCreate,
  validateNewsletterSubscribe,
  validateUnsubscribeToken,
  validateContact,
  validateCollectionCreate,
  validateCollectionPostOperation,
  validateMongoIdParam,
  validateProfileUpdate,
  validateImageUpload,
  validateSearchQuery,
  validateFilterQuery,
  validateRoleUpdate
};
