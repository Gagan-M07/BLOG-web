/**
 * Comment model: reader comments on posts.
 */

const mongoose = require('mongoose');

const commentSchema = new mongoose.Schema(
  {
    postId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Post',
      required: [true, 'Please add a post ID']
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Please add a user ID']
    },
    comment: {
      type: String,
      required: [true, 'Please add a comment'],
      maxlength: [1000, 'Comment cannot be more than 1000 characters'],
      trim: true
    },
    likes: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }]
  },
  {
    timestamps: true
  }
);

commentSchema.index({ postId: 1, createdAt: -1 });
commentSchema.index({ createdAt: -1 });

commentSchema.pre(/^find/, function populateUser() {
  if (this.getOptions().skipUserPopulate) return;
  this.populate({ path: 'userId', select: 'name avatar' });
});

commentSchema.set('toJSON', {
  transform: (_doc, ret) => {
    ret.likesCount = Array.isArray(ret.likes) ? ret.likes.length : 0;
    delete ret.likes;
    delete ret.__v;
    return ret;
  }
});

module.exports = mongoose.model('Comment', commentSchema);
