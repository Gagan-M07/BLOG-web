/**
 * Search Controller
 * Handles blog post search functionality
 */

const Post = require('../models/Post');

// Search posts
exports.searchPosts = async (req, res, next) => {
  try {
    const { q, limit = 10, page = 1 } = req.query;

    if (!q || q.trim().length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Search query is required'
      });
    }

    const skip = (page - 1) * limit;

    // MongoDB text search
    const posts = await Post.find(
      { $text: { $search: q }, isDraft: false },
      { score: { $meta: 'textScore' } }
    )
      .sort({ score: { $meta: 'textScore' }, createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit))
      .populate('author', 'name email avatar');

    const total = await Post.countDocuments(
      { $text: { $search: q }, isDraft: false }
    );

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
      const tagArray = Array.isArray(tags) ? tags : [tags];
      filter.tags = { $in: tagArray.map(t => t.toLowerCase()) };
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
