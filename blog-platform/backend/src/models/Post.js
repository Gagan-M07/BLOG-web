/**
 * Post Model - Handles blog posts
 */

const mongoose = require('mongoose');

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
      index: true
    },
    content: {
      type: String,
      required: [true, 'Please add content']
    },
    excerpt: {
      type: String,
      maxlength: [500, 'Excerpt cannot be more than 500 characters']
    },
    author: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Please add an author']
    },
    tags: [
      {
        type: String,
        trim: true,
        lowercase: true
      }
    ],
    category: {
      type: String,
      trim: true,
      lowercase: true
    },
    destination: {
      country: {
        type: String,
        trim: true,
        lowercase: true
      },
      city: {
        type: String,
        trim: true,
        lowercase: true
      },
      mapEmbedUrl: {
        type: String,
        trim: true,
        default: null
      }
    },
    travelType: {
      type: String,
      enum: ['guide', 'story', 'itinerary', 'tips', 'review'],
      lowercase: true,
      default: 'story'
    },
    gallery: [
      {
        type: String,
        trim: true
      }
    ],
    bestPlaces: [
      {
        name: { type: String, trim: true },
        description: { type: String, trim: true },
        mapLink: { type: String, trim: true }
      }
    ],
    itineraryDays: [
      {
        title: {
          type: String,
          trim: true
        },
        description: {
          type: String,
          trim: true
        }
      }
    ],
    coverImage: {
      type: String,
      default: null
    },
    readingTime: {
      type: Number,
      default: 1
    },
    views: {
      type: Number,
      default: 0
    },
    likes: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
      }
    ],
    bookmarks: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
      }
    ],
    isDraft: {
      type: Boolean,
      default: false
    },
    createdAt: {
      type: Date,
      default: Date.now,
      index: true
    },
    updatedAt: {
      type: Date,
      default: Date.now
    }
  },
  {
    timestamps: true
  }
);

// Create text index for full-text search
postSchema.index({ title: 'text', content: 'text', tags: 'text', 'destination.country': 'text', 'destination.city': 'text' });

// Calculate reading time before saving
postSchema.pre('save', function () {
  if (this.content) {
    const wordCount = this.content.split(/\s+/).length;
    this.readingTime = Math.ceil(wordCount / 200); // 200 words per minute
  }
});

// Auto-populate author on find
postSchema.pre(/^find/, function () {
  if (this.options._recursed) return;
  this.populate({
    path: 'author',
    select: 'name email avatar'
  });
});

module.exports = mongoose.model('Post', postSchema);
