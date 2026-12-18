const { sendContactMessage } = require('../services/emailService');
const { asyncHandler } = require('../utils/http');

exports.submitContactMessage = asyncHandler(async (req, res) => {
  const { name, email, subject, message } = req.body;
  const result = await sendContactMessage({ name, email, subject, message });
  if (!result.success) {
    return res.status(503).json({
      success: false,
      message: 'We could not deliver your message right now. Please try again later.'
    });
  }
  return res.status(201).json({ success: true, message: 'Message sent. We will reply by email.' });
});
