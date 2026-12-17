/**
 * Post model: travel stories, guides and itineraries.
 */

const mongoose = require('mongoose');
const { countWords } = require('../utils/content');

const TRAVEL_TYPES = ['guide', 'story', 'itinerary', 'tips', 'review'];
const PUBLIC_AUTHOR_FIELDS = 'name avatar bio';

const postSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Please add a title'],
      trim: true,
      maxlength: [200, 'Title cannot be more than 200 characters']
    },
    slug: {
      type: String,
      required: [true, 'Please add a slug'],
      unique: true,
      lowercase: true,
      trim: true
    },
    content: {
      type: String,
      required: [true, 'Please add content'],
      maxlength: [100000, 'Content is too long']
    },
    excerpt: {
      type: String,
      trim: true,
      maxlength: [500, 'Excerpt cannot be more than 500 characters']
    },
    author: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Please add an author']
    },
    tags: [{ type: String, trim: true, lowercase: true, maxlength: 30 }],
    category: { type: String, trim: true, lowercase: true, maxlength: 40 },
    destination: {
      country: { type: String, trim: true, lowercase: true, maxlength: 80 },
      city: { type: String, trim: true, lowercase: true, maxlength: 80 },
      mapEmbedUrl: { type: String, trim: true, default: null }
    },
    travelType: {
      type: String,
      enum: TRAVEL_TYPES,
      lowercase: true,
      default: 'story'
    },
    gallery: [{ type: String, trim: true }],
    bestPlaces: [
      {
        name: { type: String, trim: true, maxlength: 120 },
        description: { type: String, trim: true, maxlength: 500 },
        mapLink: { type: String, trim: true }
      }
    ],
    itineraryDays: [
      {
        title: { type: String, trim: true, maxlength: 120 },
        description: { type: String, trim: true, maxlength: 2000 }
      }
    ],
    coverImage: { type: String, default: null },
    coverImageAlt: { type: String, trim: true, maxlength: 200, default: '' },
    readingTime: { type: Number, default: 1 },
    views: { type: Number, default: 0 },
    likes: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    isDraft: { type: Boolean, default: false },
    publishedAt: { type: Date, default: null }
  },
  {
    timestamps: true
  }
);

// Text index (unchanged from the original so existing Atlas indexes are not in conflict).
postSchema.index({ title: 'text', content: 'text', tags: 'text', 'destination.country': 'text', 'destination.city': 'text' });
// Listing, filtering and "my posts" queries.
postSchema.index({ isDraft: 1, createdAt: -1 });
postSchema.index({ author: 1, createdAt: -1 });
postSchema.index({ isDraft: 1, category: 1, createdAt: -1 });
postSchema.index({ tags: 1 });
postSchema.index({ 'destination.country': 1, 'destination.city': 1 });

postSchema.pre('save', function computeDerivedFields() {
  if (this.isModified('content')) {
    this.readingTime = Math.max(1, Math.ceil(countWords(this.content) / 200));
  }
  if (!this.isDraft && !this.publishedAt) {
    this.publishedAt = new Date();
  }
});

// Populate only public author fields. Email addresses are never exposed on public endpoints.
postSchema.pre(/^find/, function populateAuthor() {
  if (this.getOptions().skipAuthorPopulate) return;
  this.populate({ path: 'author', select: PUBLIC_AUTHOR_FIELDS });
});

postSchema.set('toJSON', {
  transform: (_doc, ret) => {
    ret.likesCount = Array.isArray(ret.likes) ? ret.likes.length : 0;
    delete ret.likes;
    delete ret.bookmarks;
    delete ret.__v;
    return ret;
  }
});

module.exports = mongoose.model('Post', postSchema);
module.exports.TRAVEL_TYPES = TRAVEL_TYPES;
module.exports.PUBLIC_AUTHOR_FIELDS = PUBLIC_AUTHOR_FIELDS;
