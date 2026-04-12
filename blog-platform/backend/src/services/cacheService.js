/**
 * Cache Service - Redis Integration
 * Handles caching of popular posts and frequently accessed data
 */

const redis = require('redis');

let client;

// Initialize Redis client
const initializeCache = async () => {
  try {
    client = redis.createClient({
      url: process.env.REDIS_URL || 'redis://localhost:6379'
    });

    client.on('error', (err) => {
      console.warn('⚠️  Redis connection failed:', err.message);
      console.warn('   Caching disabled');
    });

    client.on('connect', () => {
      console.log('✅ Redis connected');
    });

    await client.connect();
    return client;
  } catch (error) {
    console.warn('⚠️  Redis initialization failed:', error.message);
    return null;
  }
};

/**
 * Get cached data
 * @param {string} key - Cache key
 * @returns {Promise} - Cached data or null
 */
const getCache = async (key) => {
  try {
    if (!client) return null;
    const data = await client.get(key);
    return data ? JSON.parse(data) : null;
  } catch (error) {
    console.error('Cache get error:', error.message);
    return null;
  }
};

/**
 * Set cached data
 * @param {string} key - Cache key
 * @param {any} data - Data to cache
 * @param {number} expires - Expiration time in seconds
 * @returns {Promise}
 */
const setCache = async (key, data, expires = 3600) => {
  try {
    if (!client) return;
    await client.setEx(key, expires, JSON.stringify(data));
  } catch (error) {
    console.error('Cache set error:', error.message);
  }
};

/**
 * Delete cached data
 * @param {string} key - Cache key
 * @returns {Promise}
 */
const deleteCache = async (key) => {
  try {
    if (!client) return;
    await client.del(key);
  } catch (error) {
    console.error('Cache delete error:', error.message);
  }
};

/**
 * Clear all cache (use with caution)
 * @returns {Promise}
 */
const clearAllCache = async () => {
  try {
    if (!client) return;
    await client.flushDb();
  } catch (error) {
    console.error('Cache clear error:', error.message);
  }
};

/**
 * Cache popular posts
 * @param {Array} posts - Array of posts
 * @returns {Promise}
 */
const cacheTrendingPosts = async (posts) => {
  try {
    await setCache('trending_posts', posts, 3600); // Cache for 1 hour
  } catch (error) {
    console.error('Error caching trending posts:', error.message);
  }
};

/**
 * Get cached trending posts
 * @returns {Promise} - Cached posts or null
 */
const getCachedTrendingPosts = async () => {
  return await getCache('trending_posts');
};

module.exports = {
  initializeCache,
  getCache,
  setCache,
  deleteCache,
  clearAllCache,
  cacheTrendingPosts,
  getCachedTrendingPosts
};
