const mongoose = require('mongoose');
const Collection = require('../models/Collection');

// Create a new collection
const createCollection = async (req, res, next) => {
  try {
    const { name, description, color } = req.body;
    const userId = req.userId;

    const collection = new Collection({
      user: userId,
      name: name.trim(),
      description: description?.trim() || '',
      color: color || '#6366f1',
      posts: []
    });

    const saved = await collection.save();
    await saved.populate('user', 'name email');

    return res.status(201).json({
      success: true,
      message: 'Collection created successfully',
      collection: saved
    });
  } catch (err) {
    return next(err);
  }
};

// Get all collections for current user
const getCollections = async (req, res, next) => {
  try {
    const userId = req.userId;

    const collections = await Collection.find({ user: userId })
      .populate('user', 'name email')
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      message: 'Collections fetched successfully',
      collections
    });
  } catch (err) {
    return next(err);
  }
};

// Add post to collection
const addPostToCollection = async (req, res, next) => {
  try {
    const { collectionId, postId } = req.body;
    const userId = req.userId;

    if (!collectionId || !postId) {
      return res.status(400).json({ success: false, message: 'Collection ID and Post ID are required' });
    }
    if (!mongoose.Types.ObjectId.isValid(collectionId) || !mongoose.Types.ObjectId.isValid(postId)) {
      return res.status(400).json({ success: false, message: 'Invalid collection or post identifier' });
    }

    const collection = await Collection.findOne({
      _id: collectionId,
      user: userId
    });

    if (!collection) {
      return res.status(404).json({ success: false, message: 'Collection not found' });
    }

    if (!collection.posts.some((id) => id.toString() === postId)) {
      collection.posts.push(new mongoose.Types.ObjectId(postId));
      await collection.save();
    }

    await collection.populate('posts');
    return res.status(200).json({
      success: true,
      message: 'Post added to collection',
      collection
    });
  } catch (err) {
    return next(err);
  }
};

// Remove post from collection
const removePostFromCollection = async (req, res, next) => {
  try {
    const { collectionId, postId } = req.body;
    const userId = req.userId;

    if (!collectionId || !postId) {
      return res.status(400).json({ success: false, message: 'Collection ID and Post ID are required' });
    }
    if (!mongoose.Types.ObjectId.isValid(collectionId) || !mongoose.Types.ObjectId.isValid(postId)) {
      return res.status(400).json({ success: false, message: 'Invalid collection or post identifier' });
    }

    const collection = await Collection.findOne({
      _id: collectionId,
      user: userId
    });

    if (!collection) {
      return res.status(404).json({ success: false, message: 'Collection not found' });
    }

    collection.posts = collection.posts.filter(id => id.toString() !== postId);
    await collection.save();

    await collection.populate('posts');
    return res.status(200).json({
      success: true,
      message: 'Post removed from collection',
      collection
    });
  } catch (err) {
    return next(err);
  }
};

// Delete collection
const deleteCollection = async (req, res, next) => {
  try {
    const { collectionId } = req.params;
    const userId = req.userId;
    if (!mongoose.Types.ObjectId.isValid(collectionId)) {
      return res.status(400).json({ success: false, message: 'Invalid collection identifier' });
    }

    const result = await Collection.findOneAndDelete({
      _id: collectionId,
      user: userId
    });

    if (!result) {
      return res.status(404).json({ success: false, message: 'Collection not found' });
    }

    return res.status(200).json({ success: true, message: 'Collection deleted' });
  } catch (err) {
    return next(err);
  }
};

module.exports = {
  createCollection,
  getCollections,
  addPostToCollection,
  removePostFromCollection,
  deleteCollection
};
