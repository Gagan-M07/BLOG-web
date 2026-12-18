export const SITE_NAME = 'Wander World';
export const SITE_URL = (import.meta.env.VITE_SITE_URL || (typeof window !== 'undefined' ? window.location.origin : '')).replace(/\/$/, '');

export const absoluteUrl = (path = '/') => `${SITE_URL}${path.startsWith('/') ? path : `/${path}`}`;

/** Serialises JSON-LD safely for embedding in a <script> tag (prevents </script> breakouts). */
export const jsonLd = (data) => JSON.stringify(data).replace(/</g, '\\u003c');
