/**
 * Image with a fixed aspect ratio (prevents layout shift), lazy loading and a
 * quiet fallback when the source fails or is missing.
 */

import { useState } from 'react';
import styles from './SmartImage.module.css';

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

const srcSet = (src, widths) => {
  const first = sizedSrc(src, widths[0]);
  if (first === src) return undefined;
  return widths.map((w) => `${sizedSrc(src, w)} ${w}w`).join(', ');
};

export default function SmartImage({
  src,
  alt = '',
  ratio = '3 / 2',
  sizes = '(min-width: 64rem) 50vw, 100vw',
  widths = [480, 800, 1200, 1600],
  priority = false,
  className = ''
}) {
  const [failed, setFailed] = useState(false);
  const showImage = src && !failed;

  return (
    <div className={`${styles.frame} ${className}`} style={{ aspectRatio: ratio }}>
      {showImage ? (
        <img
          src={sizedSrc(src, widths[Math.min(1, widths.length - 1)])}
          srcSet={srcSet(src, widths)}
          sizes={sizes}
          alt={alt}
          loading={priority ? 'eager' : 'lazy'}
          fetchPriority={priority ? 'high' : 'auto'}
          decoding="async"
          onError={() => setFailed(true)}
          className={styles.img}
        />
      ) : (
        <div className={styles.placeholder} role={alt ? 'img' : undefined} aria-label={alt || undefined}>
          <svg viewBox="0 0 48 24" aria-hidden="true" className={styles.mark}>
            <path d="M0 24 L14 8 L22 16 L30 6 L48 24 Z" fill="currentColor" />
          </svg>
        </div>
      )}
    </div>
  );
}
