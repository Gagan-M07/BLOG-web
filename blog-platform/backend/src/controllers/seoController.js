/**
 * Search-engine files generated from real published content.
 * Served under /api/seo/* and exposed at /sitemap.xml and /robots.txt on the
 * frontend domain through Vercel rewrites.
 */

const Post = require('../models/Post');
const { getConfig } = require('../config/env');
const { asyncHandler } = require('../utils/http');

const CACHE_MS = 60 * 60 * 1000;
let cache = { xml: null, at: 0 };

const xmlEscape = (value) =>
  String(value).replace(/[<>&'"]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', "'": '&apos;', '"': '&quot;' })[c]);

const STATIC_PATHS = ['/', '/search', '/destinations', '/about', '/contact', '/privacy', '/terms', '/guidelines'];

exports.sitemap = asyncHandler(async (req, res) => {
  if (!cache.xml || Date.now() - cache.at > CACHE_MS) {
    const base = getConfig().frontendUrl;
    const posts = await Post.find({ isDraft: false })
      .select('slug updatedAt')
      .sort({ updatedAt: -1 })
      .limit(45000)
      .setOptions({ skipAuthorPopulate: true })
      .lean();
    const urls = [
      ...STATIC_PATHS.map((path) => `<url><loc>${xmlEscape(base + path)}</loc></url>`),
      ...posts.map(
        (p) => `<url><loc>${xmlEscape(`${base}/post/${p.slug}`)}</loc><lastmod>${new Date(p.updatedAt).toISOString()}</lastmod></url>`
      )
    ];
    cache = {
      xml: `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`,
      at: Date.now()
    };
  }
  res.type('application/xml').set('Cache-Control', 'public, max-age=3600').send(cache.xml);
});

exports.robots = (req, res) => {
  const base = getConfig().frontendUrl;
  const body = [
    'User-agent: *',
    'Allow: /',
    'Disallow: /admin',
    'Disallow: /profile',
    'Disallow: /dashboard',
    'Disallow: /write',
    'Disallow: /edit/',
    'Disallow: /auth/',
    'Disallow: /api/',
    '',
    `Sitemap: ${base}/sitemap.xml`,
    ''
  ].join('\n');
  res.type('text/plain').set('Cache-Control', 'public, max-age=3600').send(body);
};

exports.resetSitemapCache = () => {
  cache = { xml: null, at: 0 };
};
