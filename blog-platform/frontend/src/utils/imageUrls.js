/** Requests a sensibly sized rendition from hosts that support URL resizing. */
export const sizedSrc = (src, width) => {
  if (!src) return src;
  try {
    const url = new URL(src);
    if (url.hostname === 'images.unsplash.com') {
      url.searchParams.set('w', String(width));
      url.searchParams.set('auto', 'format');
      url.searchParams.set('fit', 'crop');
      url.searchParams.set('q', '75');
      return url.toString();
    }
    if (url.hostname === 'res.cloudinary.com' && url.pathname.includes('/upload/')) {
      return src.replace('/upload/', `/upload/f_auto,q_auto,c_limit,w_${width}/`);
    }
  } catch {
    return src;
  }
  return src;
};
