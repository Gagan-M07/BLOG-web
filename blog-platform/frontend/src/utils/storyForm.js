import { titleCase } from './format';
import { isAllowedMapEmbed, isHttpsUrl } from './embeds';

/** Form model for the story editor and its conversion to/from the API shape. */
export const EMPTY = {
  title: '',
  excerpt: '',
  content: '',
  coverImage: '',
  coverImageAlt: '',
  travelType: 'story',
  category: '',
  tags: '',
  country: '',
  city: '',
  mapEmbedUrl: '',
  gallery: [],
  bestPlaces: [],
  itineraryDays: []
};

export const fromPost = (post) => ({
  title: post.title || '',
  excerpt: post.excerpt || '',
  content: post.content || '',
  coverImage: post.coverImage || '',
  coverImageAlt: post.coverImageAlt || '',
  travelType: post.travelType || 'story',
  category: post.category || '',
  tags: (post.tags || []).join(', '),
  country: titleCase(post.destination?.country || ''),
  city: titleCase(post.destination?.city || ''),
  mapEmbedUrl: post.destination?.mapEmbedUrl || '',
  gallery: post.gallery || [],
  bestPlaces: (post.bestPlaces || []).map(({ name = '', description = '', mapLink = '' }) => ({ name, description, mapLink })),
  itineraryDays: (post.itineraryDays || []).map(({ title = '', description = '' }) => ({ title, description }))
});

export const parseTags = (value) =>
  [...new Set(value.split(',').map((t) => t.trim().toLowerCase()).filter(Boolean))];

export const toPayload = (form, isDraft) => ({
  title: form.title.trim(),
  excerpt: form.excerpt.trim(),
  content: form.content,
  coverImage: form.coverImage.trim() || null,
  coverImageAlt: form.coverImageAlt.trim(),
  travelType: form.travelType,
  category: form.category,
  tags: parseTags(form.tags),
  destination: { country: form.country.trim(), city: form.city.trim(), mapEmbedUrl: form.mapEmbedUrl.trim() || null },
  gallery: form.gallery,
  bestPlaces: form.bestPlaces.filter((p) => p.name.trim()).map((p) => ({ name: p.name.trim(), description: p.description.trim(), mapLink: p.mapLink.trim() })),
  itineraryDays: form.itineraryDays.filter((d) => d.title.trim()).map((d) => ({ title: d.title.trim(), description: d.description.trim() })),
  isDraft
});

/** Client-side checks that mirror the API's rules. Returns { field: message }. */
export function validateStory(form, { publishing }) {
  const errors = {};
  const title = form.title.trim();
  if (title.length < 5 || title.length > 200) errors.title = 'Title must be 5-200 characters';
  if (form.content.trim().length < 50) errors.content = 'Write at least 50 characters';
  if (form.content.length > 100000) errors.content = 'The story is longer than 100,000 characters';
  if (form.excerpt.length > 500) errors.excerpt = 'Summary cannot exceed 500 characters';
  if (form.coverImage.trim() && !isHttpsUrl(form.coverImage.trim())) errors.coverImage = 'Use an https:// image address';
  if (publishing && form.coverImage.trim() && !form.coverImageAlt.trim()) errors.coverImageAlt = 'Describe the cover image for people who cannot see it';
  if (form.country.trim() && form.country.trim().length < 2) errors.country = 'Country must be at least 2 characters';
  if (form.city.trim() && form.city.trim().length < 2) errors.city = 'City must be at least 2 characters';
  if (form.mapEmbedUrl.trim() && !isAllowedMapEmbed(form.mapEmbedUrl.trim())) errors.mapEmbedUrl = 'Use a Google Maps or OpenStreetMap embed link';
  const tags = parseTags(form.tags);
  if (tags.length > 10) errors.tags = 'Use up to 10 tags';
  if (tags.some((t) => t.length > 30)) errors.tags = 'Each tag must be 30 characters or fewer';
  if (form.itineraryDays.some((d) => d.description.trim() && d.title.trim().length < 2)) errors.itineraryDays = 'Every itinerary day needs a title';
  if (form.bestPlaces.some((p) => (p.description.trim() || p.mapLink.trim()) && p.name.trim().length < 2)) errors.bestPlaces = 'Every place needs a name';
  if (form.bestPlaces.some((p) => p.mapLink.trim() && !isHttpsUrl(p.mapLink.trim()))) errors.bestPlaces = 'Place map links must start with https://';
  return errors;
}

