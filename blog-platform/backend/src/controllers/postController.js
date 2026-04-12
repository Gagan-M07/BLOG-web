/**
 * Post Controller
 * Handles blog post CRUD operations and advanced features
 */

const Post = require('../models/Post');
const User = require('../models/User');
const { generateSlug, generateExcerpt } = require('../utils/validators');

// Create post
exports.createPost = async (req, res, next) => {
  try {
    const {
      title,
      content,
      slug: providedSlug,
      excerpt,
      tags,
      category,
      coverImage,
      isDraft,
      destination,
      travelType,
      gallery,
      bestPlaces,
      itineraryDays
    } = req.body;

    // Generate slug if not provided
    let slug = providedSlug || generateSlug(title);

    // Check if slug already exists
    const existingPost = await Post.findOne({ slug });
    if (existingPost) {
      slug = `${slug}-${Date.now()}`;
    }

    // Generate excerpt if not provided
    const finalExcerpt = excerpt || generateExcerpt(content);

    const post = new Post({
      title,
      slug,
      content,
      excerpt: finalExcerpt,
      author: req.userId,
      tags: tags || [],
      category: category || '',
      destination: destination || {},
      travelType: travelType || 'story',
      gallery: Array.isArray(gallery) ? gallery : [],
      bestPlaces: Array.isArray(bestPlaces) ? bestPlaces : [],
      itineraryDays: Array.isArray(itineraryDays) ? itineraryDays : [],
      coverImage: coverImage || null,
      isDraft: isDraft || false
    });

    await post.save();
    await post.populate('author', 'name email avatar');

    res.status(201).json({
      success: true,
      message: 'Post created successfully',
      post
    });
  } catch (error) {
    next(error);
  }
};

// Get all posts with pagination and filters
exports.getAllPosts = async (req, res, next) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;
    const { category, tag, isDraft, country, city, travelType } = req.query;

    // Build filter
    const filter = { isDraft: false };
    if (category) filter.category = category.toLowerCase();
    if (tag) filter.tags = { $in: [tag.toLowerCase()] };
    if (country) filter['destination.country'] = String(country).toLowerCase();
    if (city) filter['destination.city'] = String(city).toLowerCase();
    if (travelType) filter.travelType = String(travelType).toLowerCase();

    // If user is requesting their own draft posts
    if (isDraft === 'true' && req.userId) {
      filter.author = req.userId;
      filter.isDraft = true;
    }

    // Execute query
    const posts = await Post.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate('author', 'name email avatar');

    const total = await Post.countDocuments(filter);

    res.json({
      success: true,
      posts,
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

// Get single post by slug
exports.getPostBySlug = async (req, res, next) => {
  try {
    const { slug } = req.params;

    const post = await Post.findOne({ slug }).populate('author', 'name email avatar bio');

    if (!post) {
      return res.status(404).json({
        success: false,
        message: 'Post not found'
      });
    }

    // Increment views atomically (avoids full-document validation failures on legacy docs)
    await Post.updateOne({ _id: post._id }, { $inc: { views: 1 } });
    post.views = Number(post.views || 0) + 1;

    // Get related posts (defensive for legacy documents missing tags/category)
    const relatedConditions = [];
    if (Array.isArray(post.tags) && post.tags.length > 0) {
      relatedConditions.push({ tags: { $in: post.tags } });
    }
    if (post.category) {
      relatedConditions.push({ category: post.category });
    }

    const relatedQuery = {
      _id: { $ne: post._id },
      isDraft: false
    };
    if (relatedConditions.length > 0) {
      relatedQuery.$or = relatedConditions;
    }

    const relatedPosts = await Post.find(relatedQuery)
      .sort({ views: -1, createdAt: -1 })
      .limit(3)
      .select('slug title excerpt coverImage author destination travelType');

    res.json({
      success: true,
      post,
      relatedPosts
    });
  } catch (error) {
    next(error);
  }
};

// Update post
exports.updatePost = async (req, res, next) => {
  try {
    const { slug } = req.params;
    const {
      title,
      content,
      excerpt,
      tags,
      category,
      coverImage,
      isDraft,
      destination,
      travelType,
      gallery,
      bestPlaces,
      itineraryDays
    } = req.body;

    const post = await Post.findOne({ slug });
    if (!post) {
      return res.status(404).json({
        success: false,
        message: 'Post not found'
      });
    }

    // Check if user is author or admin
    if (post.author.toString() !== req.userId && req.user?.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'You do not have permission to update this post'
      });
    }

    // Update fields
    if (title) post.title = title;
    if (content) post.content = content;
    if (excerpt !== undefined) post.excerpt = excerpt;
    if (tags) post.tags = tags;
    if (category !== undefined) post.category = category;
    if (destination !== undefined) post.destination = destination;
    if (travelType !== undefined) post.travelType = travelType;
    if (gallery !== undefined) post.gallery = gallery;
    if (bestPlaces !== undefined) post.bestPlaces = bestPlaces;
    if (itineraryDays !== undefined) post.itineraryDays = itineraryDays;
    if (coverImage !== undefined) post.coverImage = coverImage;
    if (isDraft !== undefined) post.isDraft = isDraft;

    await post.save();
    await post.populate('author', 'name email avatar');

    res.json({
      success: true,
      message: 'Post updated successfully',
      post
    });
  } catch (error) {
    next(error);
  }
};

