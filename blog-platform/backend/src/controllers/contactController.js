const { sendEmail } = require('../services/emailService');

exports.submitContactMessage = async (req, res, next) => {
  try {
    const { name, email, subject, message } = req.body;

    const to = process.env.CONTACT_RECEIVER_EMAIL || process.env.SMTP_EMAIL;
    if (!to) {
      return res.status(503).json({
        success: false,
        message: 'Contact service is temporarily unavailable'
      });
    }

    const html = `
      <div style="font-family:Arial,sans-serif;max-width:640px;margin:0 auto;">
        <h2>New contact message from Wander World</h2>
        <p><strong>Name:</strong> ${name}</p>
        <p><strong>Email:</strong> ${email}</p>
        <p><strong>Subject:</strong> ${subject}</p>
        <hr />
        <p style="white-space:pre-wrap;">${message}</p>
      </div>
    `;

    const result = await sendEmail(to, `[Contact] ${subject}`, html);
    if (!result.success) {
      return res.status(503).json({
        success: false,
        message: 'Unable to deliver message right now. Please try again later.'
      });
    }

    return res.status(201).json({
      success: true,
      message: 'Message sent successfully'
    });
  } catch (error) {
    return next(error);
  }
};
