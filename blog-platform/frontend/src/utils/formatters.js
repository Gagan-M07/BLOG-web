/**
 * Formatters for Frontend
 */

import { formatDistanceToNow, format } from 'date-fns';

// Format date to relative time (e.g., "2 hours ago")
export const formatTimeAgo = (date) => {
  return formatDistanceToNow(new Date(date), { addSuffix: true });
};

// Format date to readable format (e.g., "January 15, 2025")
export const formatDate = (date, formatStr = 'MMMM d, yyyy') => {
  return format(new Date(date), formatStr);
};

// Format date to short format (e.g., "Jan 15, 2025")
export const formatDateShort = (date) => {
  return format(new Date(date), 'MMM d, yyyy');
};

// Generate slug from text
export const generateSlug = (text) => {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-+|-+$/g, '');
};

// Truncate text
export const truncateText = (text, maxLength = 150) => {
  if (!text) return '';
  if (text.length <= maxLength) return text;
  return text.substring(0, maxLength).trim() + '...';
};

// Calculate reading time
export const calculateReadingTime = (content) => {
  if (!content) return 1;
  const wordsPerMinute = 200;
  const wordCount = content.split(/\s+/).length;
  return Math.ceil(wordCount / wordsPerMinute);
};

// Extract excerpt from content
export const extractExcerpt = (content, maxLength = 150) => {
  if (!content) return '';
  let text = content.replace(/<[^>]*>/g, ''); // Remove HTML tags
  return truncateText(text, maxLength);
};

// Format number with commas (e.g., "1,234")
export const formatNumber = (num) => {
  return num.toLocaleString();
};

// Format bytes to readable size
export const formatBytes = (bytes, decimals = 2) => {
  if (bytes === 0) return '0 Bytes';

  const k = 1024;
  const dm = decimals < 0 ? 0 : decimals;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));

  return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i];
};

// Capitalize first letter
export const capitalize = (str) => {
  if (!str) return '';
  return str.charAt(0).toUpperCase() + str.slice(1);
};

// Get initials from name
export const getInitials = (name) => {
  if (!name) return '??';
  return name
    .split(' ')
    .map(word => word[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);
};
