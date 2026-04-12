/**
 * Bookmark Model - Handles user bookmarks
 */

const mongoose = require('mongoose');

const bookmarkSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Please add a user ID']
    },
    postId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Post',
      required: [true, 'Please add a post ID']
    },
    createdAt: {
      type: Date,
      default: Date.now
    }
  },
  {
    timestamps: true
  }
);

// Ensure each user can only bookmark a post once
bookmarkSchema.index({ userId: 1, postId: 1 }, { unique: true });

module.exports = mongoose.model('Bookmark', bookmarkSchema);
