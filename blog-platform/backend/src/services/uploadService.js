/**
 * Image uploads to Cloudinary.
 *
 * Images arrive as base64 data URIs. Before anything is sent to Cloudinary we:
 *  - accept only JPEG, PNG, WebP and GIF (never SVG, which can carry scripts),
 *  - check the decoded bytes' magic number matches the declared type,
 *  - enforce a size limit on the decoded bytes,
 *  - let Cloudinary generate a random public id (no user-controlled file names),
 *  - re-encode the image, which strips EXIF metadata such as GPS location.
 */

const cloudinary = require('cloudinary').v2;
const { getConfig } = require('../config/env');

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const DATA_URI = /^data:image\/(jpeg|jpg|png|webp|gif);base64,([A-Za-z0-9+/=\s]+)$/i;

const SIGNATURES = {
  jpeg: (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff,
  png: (b) => b.slice(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])),
  gif: (b) => b.slice(0, 6).toString('ascii') === 'GIF87a' || b.slice(0, 6).toString('ascii') === 'GIF89a',
  webp: (b) => b.slice(0, 4).toString('ascii') === 'RIFF' && b.slice(8, 12).toString('ascii') === 'WEBP'
};

const isCloudinaryConfigured = () => {
  const { cloudinary: c } = getConfig();
  return Boolean(c.cloudName && c.apiKey && c.apiSecret);
};

const configure = () => {
  const { cloudinary: c } = getConfig();
  cloudinary.config({ cloud_name: c.cloudName, api_key: c.apiKey, api_secret: c.apiSecret, secure: true });
};

/** Validates a data URI and returns { ok, type, buffer } or { ok: false, message }. */
const inspectDataUri = (dataUri, maxBytes = MAX_IMAGE_BYTES) => {
  if (typeof dataUri !== 'string') return { ok: false, message: 'Image data is missing' };
  const match = DATA_URI.exec(dataUri);
  if (!match) return { ok: false, message: 'Only JPEG, PNG, WebP or GIF images are allowed' };

  const type = match[1].toLowerCase() === 'jpg' ? 'jpeg' : match[1].toLowerCase();
  const buffer = Buffer.from(match[2], 'base64');
  if (buffer.length === 0) return { ok: false, message: 'Image is empty' };
  if (buffer.length > maxBytes) return { ok: false, message: `Image must be ${Math.round(maxBytes / 1024 / 1024)} MB or smaller` };
  if (!SIGNATURES[type](buffer)) return { ok: false, message: 'File content does not match its image type' };

  return { ok: true, type, buffer };
};

const uploadImage = async (dataUri, { folder, maxBytes } = {}) => {
  const inspected = inspectDataUri(dataUri, maxBytes);
  if (!inspected.ok) return { success: false, status: 400, message: inspected.message };
  if (!isCloudinaryConfigured()) {
    return { success: false, status: 503, message: 'Image uploads are not configured on this server' };
  }

  configure();
  try {
    const result = await cloudinary.uploader.upload(`data:image/${inspected.type};base64,${inspected.buffer.toString('base64')}`, {
      folder,
      resource_type: 'image',
      use_filename: false,
      unique_filename: true,
      overwrite: false,
      allowed_formats: ['jpg', 'png', 'webp', 'gif'],
      transformation: [{ width: 2400, height: 2400, crop: 'limit', quality: 'auto' }]
    });
    return { success: true, url: result.secure_url, publicId: result.public_id, width: result.width, height: result.height };
  } catch {
    return { success: false, status: 502, message: 'Image upload failed. Please try again.' };
  }
};

module.exports = { uploadImage, inspectDataUri, isCloudinaryConfigured, MAX_IMAGE_BYTES };
