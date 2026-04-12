/**
 * Site Controller
 * Provides aggregated, real-time public insights for landing pages
 */

const Post = require('../models/Post');
const User = require('../models/User');
const Comment = require('../models/Comment');

exports.getSiteInsights = async (req, res, next) => {
  try {
    const [postSummary, topCategories, totalUsers, totalComments, latestPosts, distinctAuthors] = await Promise.all([
      Post.aggregate([
        { $match: { isDraft: false } },
        {
          $project: {
            views: { $ifNull: ['$views', 0] },
            likesCount: { $size: { $ifNull: ['$likes', []] } },
            readingTime: { $ifNull: ['$readingTime', 1] }
          }
        },
        {
          $group: {
            _id: null,
            totalPosts: { $sum: 1 },
            totalViews: { $sum: '$views' },
            totalLikes: { $sum: '$likesCount' },
            averageReadingTime: { $avg: '$readingTime' }
          }
        }
      ]),
      Post.aggregate([
        {
          $match: {
            isDraft: false,
            category: { $type: 'string', $ne: '' }
          }
        },
        {
          $group: {
            _id: '$category',
            count: { $sum: 1 }
          }
        },
        { $sort: { count: -1 } },
        { $limit: 8 }
      ]),
      User.countDocuments(),
      Comment.countDocuments(),
      Post.find({ isDraft: false })
        .sort({ createdAt: -1 })
        .limit(4)
        .select('title slug excerpt coverImage category readingTime views likes createdAt')
        .populate('author', 'name avatar'),
      Post.distinct('author', { isDraft: false })
    ]);

    const summary = postSummary[0] || {
      totalPosts: 0,
      totalViews: 0,
      totalLikes: 0,
      averageReadingTime: 0
    };

    res.json({
      success: true,
      insights: {
        metrics: {
          totalPosts: summary.totalPosts,
          totalViews: summary.totalViews,
          totalLikes: summary.totalLikes,
          totalUsers,
          totalComments,
          totalAuthors: distinctAuthors.length,
          averageReadingTime: Number(summary.averageReadingTime || 0).toFixed(1)
        },
        topCategories: topCategories.map((entry) => ({
          name: entry._id,
          count: entry.count
        })),
        latestPosts,
        generatedAt: new Date().toISOString()
      }
    });
  } catch (error) {
    next(error);
  }
};
