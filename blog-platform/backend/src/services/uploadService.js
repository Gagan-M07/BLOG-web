/**
 * Upload Service - Cloudinary Integration
 * Handles image uploads to Cloudinary
 */

const cloudinary = require('cloudinary').v2;

// Configure Cloudinary
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET
});

;

/**
 * Upload image to Cloudinary
 * @param {string} filePath - Local file path
 * @param {string} folder - Cloudinary folder
 * @returns {Promise} - Upload result
 */
const uploadImage = async (filePath, folder = 'blog') => {
  try {
    const result = await cloudinary.uploader.upload(filePath, {
      folder: folder,
      resource_type: 'auto',
      quality: 'auto',
      fetch_format: 'auto'
    });

    return {
      success: true,
      url: result.secure_url,
      publicId: result.public_id
    };
  } catch (error) {
    return {
      success: false,
      message: error.message
    };
  }
};

/**
 * Delete image from Cloudinary
 * @param {string} publicId - Cloudinary public ID
 * @returns {Promise} - Delete result
 */
const deleteImage = async (publicId) => {
  try {
    const result = await cloudinary.uploader.destroy(publicId);
    return {
      success: true,
      message: 'Image deleted successfully'
    };
  } catch (error) {
    return {
      success: false,
      message: error.message
    };
  }
};

/**
 * Upload from URL
 * @param {string} url - Image URL
 * @param {string} folder - Cloudinary folder
 * @returns {Promise} - Upload result
 */
const uploadFromUrl = async (url, folder = 'blog') => {
  try {
    const result = await cloudinary.uploader.upload(url, {
      folder: folder,
      resource_type: 'auto',
      quality: 'auto',
      fetch_format: 'auto'
    });

    return {
      success: true,
      url: result.secure_url,
      publicId: result.public_id
    };
  } catch (error) {
    return {
      success: false,
      message: error.message
    };
  }
};

module.exports = {
  uploadImage,
  deleteImage,
  uploadFromUrl
};
