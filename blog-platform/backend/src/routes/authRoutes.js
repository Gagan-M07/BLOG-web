const express = require('express');
const auth = require('../controllers/authController');
const { authMiddleware } = require('../middleware/authMiddleware');
const v = require('../middleware/validationMiddleware');
const rl = require('../middleware/rateLimiters');

const router = express.Router();

router.post('/register', rl.registerLimiter, v.validateRegister, v.validate, auth.register);
router.post('/login', rl.loginIpLimiter, v.validateLogin, v.validate, rl.loginAccountLimiter, auth.login);
router.post('/logout', auth.logout);
router.post('/forgot-password', rl.passwordResetLimiter, v.validateForgotPassword, v.validate, rl.passwordResetAccountLimiter, auth.forgotPassword);
router.post('/reset-password', rl.passwordResetLimiter, v.validateResetPassword(), v.validate, auth.resetPassword);
// Support previously emailed links until they expire.
router.post('/reset-password/:token', rl.passwordResetLimiter, v.validateResetPassword(require('express-validator').param), v.validate, auth.resetPassword);

router.post('/mfa/verify', rl.mfaLimiter, v.validateMfaLogin, v.validate, auth.verifyMfaLogin);
router.post('/mfa/setup', authMiddleware, rl.mfaLimiter, v.validatePasswordOnly, v.validate, auth.startMfaSetup);
router.post('/mfa/enable', authMiddleware, rl.mfaLimiter, v.validateMfaCode, v.validate, auth.enableMfa);
router.post('/mfa/disable', authMiddleware, rl.mfaLimiter, v.validatePasswordOnly, v.validateMfaCode, v.validate, auth.disableMfa);

router.post('/verify-email', rl.passwordResetLimiter, v.validateTokenBody, v.validate, auth.verifyEmail);
router.post('/verify-email/resend', authMiddleware, rl.passwordResetLimiter, auth.resendVerification);

router.get('/profile', authMiddleware, auth.getProfile);
router.put('/profile', authMiddleware, v.validateProfileUpdate, v.validate, auth.updateProfile);
router.put('/password', authMiddleware, rl.loginIpLimiter, v.validateChangePassword, v.validate, auth.changePassword);

module.exports = router;
