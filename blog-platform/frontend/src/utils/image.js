/**
 * Reads an image file, scales it down in the browser and returns a JPEG/WebP
 * data URI. Shrinking before upload saves bandwidth on slow connections and
 * keeps requests under the API's size limits.
 */
export const ACCEPTED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];

export function readImageAsDataUri(file, { maxSize = 1600, quality = 0.85, maxBytes = 5 * 1024 * 1024 } = {}) {
  return new Promise((resolve, reject) => {
    if (!file) return reject(new Error('No file selected'));
    if (!ACCEPTED_IMAGE_TYPES.includes(file.type)) return reject(new Error('Choose a JPEG, PNG, WebP or GIF image'));
    if (file.size > 20 * 1024 * 1024) return reject(new Error('That image is larger than 20 MB'));

    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      const scale = Math.min(1, maxSize / Math.max(img.naturalWidth, img.naturalHeight));
      const width = Math.round(img.naturalWidth * scale);
      const height = Math.round(img.naturalHeight * scale);
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) return reject(new Error('Your browser could not process this image'));
      ctx.drawImage(img, 0, 0, width, height);
      const dataUri = canvas.toDataURL('image/jpeg', quality);
      const approxBytes = Math.ceil((dataUri.length - dataUri.indexOf(',') - 1) * 0.75);
      if (approxBytes > maxBytes) return reject(new Error('The image is still too large after resizing'));
      resolve({ dataUri, width, height });
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('This file could not be read as an image'));
    };
    img.src = url;
  });
}
