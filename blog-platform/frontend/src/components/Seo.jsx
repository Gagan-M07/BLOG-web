/**
 * Per-page metadata. React 19 hoists <title>, <meta> and <link> rendered
 * anywhere in the tree into <head>, so no extra library is needed.
 */

import { useLocation } from 'react-router-dom';
import { SITE_NAME, absoluteUrl, jsonLd } from '../utils/seo';

export default function Seo({ title, description, image, type = 'website', noindex = false, structuredData }) {
  const { pathname } = useLocation();
  const fullTitle = title ? `${title} · ${SITE_NAME}` : `${SITE_NAME} · Independent travel writing`;
  const canonical = absoluteUrl(pathname.startsWith('/auth/reset-password/') ? '/auth/reset-password' : pathname);

  return (
    <>
      <title>{fullTitle}</title>
      {description ? <meta name="description" content={description} /> : null}
      <link rel="canonical" href={canonical} />
      {noindex ? <meta name="robots" content="noindex, nofollow" /> : null}
      <meta property="og:title" content={title || SITE_NAME} />
      <meta property="og:type" content={type} />
      <meta property="og:url" content={canonical} />
      {description ? <meta property="og:description" content={description} /> : null}
      {image ? <meta property="og:image" content={image} /> : null}
      <meta name="twitter:card" content={image ? 'summary_large_image' : 'summary'} />
      {structuredData ? (
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(structuredData) }} />
      ) : null}
    </>
  );
}
