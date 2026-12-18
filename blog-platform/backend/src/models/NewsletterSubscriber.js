const mongoose = require('mongoose');
const validator = require('validator');

const newsletterSubscriberSchema = new mongoose.Schema(
  {
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      maxlength: 254,
      validate: { validator: (value) => validator.isEmail(value), message: 'Please add a valid email' }
    },
    name: {
      type: String,
      trim: true,
      maxlength: [80, 'Name cannot be more than 80 characters'],
      default: ''
    },
    isSubscribed: { type: Boolean, default: false, index: true },
    confirmationTokenHash: { type: String, select: false, index: true },
    confirmationExpires: { type: Date, select: false },
    unsubscribedAt: { type: Date, default: null },
    unsubscribeToken: { type: String, required: true, unique: true },
    source: { type: String, trim: true, default: 'website' }
  },
  { timestamps: true }
);

module.exports = mongoose.model('NewsletterSubscriber', newsletterSubscriberSchema);
