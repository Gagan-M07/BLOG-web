/**
 * Validation utility functions
 */

const { body } = require('express-validator');

// Password strength validator
const isStrongPassword = (password) => {
  const hasUpperCase = /[A-Z]/.test(password);
  const hasLowerCase = /[a-z]/.test(password);
  const hasNumbers = /\d/.test(password);
  const hasSpecialChar = /[!@#$%^&*(),.?":{}|<>]/.test(password);

  return hasLowerCase && hasUpperCase && hasNumbers;
};

// Slug generator
const generateSlug = (title) => {
  return title
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '') // Remove special characters
    .replace(/\s+/g, '-') // Replace spaces with hyphens
    .replace(/-+/g, '-') // Replace multiple hyphens with single hyphen
    .replace(/^-+|-+$/g, ''); // Remove leading/trailing hyphens
};

// Reading time calculator
const calculateReadingTime = (content) => {
  const wordsPerMinute = 200;
  const wordCount = content.split(/\s+/).length;
  return Math.ceil(wordCount / wordsPerMinute);
};

// Excerpt generator
const generateExcerpt = (content, maxLength = 150) => {
  let excerpt = content.replace(/<[^>]*>/g, ''); // Remove HTML tags if any
  if (excerpt.length > maxLength) {
    excerpt = excerpt.substring(0, maxLength).trim() + '...';
  }
  return excerpt;
};

module.exports = {
  isStrongPassword,
  generateSlug,
  calculateReadingTime,
  generateExcerpt
};
