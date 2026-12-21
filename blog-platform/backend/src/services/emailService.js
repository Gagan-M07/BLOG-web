/**
 * Email delivery over SMTP (nodemailer).
 *
 * Every value interpolated into an HTML template is escaped, so user input
 * (contact form text, post titles, names) cannot inject markup or links.
 */

const nodemailer = require('nodemailer');
const { getConfig } = require('../config/env');
const { escapeHtml } = require('../utils/http');
const logger = require('../lib/logger');

let transporter;

const getTransporter = () => {
  if (transporter !== undefined) return transporter;
  const { smtp } = getConfig();
  if (!smtp.user || !smtp.pass) {
    logger.warn('Email service disabled: SMTP_EMAIL / SMTP_PASSWORD not configured');
    transporter = null;
    return transporter;
  }
  transporter = nodemailer.createTransport({
    host: smtp.host,
    port: smtp.port,
    secure: smtp.port === 465,
    requireTLS: smtp.port !== 465,
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 30000,
    auth: { user: smtp.user, pass: smtp.pass }
  });
  return transporter;
};

const isEmailConfigured = () => Boolean(getTransporter());

const layout = (bodyHtml) => `
  <div style="font-family:Georgia,'Times New Roman',serif;max-width:600px;margin:0 auto;color:#23221f;line-height:1.6;">
    <p style="font-size:13px;letter-spacing:.12em;text-transform:uppercase;color:#6b6a63;">Wander World</p>
    ${bodyHtml}
    <p style="font-size:13px;color:#6b6a63;margin-top:32px;">Wander World · Independent travel writing</p>
  </div>`;

const sendEmail = async ({ to, subject, html, replyTo }) => {
  const transport = getTransporter();
  if (!transport) return { success: false, message: 'Email service not configured' };
  try {
    const { smtp } = getConfig();
    const info = await transport.sendMail({ from: smtp.from, to, subject, html, replyTo });
    return { success: true, messageId: info.messageId };
  } catch (error) {
    logger.error('Email send failed', { errorType: error.name, code: error.code });
    return { success: false, message: 'Email delivery failed' };
  }
};

const unsubscribeUrl = (token) =>
  `${getConfig().frontendUrl}/newsletter/unsubscribe#token=${encodeURIComponent(token)}`;

const sendNewsletterOptIn = (email, token) =>
  sendEmail({
    to: email,
    subject: 'Confirm your Wander World subscription',
    html: layout(`
      <h1 style="font-weight:400;">Confirm your subscription.</h1>
      <p>We received a request to subscribe this address to Wander World. Confirm within 24 hours.</p>
      <p><a href="${escapeHtml(`${getConfig().frontendUrl}/newsletter/confirm#token=${token}`)}">Confirm subscription</a></p>
      <p>If you did not request this, ignore this email. You will not be subscribed.</p>`)
  });

const sendNewsletterConfirmation = (email, token) =>
  sendEmail({
    to: email,
    subject: 'You are subscribed to Wander World',
    html: layout(`
      <h1 style="font-weight:400;">Thank you for subscribing.</h1>
      <p>You will receive new destination guides, itineraries and field notes when they are published.</p>
      <p style="font-size:14px;color:#6b6a63;">Changed your mind? <a href="${escapeHtml(unsubscribeUrl(token))}" style="color:#4f5d3f;">Unsubscribe</a>.</p>`)
  });

const sendContactMessage = ({ name, email, subject, message }) => {
  const { contactReceiver } = getConfig();
  if (!contactReceiver) return Promise.resolve({ success: false, message: 'Contact inbox not configured' });
  return sendEmail({
    to: contactReceiver,
    replyTo: email,
    subject: `[Contact] ${subject.replace(/[\r\n]+/g, ' ').slice(0, 140)}`,
    html: layout(`
      <h2 style="font-weight:400;">New contact message</h2>
      <p><strong>Name:</strong> ${escapeHtml(name)}<br/><strong>Email:</strong> ${escapeHtml(email)}<br/><strong>Subject:</strong> ${escapeHtml(subject)}</p>
      <hr style="border:none;border-top:1px solid #e2ded3;"/>
      <p style="white-space:pre-wrap;">${escapeHtml(message)}</p>`)
  });
};

const sendPasswordReset = (email, name, token) =>
  sendEmail({
    to: email,
    subject: 'Reset your Wander World password',
    html: layout(`
      <h1 style="font-weight:400;">Reset your password</h1>
      <p>Hello ${escapeHtml(name)}, we received a request to reset your password. This link is valid for 30 minutes and can be used once.</p>
      <p><a href="${escapeHtml(`${getConfig().frontendUrl}/auth/reset-password#token=${token}`)}" style="color:#4f5d3f;">Choose a new password</a></p>
      <p style="font-size:14px;color:#6b6a63;">If you did not ask for this, you can ignore this email; your password will not change.</p>`)
  });

const sendEmailVerification = (email, name, token) =>
  sendEmail({
    to: email,
    subject: 'Confirm your Wander World email address',
    html: layout(`
      <h1 style="font-weight:400;">Confirm your email</h1>
      <p>Hello ${escapeHtml(name)}, please confirm this address to publish stories and join the conversation. The link is valid for 24 hours and can be used once.</p>
      <p><a href="${escapeHtml(`${getConfig().frontendUrl}/auth/verify-email#token=${token}`)}" style="color:#4f5d3f;">Confirm my email</a></p>
      <p style="font-size:14px;color:#6b6a63;">If you did not create an account, you can ignore this email.</p>`)
  });

/** Test-only: swap in a fake transport (e.g. nodemailer jsonTransport). Refused outside NODE_ENV=test. */
const setTransporterForTests = (fake) => {
  if (process.env.NODE_ENV !== 'test') throw new Error('setTransporterForTests is only available in tests');
  transporter = fake;
};

module.exports = {
  setTransporterForTests,
  sendEmail,
  sendEmailVerification,
  isEmailConfigured,
  sendNewsletterConfirmation,
  sendNewsletterOptIn,
  sendContactMessage,
  sendPasswordReset
};
