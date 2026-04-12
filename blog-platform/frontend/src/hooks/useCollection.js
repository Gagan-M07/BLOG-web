import { useState, useCallback } from 'react';
import apiClient from '../api/client';

export function useCollection() {
  const [collections, setCollections] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  const fetchCollections = useCallback(async () => {
    try {
      setIsLoading(true);
      setError('');
      const response = await apiClient.get('/collections');
      setCollections(response.collections || []);
      return response.collections;
    } catch (err) {
      const message = err?.message || 'Failed to fetch collections';
      setError(message);
      return null;
    } finally {
      setIsLoading(false);
    }
  }, []);

  const createCollection = useCallback(async (name, description, color) => {
    try {
      setError('');
      const response = await apiClient.post('/collections', {
        name,
        description,
        color
      });
      setCollections(prev => [response.collection, ...prev]);
      return response.collection;
    } catch (err) {
      const message = err?.message || 'Failed to create collection';
      setError(message);
      return null;
    }
  }, []);

  const addPostToCollection = useCallback(async (collectionId, postId) => {
    try {
      setError('');
      const response = await apiClient.post('/collections/add-post', {
        collectionId,
        postId
      });
      setCollections(prev =>
        prev.map(col =>
          col._id === collectionId ? response.collection : col
        )
      );
      return response.collection;
    } catch (err) {
      const message = err?.message || 'Failed to add post to collection';
      setError(message);
      return null;
    }
  }, []);

  const removePostFromCollection = useCallback(async (collectionId, postId) => {
    try {
      setError('');
      const response = await apiClient.post('/collections/remove-post', {
        collectionId,
        postId
      });
      setCollections(prev =>
        prev.map(col =>
          col._id === collectionId ? response.collection : col
        )
      );
      return response.collection;
    } catch (err) {
      const message = err?.message || 'Failed to remove post from collection';
      setError(message);
      return null;
    }
  }, []);

  const deleteCollection = useCallback(async (collectionId) => {
    try {
      setError('');
      await apiClient.delete(`/collections/${collectionId}`);
      setCollections(prev => prev.filter(col => col._id !== collectionId));
      return true;
    } catch (err) {
      const message = err?.message || 'Failed to delete collection';
      setError(message);
      return false;
    }
  }, []);

  return {
    collections,
    isLoading,
    error,
    fetchCollections,
    createCollection,
    addPostToCollection,
    removePostFromCollection,
    deleteCollection
  };
}
