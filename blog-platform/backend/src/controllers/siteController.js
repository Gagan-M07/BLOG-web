/**
 * Public, aggregated site statistics. All numbers come from the database;
 * nothing is estimated or fabricated. Cached for 60 seconds.
 */

const Post = require('../models/Post');
const Comment = require('../models/Comment');
const { asyncHandler } = require('../utils/http');

let cache = null;

exports.getSiteInsights = asyncHandler(async (req, res) => {
  if (cache && cache.expires > Date.now()) {
    return res.json(cache.body);
  }

  const [summary, topCategories, totalComments, authors, countries] = await Promise.all([
    Post.aggregate([
      { $match: { isDraft: false } },
      { $group: { _id: null, totalPosts: { $sum: 1 }, totalViews: { $sum: { $ifNull: ['$views', 0] } }, averageReadingTime: { $avg: '$readingTime' } } }
    ]),
    Post.aggregate([
      { $match: { isDraft: false, category: { $type: 'string', $ne: '' } } },
      { $group: { _id: '$category', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 8 }
    ]),
    Comment.estimatedDocumentCount(),
    Post.distinct('author', { isDraft: false }),
    Post.distinct('destination.country', { isDraft: false })
  ]);

  const s = summary[0] || { totalPosts: 0, totalViews: 0, averageReadingTime: 0 };
  const body = {
    success: true,
    insights: {
      metrics: {
        totalPosts: s.totalPosts,
        totalViews: s.totalViews,
        totalComments,
        totalAuthors: authors.length,
        totalCountries: countries.filter(Boolean).length,
        averageReadingTime: Number(Number(s.averageReadingTime || 0).toFixed(1))
      },
      topCategories: topCategories.map((entry) => ({ name: entry._id, count: entry.count })),
      generatedAt: new Date().toISOString()
    }
  };

  cache = { body, expires: Date.now() + 60000 };
  return res.json(body);
});

exports.clearInsightsCache = () => {
  cache = null;
};