// Delete post
exports.deletePost = async (req, res, next) => {
  try {
    const { slug } = req.params;

    const post = await Post.findOne({ slug });
    if (!post) {
      return res.status(404).json({
        success: false,
        message: 'Post not found'
      });
    }

    // Check if user is author or admin
    if (post.author.toString() !== req.userId && req.user?.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'You do not have permission to delete this post'
      });
    }

    await Post.findByIdAndDelete(post._id);

    res.json({
      success: true,
      message: 'Post deleted successfully'
    });
  } catch (error) {
    next(error);
  }
};

// Toggle like on post
exports.toggleLike = async (req, res, next) => {
  try {
    const { slug } = req.params;

    const post = await Post.findOne({ slug });
    if (!post) {
      return res.status(404).json({
        success: false,
        message: 'Post not found'
      });
    }

    const userIndex = post.likes.indexOf(req.userId);
    if (userIndex > -1) {
      post.likes.splice(userIndex, 1);
    } else {
      post.likes.push(req.userId);
    }

    await post.save();

    res.json({
      success: true,
      message: userIndex > -1 ? 'Like removed' : 'Post liked',
      likes: post.likes.length,
      isLiked: userIndex === -1
    });
  } catch (error) {
    next(error);
  }
};

// Toggle bookmark on post
exports.toggleBookmark = async (req, res, next) => {
  try {
    const { slug } = req.params;

    const post = await Post.findOne({ slug });
    if (!post) {
      return res.status(404).json({
        success: false,
        message: 'Post not found'
      });
    }

    const user = await User.findById(req.userId).select('_id bookmarks');
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    const isAlreadyBookmarked = user.bookmarks.some(
      (bookmarkId) => bookmarkId.toString() === post._id.toString()
    );

    if (isAlreadyBookmarked) {
      await User.updateOne(
        { _id: req.userId },
        { $pull: { bookmarks: post._id } }
      );
    } else {
      await User.updateOne(
        { _id: req.userId },
        { $addToSet: { bookmarks: post._id } }
      );
    }

    res.json({
      success: true,
      message: isAlreadyBookmarked ? 'Bookmark removed' : 'Post bookmarked',
      isBookmarked: !isAlreadyBookmarked
    });
  } catch (error) {
    next(error);
  }
};

// Get trending posts
exports.getTrendingPosts = async (req, res, next) => {
  try {
    const posts = await Post.find({ isDraft: false })
      .sort({ views: -1, likes: -1 })
      .limit(5)
      .select('slug title excerpt coverImage author views likes');

    res.json({
      success: true,
      posts
    });
  } catch (error) {
    next(error);
  }
};

// Get user's posts
exports.getUserPosts = async (req, res, next) => {
  try {
    const posts = await Post.find({ author: req.userId })
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      posts
    });
  } catch (error) {
    next(error);
  }
};
