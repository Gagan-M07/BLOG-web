/**
 * Content helpers: slugs, excerpts, URL safety and the map-embed allowlist.
 */

const generateSlug = (title) =>
  String(title || '')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .replace(/[^\w\s-]/g, '')
    .replace(/[\s_]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);

/** Plain-text excerpt from Markdown/HTML content. */
const generateExcerpt = (content, maxLength = 180) => {
  // Bound regex work even for malformed Markdown supplied by an untrusted author.
  const text = String(content || '').slice(0, 4096)
    .replace(/^\s{0,3}#{1,6}\s.*$/gm, ' ') // headings are not part of the summary
    .replace(/<[^>]*>/g, ' ')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/[#>*_`~-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (text.length <= maxLength) return text;
  return `${text.slice(0, maxLength).replace(/\s+\S*$/, '')}…`;
};

const countWords = (content) => String(content || '').trim().split(/\s+/).filter(Boolean).length;

const isHttpsUrl = (value) => {
  if (typeof value !== 'string' || value.length > 2048) return false;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && Boolean(url.hostname) && !url.username && !url.password;
  } catch {
    return false;
  }
};

/**
 * Only these providers may be rendered inside an <iframe> on article pages.
 * Anything else is rejected at write time so arbitrary iframes cannot be injected.
 */
const MAP_EMBED_RULES = [
  { host: /^(www\.)?google\.com$/i, path: /^\/maps\/embed/ },
  { host: /^maps\.google\.com$/i, path: /^\/maps/ },
  { host: /^(www\.)?openstreetmap\.org$/i, path: /^\/export\/embed\.html$/ }
];

const isAllowedMapEmbed = (value) => {
  if (!isHttpsUrl(value)) return false;
  const url = new URL(value);
  return MAP_EMBED_RULES.some((rule) => rule.host.test(url.hostname) && rule.path.test(url.pathname));
};

const normalizeTags = (tags) => {
  if (!Array.isArray(tags)) return [];
  const cleaned = tags
    .filter((tag) => typeof tag === 'string')
    .map((tag) => tag.trim().toLowerCase().replace(/\s+/g, ' '))
    .filter((tag) => tag.length > 0 && tag.length <= 30);
  return Array.from(new Set(cleaned)).slice(0, 10);
};

module.exports = {
  generateSlug,
  generateExcerpt,
  countWords,
  isHttpsUrl,
  isAllowedMapEmbed,
  normalizeTags
};
