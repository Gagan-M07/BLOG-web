/**
 * Email Service - Newsletter Support
 * Handles sending emails via SMTP
 */

const nodemailer = require('nodemailer');

// Initialize nodemailer transporter
const createTransporter = () => {
  if (!process.env.SMTP_EMAIL || !process.env.SMTP_PASSWORD) {
    console.warn('⚠️  Email service disabled - SMTP credentials not configured');
    return null;
  }

  return nodemailer.createTransport({
    service: 'gmail',
    auth: {
      user: process.env.SMTP_EMAIL,
      pass: process.env.SMTP_PASSWORD
    }
  });
};

const transporter = createTransporter();

const getUnsubscribeUrl = (token) => {
  const base = process.env.FRONTEND_URL || 'http://localhost:5173';
  return `${base.replace(/\/$/, '')}/newsletter/unsubscribe?token=${encodeURIComponent(token)}`;
};

/**
 * Send email
 * @param {string} to - Recipient email
 * @param {string} subject - Email subject
 * @param {string} html - Email HTML content
 * @returns {Promise}
 */
const sendEmail = async (to, subject, html) => {
  try {
    if (!transporter) {
      console.warn('Email service not configured');
      return { success: false, message: 'Email service not configured' };
    }

    const info = await transporter.sendMail({
      from: process.env.SMTP_EMAIL,
      to,
      subject,
      html
    });

    return { success: true, messageId: info.messageId };
  } catch (error) {
    console.error('Email send error:', error.message);
    return { success: false, message: error.message };
  }
};

/**
 * Send newsletter subscription confirmation
 * @param {string} email - Subscriber email
 * @returns {Promise}
 */
const sendNewsletterConfirmation = async (email, unsubscribeToken) => {
  const unsubscribeUrl = getUnsubscribeUrl(unsubscribeToken);
  const subject = 'Welcome to Wander World Newsletter';
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
      <h1>Welcome to Wander World Newsletter!</h1>
      <p>Thank you for subscribing. You'll now receive updates about our latest blog posts.</p>
      <p>Stay tuned for great content on:</p>
      <ul>
         <li>Destination guides and city itineraries</li>
         <li>Travel planning tips and route ideas</li>
         <li>Culture, food, and local experiences</li>
         <li>Photo stories and practical travel notes</li>
      </ul>
      <p style="font-size: 14px; color: #64748b; margin-top: 24px;">
        If you no longer want these emails, you can
        <a href="${unsubscribeUrl}" style="color: #6366f1;">unsubscribe here</a>.
      </p>
      <p>Best regards,<br/>The Wander World Team</p>
    </div>
  `;

  return sendEmail(email, subject, html);
};

/**
 * Send new post notification
 * @param {string} email - Subscriber email
 * @param {Object} post - Post object
 * @returns {Promise}
 */
const sendNewPostNotification = async (email, post, unsubscribeToken) => {
  const unsubscribeUrl = getUnsubscribeUrl(unsubscribeToken);
  const subject = `New Post: ${post.title}`;
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
      <h2>${post.title}</h2>
      <p>by ${post.author.name}</p>
      <p>${post.excerpt}</p>
      <p>
        <a href="${process.env.FRONTEND_URL}/post/${post.slug}" style="background-color: #6366f1; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px;">Read Full Post</a>
      </p>
      <p style="font-size: 14px; color: #64748b; margin-top: 24px;">
        Prefer fewer emails?
        <a href="${unsubscribeUrl}" style="color: #6366f1;">Unsubscribe</a>.
      </p>
      <p>Happy reading!<br/>The Wander World Team</p>
    </div>
  `;

  return sendEmail(email, subject, html);
};

module.exports = {
  sendEmail,
  sendNewsletterConfirmation,
  sendNewPostNotification
};
