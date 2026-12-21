/**
 * Post controller: CRUD, listing, likes and bookmarks for travel stories.
 */

const Post = require('../models/Post');
const User = require('../models/User');
const Comment = require('../models/Comment');
const Collection = require('../models/Collection');
const { generateSlug, generateExcerpt, normalizeTags } = require('../utils/content');
const { asyncHandler, queryString, pagination, paginationMeta, isObjectId } = require('../utils/http');

// Fields returned in lists. The full Markdown body is only sent on the article page.
const LIST_FIELDS = 'title slug excerpt coverImage coverImageAlt author category tags destination travelType readingTime views likes isDraft createdAt publishedAt updatedAt';

const SORTS = {
  newest: { createdAt: -1 },
  oldest: { createdAt: 1 },
  popular: { views: -1, createdAt: -1 },
  title: { title: 1 }
};

const { canManageResource, adminNeedsMfa } = require('../lib/access');
const { emailVerificationProblem } = require('../middleware/authMiddleware');

// Explains a refusal: admins without two-step sign-in get a code the frontend can act on.
const forbidden = (res, user, message) => res.status(403).json(adminNeedsMfa(user)
  ? { success: false, code: 'MFA_SETUP_REQUIRED', message: 'Turn on two-step sign-in in your account settings to manage other people\'s stories.' }
  : { success: false, message });

const canManage = (post, user) => canManageResource(post.author, user);

/** Copies only allowlisted, already-validated fields from the request body (prevents mass assignment). */
const pickPostFields = (body) => {
  const fields = {};
  if (body.title !== undefined) fields.title = body.title;
  if (body.content !== undefined) fields.content = body.content;
  if (body.excerpt !== undefined) fields.excerpt = body.excerpt || '';
  if (body.category !== undefined) fields.category = (body.category || '').toLowerCase();
  if (body.tags !== undefined) fields.tags = normalizeTags(body.tags);
  if (body.travelType !== undefined) fields.travelType = body.travelType;
  if (body.coverImage !== undefined) fields.coverImage = body.coverImage || null;
  if (body.coverImageAlt !== undefined) fields.coverImageAlt = body.coverImageAlt || '';
  if (body.isDraft !== undefined) fields.isDraft = body.isDraft === true;
  if (body.destination !== undefined) {
    const d = body.destination || {};
    fields.destination = {
      country: d.country || '',
      city: d.city || '',
      mapEmbedUrl: d.mapEmbedUrl || null
    };
  }
  if (body.gallery !== undefined) fields.gallery = body.gallery || [];
  if (body.bestPlaces !== undefined) {
    fields.bestPlaces = (body.bestPlaces || []).map((p) => ({
      name: p.name,
      description: p.description || '',
      mapLink: p.mapLink || ''
    }));
  }
  if (body.itineraryDays !== undefined) {
    fields.itineraryDays = (body.itineraryDays || []).map((d) => ({ title: d.title, description: d.description || '' }));
  }
  return fields;
};

const uniqueSlug = async (title) => {
  const base = generateSlug(title) || 'story';
  let slug = base;
  for (let attempt = 2; await Post.exists({ slug }); attempt += 1) {
    slug = `${base}-${attempt}`;
    if (attempt > 50) {
      slug = `${base}-${Date.now().toString(36)}`;
      break;
    }
  }
  return slug;
};

/** Builds a safe Mongo filter from query parameters (all values are coerced to strings). */
const buildListFilter = (query) => {
  const filter = { isDraft: false };
  const category = queryString(query.category, 40).toLowerCase();
  const country = queryString(query.country, 80).toLowerCase();
  const city = queryString(query.city, 80).toLowerCase();
  const travelType = queryString(query.travelType, 20).toLowerCase();
  const author = queryString(query.author, 24);
  const tagList = [queryString(query.tag, 30), ...queryString(query.tags, 300).split(',')]
    .map((t) => t.trim().toLowerCase())
    .filter(Boolean)
    .slice(0, 10);

  if (category) filter.category = category;
  if (country) filter['destination.country'] = country;
  if (city) filter['destination.city'] = city;
  if (travelType) filter.travelType = travelType;
  if (isObjectId(author)) filter.author = author;
  if (tagList.length) filter.tags = { $in: tagList };
  return filter;
};

exports.buildListFilter = buildListFilter;
exports.LIST_FIELDS = LIST_FIELDS;
exports.SORTS = SORTS;

exports.createPost = asyncHandler(async (req, res) => {
  const fields = pickPostFields(req.body);
  const post = await Post.create({
    ...fields,
    slug: await uniqueSlug(fields.title),
    excerpt: fields.excerpt || generateExcerpt(fields.content),
    author: req.userId // never taken from the request body
  });
  await post.populate({ path: 'author', select: 'name avatar bio' });
  res.status(201).json({ success: true, message: post.isDraft ? 'Draft saved' : 'Story published', post });
});

exports.getAllPosts = asyncHandler(async (req, res) => {
  const { page, limit, skip } = pagination(req.query, { defaultLimit: 10, maxLimit: 50 });
  const filter = buildListFilter(req.query);
  const sort = SORTS[queryString(req.query.sort)] || SORTS.newest;

  const [posts, total] = await Promise.all([
    Post.find(filter).select(LIST_FIELDS).sort(sort).skip(skip).limit(limit),
    Post.countDocuments(filter)
  ]);

  res.json({ success: true, posts, pagination: paginationMeta(page, limit, total) });
});

