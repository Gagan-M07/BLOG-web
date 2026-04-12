const mongoose = require('mongoose');

const newsletterSubscriberSchema = new mongoose.Schema(
  {
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\w+([\.-]?\w+)*@\w+([\.-]?\w+)*(\.\w{2,3})+$/, 'Please add a valid email']
    },
    name: {
      type: String,
      trim: true,
      maxlength: [80, 'Name cannot be more than 80 characters'],
      default: ''
    },
    isSubscribed: {
      type: Boolean,
      default: true,
      index: true
    },
    unsubscribedAt: {
      type: Date,
      default: null
    },
    unsubscribeToken: {
      type: String,
      required: true,
      unique: true,
      index: true
    },
    source: {
      type: String,
      trim: true,
      default: 'website'
    }
  },
  { timestamps: true }
);

module.exports = mongoose.model('NewsletterSubscriber', newsletterSubscriberSchema);
