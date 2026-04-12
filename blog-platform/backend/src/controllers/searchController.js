/**
 * Search Controller
 * Handles blog post search functionality
 */

const Post = require('../models/Post');

// Search posts
exports.searchPosts = async (req, res, next) => {
  try {
    const {
      q,
      category,
      tags,
      country,
      city,
      travelType,
      limit = 10,
      page = 1
    } = req.query;

    if (!q || q.trim().length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Search query is required'
      });
    }

    const parsedPage = Math.max(1, Number(page) || 1);
    const parsedLimit = Math.max(1, Math.min(100, Number(limit) || 10));
    const skip = (parsedPage - 1) * parsedLimit;

    const filter = {
      $text: { $search: String(q).trim() },
      isDraft: false
    };

    if (category) {
      filter.category = String(category).toLowerCase();
    }
    if (country) {
      filter['destination.country'] = String(country).toLowerCase();
    }
    if (city) {
      filter['destination.city'] = String(city).toLowerCase();
    }
    if (travelType) {
      filter.travelType = String(travelType).toLowerCase();
    }
    if (tags) {
      const tagArray = (Array.isArray(tags) ? tags : String(tags).split(','))
        .map((tag) => String(tag).trim().toLowerCase())
        .filter(Boolean);
      if (tagArray.length > 0) {
        filter.tags = { $in: tagArray };
      }
    }

    // MongoDB text search
    const posts = await Post.find(
      filter,
      { score: { $meta: 'textScore' } }
    )
      .sort({ score: { $meta: 'textScore' }, createdAt: -1 })
      .skip(skip)
      .limit(parsedLimit)
      .populate('author', 'name email avatar');

    const total = await Post.countDocuments(filter);

    res.json({
      success: true,
      posts,
      pagination: {
        page: parsedPage,
        limit: parsedLimit,
        total,
        pages: Math.ceil(total / parsedLimit)
      }
    });
  } catch (error) {
    next(error);
  }
};

// Search by filters
exports.filterPosts = async (req, res, next) => {
  try {
    const { category, tags, sort = '-createdAt', limit = 10, page = 1, country, city, travelType } = req.query;

    const filter = { isDraft: false };

    if (category) {
      filter.category = category.toLowerCase();
    }
    if (country) {
      filter['destination.country'] = String(country).toLowerCase();
    }
    if (city) {
      filter['destination.city'] = String(city).toLowerCase();
    }
    if (travelType) {
      filter.travelType = String(travelType).toLowerCase();
    }

    if (tags) {
      const tagArray = (Array.isArray(tags) ? tags : String(tags).split(','))
        .map((t) => String(t).trim().toLowerCase())
        .filter(Boolean);
      if (tagArray.length > 0) {
        filter.tags = { $in: tagArray };
      }
    }

    const skip = (page - 1) * limit;

    const posts = await Post.find(filter)
      .sort(sort)
      .skip(skip)
      .limit(parseInt(limit))
      .populate('author', 'name email avatar');

    const total = await Post.countDocuments(filter);

    res.json({
      success: true,
      posts,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    next(error);
  }
};

// Get all categories
exports.getCategories = async (req, res, next) => {
  try {
    const categories = await Post.distinct('category', { isDraft: false });

    res.json({
      success: true,
      categories: categories.filter(c => c && c.length > 0)
    });
  } catch (error) {
    next(error);
  }
};

// Get all tags
exports.getTags = async (req, res, next) => {
  try {
    const posts = await Post.find({ isDraft: false }, { tags: 1 });
    const tagsSet = new Set();

    posts.forEach(post => {
      post.tags.forEach(tag => {
        if (tag) tagsSet.add(tag.toLowerCase());
      });
    });

    const tags = Array.from(tagsSet).sort();

    res.json({
      success: true,
      tags
    });
  } catch (error) {
    next(error);
  }
};
