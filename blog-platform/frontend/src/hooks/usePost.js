/**
 * usePost Hook
 * Custom hook for post operations (fetch, create, update, delete)
 */

import { useState, useCallback } from 'react';
import apiClient from '../api/client';

export const usePost = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);

  // Fetch all posts
  const getPosts = useCallback(async (page = 1, limit = 10, filters = {}) => {
    setIsLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      params.set('page', String(page));
      params.set('limit', String(limit));
      Object.entries(filters || {}).forEach(([key, value]) => {
        if (value !== undefined && value !== null && value !== '') {
          params.set(key, String(value));
        }
      });
      const response = await apiClient.get(`/posts?${params}`);
      return response;
    } catch (err) {
      setError(err.message || 'Failed to fetch posts');
      return null;
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Fetch single post by slug
  const getPostBySlug = useCallback(async (slug) => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await apiClient.get(`/posts/${slug}`);
      return response;
    } catch (err) {
      setError(err.message || 'Failed to fetch post');
      return null;
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Create post
  const createPost = useCallback(async (postData) => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await apiClient.post('/posts', postData);
      return response;
    } catch (err) {
      const validationMessage = Array.isArray(err?.errors) && err.errors.length > 0
        ? err.errors.map((item) => item.message).join(' | ')
        : '';
      setError(validationMessage || err.message || 'Failed to create post');
      return null;
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Update post
  const updatePost = useCallback(async (slug, postData) => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await apiClient.put(`/posts/${slug}`, postData);
      return response;
    } catch (err) {
      const validationMessage = Array.isArray(err?.errors) && err.errors.length > 0
        ? err.errors.map((item) => item.message).join(' | ')
        : '';
      setError(validationMessage || err.message || 'Failed to update post');
      return null;
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Delete post
  const deletePost = useCallback(async (slug) => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await apiClient.delete(`/posts/${slug}`);
      return response;
    } catch (err) {
      setError(err.message || 'Failed to delete post');
      return null;
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Toggle like
  const toggleLike = useCallback(async (slug) => {
    try {
      const response = await apiClient.post(`/posts/${slug}/like`);
      return response;
    } catch (err) {
      setError(err.message || 'Failed to toggle like');
      return null;
    }
  }, []);

  // Toggle bookmark
  const toggleBookmark = useCallback(async (slug) => {
    try {
      const response = await apiClient.post(`/posts/${slug}/bookmark`);
      return response;
    } catch (err) {
      setError(err.message || 'Failed to toggle bookmark');
      return null;
    }
  }, []);

  // Get trending posts
  const getTrendingPosts = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await apiClient.get('/posts/trending');
      return response;
    } catch (err) {
      setError(err.message || 'Failed to fetch trending posts');
      return null;
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Search posts
  const searchPosts = useCallback(async (query, page = 1, limit = 10, filters = {}) => {
    setIsLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      params.set('q', query);
      params.set('page', String(page));
      params.set('limit', String(limit));
      Object.entries(filters || {}).forEach(([key, value]) => {
        if (value !== undefined && value !== null && value !== '') {
          params.set(key, String(value));
        }
      });
      const response = await apiClient.get(`/search?${params.toString()}`);
      return response;
    } catch (err) {
      setError(err.message || 'Failed to search posts');
      return null;
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Get public site insights
  const getSiteInsights = useCallback(async () => {
    try {
      const response = await apiClient.get('/site/insights');
      return response;
    } catch (err) {
      setError(err.message || 'Failed to fetch site insights');
      return null;
    }
  }, []);

  return {
    isLoading,
    error,
    getPosts,
    getPostBySlug,
    createPost,
    updatePost,
    deletePost,
    toggleLike,
    toggleBookmark,
    getTrendingPosts,
    searchPosts,
    getSiteInsights,
    setError
  };
};
