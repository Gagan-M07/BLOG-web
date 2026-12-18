const dateFormatter = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
const shortDate = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
const compact = new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 });
const relative = new Intl.RelativeTimeFormat('en', { numeric: 'auto' });

const toDate = (value) => {
  const date = value ? new Date(value) : null;
  return date && !Number.isNaN(date.getTime()) ? date : null;
};

export const formatDate = (value) => {
  const date = toDate(value);
  return date ? dateFormatter.format(date) : '';
};

export const formatShortDate = (value) => {
  const date = toDate(value);
  return date ? shortDate.format(date) : '';
};

export const formatCompact = (value) => compact.format(Number(value || 0));

export const timeAgo = (value) => {
  const date = toDate(value);
  if (!date) return '';
  const seconds = Math.round((date.getTime() - Date.now()) / 1000);
  const units = [
    ['year', 31536000],
    ['month', 2592000],
    ['week', 604800],
    ['day', 86400],
    ['hour', 3600],
    ['minute', 60]
  ];
  for (const [unit, size] of units) {
    if (Math.abs(seconds) >= size) return relative.format(Math.round(seconds / size), unit);
  }
  return 'just now';
};

export const titleCase = (value = '') =>
  String(value)
    .split(/[\s_-]+/)
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');

export const placeLabel = (destination = {}) =>
  [destination.city, destination.country].filter(Boolean).map(titleCase).join(', ');

export const initials = (name = '') =>
  String(name)
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('') || '·';

export const TRAVEL_TYPES = [
  { value: 'guide', label: 'Guide' },
  { value: 'itinerary', label: 'Itinerary' },
  { value: 'story', label: 'Story' },
  { value: 'tips', label: 'Practical tips' },
  { value: 'review', label: 'Review' }
];

export const travelTypeLabel = (value) => TRAVEL_TYPES.find((t) => t.value === value)?.label || 'Story';

export const CATEGORIES = ['adventure', 'culture', 'nature', 'food', 'beach', 'city', 'slow travel', 'history'];

export const storyDate = (post) => post?.publishedAt || post?.createdAt;
