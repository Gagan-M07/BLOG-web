/**
 * Search and discovery endpoints.
 */

const Post = require('../models/Post');
const { buildListFilter, LIST_FIELDS, SORTS } = require('./postController');
const { asyncHandler, queryString, pagination, paginationMeta } = require('../utils/http');

const cache = new Map();
const cached = async (key, ttlMs, producer) => {
  const hit = cache.get(key);
  if (hit && hit.expires > Date.now()) return hit.value;
  const value = await producer();
  cache.set(key, { value, expires: Date.now() + ttlMs });
  return value;
};

exports.searchPosts = asyncHandler(async (req, res) => {
  const q = queryString(req.query.q, 120);
  const { page, limit, skip } = pagination(req.query, { defaultLimit: 12, maxLimit: 50 });
  const filter = { ...buildListFilter(req.query), $text: { $search: q } };
  const sortKey = queryString(req.query.sort);
  const sort = SORTS[sortKey] || { score: { $meta: 'textScore' }, createdAt: -1 };

  const [posts, total] = await Promise.all([
    Post.find(filter, { score: { $meta: 'textScore' } }).select(LIST_FIELDS).sort(sort).skip(skip).limit(limit),
    Post.countDocuments(filter)
  ]);

  res.json({ success: true, query: q, posts, pagination: paginationMeta(page, limit, total) });
});

exports.filterPosts = asyncHandler(async (req, res) => {
  const { page, limit, skip } = pagination(req.query, { defaultLimit: 12, maxLimit: 50 });
  const filter = buildListFilter(req.query);
  const sort = SORTS[queryString(req.query.sort)] || SORTS.newest;

  const [posts, total] = await Promise.all([
    Post.find(filter).select(LIST_FIELDS).sort(sort).skip(skip).limit(limit),
    Post.countDocuments(filter)
  ]);

  res.json({ success: true, posts, pagination: paginationMeta(page, limit, total) });
});

exports.getCategories = asyncHandler(async (req, res) => {
  const categories = await cached('categories', 60000, () =>
    Post.aggregate([
      { $match: { isDraft: false, category: { $type: 'string', $ne: '' } } },
      { $group: { _id: '$category', count: { $sum: 1 } } },
      { $sort: { count: -1, _id: 1 } },
      { $limit: 30 }
    ])
  );
  res.json({ success: true, categories: categories.map((c) => c._id), counts: categories.map((c) => ({ name: c._id, count: c.count })) });
});

exports.getTags = asyncHandler(async (req, res) => {
  const tags = await cached('tags', 60000, () => Post.distinct('tags', { isDraft: false }));
  res.json({ success: true, tags: tags.filter(Boolean).sort().slice(0, 200) });
});

exports.getDestinations = asyncHandler(async (req, res) => {
  const destinations = await cached('destinations', 60000, () =>
    Post.aggregate([
      { $match: { isDraft: false, 'destination.country': { $type: 'string', $ne: '' } } },
      {
        $group: {
          _id: '$destination.country',
          count: { $sum: 1 },
          cities: { $addToSet: '$destination.city' },
          coverImage: { $first: '$coverImage' }
        }
      },
      { $sort: { count: -1, _id: 1 } },
      { $limit: 24 }
    ])
  );
  res.json({
    success: true,
    destinations: destinations.map((d) => ({
      country: d._id,
      count: d.count,
      cities: d.cities.filter(Boolean).sort(),
      coverImage: d.coverImage || null
    }))
  });
});

exports.clearSearchCache = () => cache.clear();
