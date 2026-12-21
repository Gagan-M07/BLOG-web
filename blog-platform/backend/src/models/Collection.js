const mongoose = require('mongoose');

const collectionSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    name: { type: String, required: true, trim: true, maxlength: 80 },
    description: { type: String, trim: true, maxlength: 300, default: '' },
    color: { type: String, default: '#5b6b4e', trim: true, match: /^#([0-9a-fA-F]{6}|[0-9a-fA-F]{3})$/ },
    posts: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Post' }],
    isPublic: { type: Boolean, default: false }
  },
  { timestamps: true }
);

collectionSchema.index({ user: 1, createdAt: -1 });

module.exports = mongoose.model('Collection', collectionSchema);
