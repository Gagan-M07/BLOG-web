const crypto = require('crypto');
const NewsletterSubscriber = require('../models/NewsletterSubscriber');
const { sendNewsletterConfirmation, sendNewsletterOptIn, isEmailConfigured } = require('../services/emailService');
const { asyncHandler, pagination, paginationMeta } = require('../utils/http');

const createToken = () => crypto.randomBytes(24).toString('hex');

const digest = (token) => crypto.createHash('sha256').update(token).digest('hex');
const CONFIRM_TTL = 24 * 60 * 60 * 1000;

exports.subscribe = asyncHandler(async (req, res) => {
  if (!isEmailConfigured()) {
    return res.status(503).json({ success: false, message: 'Newsletter signup is unavailable right now.' });
  }
  const { email, name } = req.body;
  const token = crypto.randomBytes(32).toString('hex');
  const pending = {
    isSubscribed: false,
    confirmationTokenHash: digest(token),
    confirmationExpires: new Date(Date.now() + CONFIRM_TTL),
    ...(name ? { name } : {})
  };

  // One pending email per address until expiration; never overwrite an active subscription.
  let subscriber = await NewsletterSubscriber.findOneAndUpdate(
    { email, isSubscribed: false, $or: [{ confirmationExpires: { $exists: false } }, { confirmationExpires: { $lte: new Date() } }] },
    { $set: pending },
    { returnDocument: 'after', runValidators: true }
  );
  if (!subscriber) {
    try {
      subscriber = await NewsletterSubscriber.create({ email, ...pending, unsubscribeToken: createToken(), source: 'website' });
    } catch (error) {
      if (error.code !== 11000) throw error;
      // Another request already created the record, or the address is active.
    }
  }

  // A generic response and asynchronous delivery avoid revealing subscriber existence.
  res.status(200).json({ success: true, message: 'If confirmation is needed, check your inbox for the subscription link.' });
  if (subscriber) {
    const sent = await sendNewsletterOptIn(subscriber.email, token);
    if (!sent.success) {
      await NewsletterSubscriber.updateOne({ _id: subscriber._id, confirmationTokenHash: digest(token) }, {
        $unset: { confirmationTokenHash: 1, confirmationExpires: 1 }
      });
    }
  }
});

exports.confirmSubscription = asyncHandler(async (req, res) => {
  const subscriber = await NewsletterSubscriber.findOneAndUpdate(
    { confirmationTokenHash: digest(req.body.token), confirmationExpires: { $gt: new Date() }, isSubscribed: false },
    { $set: { isSubscribed: true, unsubscribedAt: null, unsubscribeToken: createToken() }, $unset: { confirmationTokenHash: 1, confirmationExpires: 1 } },
    { returnDocument: 'after' }
  );
  if (!subscriber) return res.status(400).json({ success: false, message: 'This confirmation link is invalid or has expired.' });
  res.json({ success: true, message: 'Subscription confirmed. Welcome to Wander World!' });
  await sendNewsletterConfirmation(subscriber.email, subscriber.unsubscribeToken);
});

exports.unsubscribeByToken = asyncHandler(async (req, res) => {
  const subscriber = await NewsletterSubscriber.findOneAndUpdate(
    { unsubscribeToken: req.params.token || req.body.token },
    { $set: { isSubscribed: false, unsubscribedAt: new Date() }, $unset: { confirmationTokenHash: 1, confirmationExpires: 1 } },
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
