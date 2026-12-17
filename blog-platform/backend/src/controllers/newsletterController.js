const crypto = require('crypto');
const NewsletterSubscriber = require('../models/NewsletterSubscriber');
const { sendNewsletterConfirmation } = require('../services/emailService');
const { asyncHandler, pagination, paginationMeta } = require('../utils/http');

const createToken = () => crypto.randomBytes(24).toString('hex');

exports.subscribe = asyncHandler(async (req, res) => {
  const { email, name } = req.body;

  const subscriber = await NewsletterSubscriber.findOneAndUpdate(
    { email },
    {
      $set: { isSubscribed: true, unsubscribedAt: null, ...(name ? { name } : {}) },
      $setOnInsert: { unsubscribeToken: createToken(), source: 'website' }
    },
    { returnDocument: 'after', upsert: true, runValidators: true }
  );

  await sendNewsletterConfirmation(subscriber.email, subscriber.unsubscribeToken);

  // Same response for new and existing addresses, so the endpoint cannot be used to test who is subscribed.
  res.status(200).json({ success: true, message: 'Thanks. Please check your inbox for a confirmation.' });
});

exports.unsubscribeByToken = asyncHandler(async (req, res) => {
  const subscriber = await NewsletterSubscriber.findOneAndUpdate(
    { unsubscribeToken: req.params.token },
    { $set: { isSubscribed: false, unsubscribedAt: new Date() } },
    { returnDocument: 'after' }
  );
  if (!subscriber) {
    return res.status(404).json({ success: false, message: 'This unsubscribe link is not valid.' });
  }
  return res.json({ success: true, message: 'You have been unsubscribed. You will not receive further emails.' });
});

exports.getSubscribers = asyncHandler(async (req, res) => {
  const { page, limit, skip } = pagination(req.query, { defaultLimit: 20, maxLimit: 100 });
  const [subscribers, total] = await Promise.all([
    NewsletterSubscriber.find()
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .select('email name isSubscribed source createdAt unsubscribedAt'),
    NewsletterSubscriber.countDocuments()
  ]);
  res.json({ success: true, subscribers, pagination: paginationMeta(page, limit, total) });
});
