/**
 * Upload Service - Cloudinary Integration
 * Handles image uploads to Cloudinary
 */

const cloudinary = require('cloudinary').v2;

const hasCloudinaryConfig = () =>
  Boolean(
    process.env.CLOUDINARY_CLOUD_NAME &&
    process.env.CLOUDINARY_API_KEY &&
    process.env.CLOUDINARY_API_SECRET
  );
const MAX_DATA_URI_SIZE_BYTES = 2 * 1024 * 1024;
const ALLOWED_DATA_URI_MIME = /^data:image\/(jpeg|jpg|png|webp|gif);base64,/i;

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

/**
 * Upload from base64/data URI (used by file input uploads from frontend)
 * @param {string} imageData - data:image/...;base64,...
 * @param {string} folder - Cloudinary folder
 * @returns {Promise}
 */
const uploadFromDataUri = async (imageData, folder = 'blog') => {
  try {
    if (typeof imageData !== 'string' || !ALLOWED_DATA_URI_MIME.test(imageData)) {
      return {
        success: false,
        message: 'Invalid image format. Only jpeg, png, webp, and gif are allowed.'
      };
    }

    const base64Payload = imageData.split(',')[1] || '';
    const approximateBytes = Math.floor((base64Payload.length * 3) / 4);
    if (approximateBytes > MAX_DATA_URI_SIZE_BYTES) {
      return {
        success: false,
        message: 'Image size exceeds 2MB limit.'
      };
    }

    if (!hasCloudinaryConfig()) {
      if (process.env.NODE_ENV === 'production') {
        return {
          success: false,
          message: 'Avatar upload service is not configured'
        };
      }
      return {
        success: true,
        url: imageData
      };
    }

    const result = await cloudinary.uploader.upload(imageData, {
      folder: folder,
      resource_type: 'image',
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
  uploadFromUrl,
  uploadFromDataUri
};