exports.getPostBySlug = asyncHandler(async (req, res) => {
  const post = await Post.findOne({ slug: req.params.slug });

  // Drafts are only visible to their author and admins; everyone else gets a 404.
  if (!post || (post.isDraft && !canManage(post, req.user))) {
    return res.status(404).json({ success: false, message: 'Story not found' });
  }

  const viewer = { isLiked: false, isBookmarked: false, canEdit: canManage(post, req.user) };
  if (req.userId) {
    viewer.isLiked = post.likes.some((id) => String(id) === req.userId);
    viewer.isBookmarked = Boolean(await User.exists({ _id: req.userId, bookmarks: post._id }));
  }

  if (!post.isDraft) {
    await Post.updateOne({ _id: post._id }, { $inc: { views: 1 } });
    post.views += 1;
  }

  const related = [];
  if (post.tags?.length) related.push({ tags: { $in: post.tags } });
  if (post.category) related.push({ category: post.category });
  if (post.destination?.country) related.push({ 'destination.country': post.destination.country });

  const relatedPosts = related.length
    ? await Post.find({ _id: { $ne: post._id }, isDraft: false, $or: related })
      .select('slug title excerpt coverImage coverImageAlt author destination travelType readingTime createdAt publishedAt')
      .sort({ views: -1, createdAt: -1 })
      .limit(3)
    : [];

  const commentCount = await Comment.countDocuments({ postId: post._id });

  res.json({ success: true, post: { ...post.toJSON(), commentCount }, relatedPosts, viewer });
});

exports.updatePost = asyncHandler(async (req, res) => {
  const post = await Post.findOne({ slug: req.params.slug });
  if (!post) return res.status(404).json({ success: false, message: 'Story not found' });
  if (!canManage(post, req.user)) return forbidden(res, req.user, 'You do not have permission to edit this story');

  const fields = pickPostFields(req.body);
  // Editing a live story (or publishing a draft) is publishing: it needs a confirmed email.
  const staysDraft = fields.isDraft === true || (post.isDraft && fields.isDraft === undefined);
  const problem = staysDraft ? null : emailVerificationProblem(req.user);
  if (problem) return res.status(problem.status).json(problem.body);

  Object.assign(post, fields);
  if (fields.content !== undefined && !fields.excerpt && !post.excerpt) {
    post.excerpt = generateExcerpt(post.content);
  }
  await post.save();
  await post.populate({ path: 'author', select: 'name avatar bio' });

  res.json({ success: true, message: 'Story updated', post });
});

exports.deletePost = asyncHandler(async (req, res) => {
  const post = await Post.findOne({ slug: req.params.slug });
  if (!post) return res.status(404).json({ success: false, message: 'Story not found' });
  if (!canManage(post, req.user)) return forbidden(res, req.user, 'You do not have permission to delete this story');

  await Promise.all([
    Post.deleteOne({ _id: post._id }),
    Comment.deleteMany({ postId: post._id }),
    User.updateMany({ bookmarks: post._id }, { $pull: { bookmarks: post._id } }),
    Collection.updateMany({ posts: post._id }, { $pull: { posts: post._id } })
  ]);

  res.json({ success: true, message: 'Story deleted' });
});

exports.toggleLike = asyncHandler(async (req, res) => {
  const post = await Post.findOne({ slug: req.params.slug, isDraft: false }).select('_id likes').setOptions({ skipAuthorPopulate: true });
  if (!post) return res.status(404).json({ success: false, message: 'Story not found' });

  const isLiked = post.likes.some((id) => String(id) === req.userId);
  // Atomic update avoids lost likes when two requests race.
  const updated = await Post.findByIdAndUpdate(
    post._id,
    isLiked ? { $pull: { likes: req.userId } } : { $addToSet: { likes: req.userId } },
    { returnDocument: 'after', projection: { likes: 1 } }
  ).setOptions({ skipAuthorPopulate: true });

  res.json({ success: true, isLiked: !isLiked, likesCount: updated.likes.length });
});

exports.toggleBookmark = asyncHandler(async (req, res) => {
  const post = await Post.findOne({ slug: req.params.slug, isDraft: false }).select('_id').setOptions({ skipAuthorPopulate: true });
  if (!post) return res.status(404).json({ success: false, message: 'Story not found' });

  const isBookmarked = Boolean(await User.exists({ _id: req.userId, bookmarks: post._id }));
  await User.updateOne(
    { _id: req.userId },
    isBookmarked ? { $pull: { bookmarks: post._id } } : { $addToSet: { bookmarks: post._id } }
  );

  res.json({ success: true, isBookmarked: !isBookmarked, message: isBookmarked ? 'Removed from saved stories' : 'Saved' });
});

exports.getTrendingPosts = asyncHandler(async (req, res) => {
  const posts = await Post.find({ isDraft: false }).select(LIST_FIELDS).sort({ views: -1, createdAt: -1 }).limit(5);
  res.json({ success: true, posts });
});

exports.getUserPosts = asyncHandler(async (req, res) => {
  const posts = await Post.find({ author: req.userId }).select(LIST_FIELDS).sort({ updatedAt: -1 }).limit(200);
  res.json({ success: true, posts });
});
