const mongoose = require('mongoose');
const Collection = require('../models/Collection');

// Create a new collection
const createCollection = async (req, res) => {
  try {
    const { name, description, color } = req.body;
    const userId = req.userId;

    if (!name || name.trim() === '') {
      return res.status(400).json({ message: 'Collection name is required' });
    }

    const collection = new Collection({
      user: userId,
      name: name.trim(),
      description: description?.trim() || '',
      color: color || '#6366f1',
      posts: []
    });

    const saved = await collection.save();
    await saved.populate('user', 'name email');

    return res.status(201).json({ collection: saved });
  } catch (err) {
    console.error('Error creating collection:', err);
    return res.status(500).json({ message: 'Failed to create collection' });
  }
};

// Get all collections for current user
const getCollections = async (req, res) => {
  try {
    const userId = req.userId;

    const collections = await Collection.find({ user: userId })
      .populate('user', 'name email')
      .sort({ createdAt: -1 });

    return res.status(200).json({ collections });
  } catch (err) {
    console.error('Error fetching collections:', err);
    return res.status(500).json({ message: 'Failed to fetch collections' });
  }
};

// Add post to collection
const addPostToCollection = async (req, res) => {
  try {
    const { collectionId, postId } = req.body;
    const userId = req.userId;

    if (!collectionId || !postId) {
      return res.status(400).json({ message: 'Collection ID and Post ID are required' });
    }
    if (!mongoose.Types.ObjectId.isValid(collectionId) || !mongoose.Types.ObjectId.isValid(postId)) {
      return res.status(400).json({ message: 'Invalid collection or post identifier' });
    }

    const collection = await Collection.findOne({
      _id: collectionId,
      user: userId
    });

    if (!collection) {
      return res.status(404).json({ message: 'Collection not found' });
    }

    if (!collection.posts.some((id) => id.toString() === postId)) {
      collection.posts.push(new mongoose.Types.ObjectId(postId));
      await collection.save();
    }

    await collection.populate('posts');
    return res.status(200).json({ collection });
  } catch (err) {
    console.error('Error adding post to collection:', err);
    return res.status(500).json({ message: 'Failed to add post to collection' });
  }
};

// Remove post from collection
const removePostFromCollection = async (req, res) => {
  try {
    const { collectionId, postId } = req.body;
    const userId = req.userId;

    if (!collectionId || !postId) {
      return res.status(400).json({ message: 'Collection ID and Post ID are required' });
    }
    if (!mongoose.Types.ObjectId.isValid(collectionId) || !mongoose.Types.ObjectId.isValid(postId)) {
      return res.status(400).json({ message: 'Invalid collection or post identifier' });
    }

    const collection = await Collection.findOne({
      _id: collectionId,
      user: userId
    });

    if (!collection) {
      return res.status(404).json({ message: 'Collection not found' });
    }

    collection.posts = collection.posts.filter(id => id.toString() !== postId);
    await collection.save();

    await collection.populate('posts');
    return res.status(200).json({ collection });
  } catch (err) {
    console.error('Error removing post from collection:', err);
    return res.status(500).json({ message: 'Failed to remove post from collection' });
  }
};

// Delete collection
const deleteCollection = async (req, res) => {
  try {
    const { collectionId } = req.params;
    const userId = req.userId;
    if (!mongoose.Types.ObjectId.isValid(collectionId)) {
      return res.status(400).json({ message: 'Invalid collection identifier' });
    }

    const result = await Collection.findOneAndDelete({
      _id: collectionId,
      user: userId
    });

    if (!result) {
      return res.status(404).json({ message: 'Collection not found' });
    }

    return res.status(200).json({ message: 'Collection deleted' });
  } catch (err) {
    console.error('Error deleting collection:', err);
    return res.status(500).json({ message: 'Failed to delete collection' });
  }
};

module.exports = {
  createCollection,
  getCollections,
  addPostToCollection,
  removePostFromCollection,
  deleteCollection
};
