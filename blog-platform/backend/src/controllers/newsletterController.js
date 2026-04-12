const crypto = require('crypto');
const NewsletterSubscriber = require('../models/NewsletterSubscriber');
const { sendNewsletterConfirmation } = require('../services/emailService');

const createToken = () => crypto.randomBytes(24).toString('hex');

exports.subscribe = async (req, res, next) => {
  try {
    const { email, name } = req.body;
    const normalizedEmail = String(email).trim().toLowerCase();

    let subscriber = await NewsletterSubscriber.findOne({ email: normalizedEmail });
    const isNewSubscriber = !subscriber;

    if (!subscriber) {
      subscriber = await NewsletterSubscriber.create({
        email: normalizedEmail,
        name: name || '',
        isSubscribed: true,
        unsubscribeToken: createToken(),
        unsubscribedAt: null
      });
    } else {
      subscriber.name = name || subscriber.name || '';
      subscriber.isSubscribed = true;
      subscriber.unsubscribedAt = null;
      if (!subscriber.unsubscribeToken) {
        subscriber.unsubscribeToken = createToken();
      }
      await subscriber.save();
    }

    const mailResult = await sendNewsletterConfirmation(
      subscriber.email,
      subscriber.unsubscribeToken
    );

    res.status(isNewSubscriber ? 201 : 200).json({
      success: true,
      message: subscriber.isSubscribed
        ? 'Subscription active. Check your inbox for confirmation.'
        : 'Subscription updated successfully.',
      emailStatus: mailResult.success ? 'sent' : 'not_configured'
    });
  } catch (error) {
    next(error);
  }
};

exports.unsubscribeByToken = async (req, res, next) => {
  try {
    const { token } = req.params;
    const subscriber = await NewsletterSubscriber.findOne({ unsubscribeToken: token });

    if (!subscriber) {
      return res.status(404).json({
        success: false,
        message: 'Subscription not found'
      });
    }

    if (!subscriber.isSubscribed) {
      return res.json({
        success: true,
        message: 'You are already unsubscribed'
      });
    }

    subscriber.isSubscribed = false;
    subscriber.unsubscribedAt = new Date();
    await subscriber.save();

    return res.json({
      success: true,
      message: 'You have been unsubscribed successfully'
    });
  } catch (error) {
    next(error);
  }
};

exports.getSubscribers = async (req, res, next) => {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.max(1, Math.min(100, Number(req.query.limit) || 20));
    const skip = (page - 1) * limit;

    const [subscribers, total] = await Promise.all([
      NewsletterSubscriber.find()
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .select('email name isSubscribed source createdAt unsubscribedAt'),
      NewsletterSubscriber.countDocuments()
    ]);

    res.json({
      success: true,
      subscribers,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    next(error);
  }
};
