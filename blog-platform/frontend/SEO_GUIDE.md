# SEO & Meta Tags Guide

## 1. Update Your Domain
Replace `yourdomain.com` in:
- `public/sitemap.xml`
- `public/robots.txt`
- `index.html` (og:url meta tag)

## 2. Key Meta Tags to Add

Add these to `frontend/index.html` in the `<head>` section:

```html
<!-- Basic Meta Tags -->
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<meta name="description" content="Discover travel stories, guides, and adventures from writers worldwide. Share your journey and inspire others.">
<meta name="keywords" content="travel blog, travel stories, travel guides, destinations, travel tips">
<meta name="author" content="Travel Blog Platform">

<!-- Open Graph Tags (for social sharing) -->
<meta property="og:type" content="website">
<meta property="og:url" content="https://yourdomain.com/">
<meta property="og:title" content="Travel Blog Platform - Share Your Adventures">
<meta property="og:description" content="Discover travel stories, guides, and adventures from writers worldwide.">
<meta property="og:image" content="https://yourdomain.com/og-image.png">
<meta property="og:site_name" content="Travel Blog Platform">

<!-- Twitter Card Tags -->
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:url" content="https://yourdomain.com/">
<meta name="twitter:title" content="Travel Blog Platform">
<meta name="twitter:description" content="Discover travel stories from writers worldwide">
<meta name="twitter:image" content="https://yourdomain.com/og-image.png">

<!-- Canonical URL -->
<link rel="canonical" href="https://yourdomain.com/">

<!-- Favicon -->
<link rel="icon" type="image/svg+xml" href="/vite.svg">

<!-- Structured Data (JSON-LD) -->
<script type="application/ld+json">
{
  "@context": "https://schema.org",
  "@type": "WebSite",
  "name": "Travel Blog Platform",
  "url": "https://yourdomain.com",
  "description": "Share and discover travel stories",
  "publisher": {
    "@type": "Organization",
    "name": "Travel Blog Platform"
  }
}
</script>
```

## 3. Per-Post Meta Tags

For blog posts, update the `<title>` and meta description dynamically:

```html
<!-- In Post.jsx or head management -->
<title>{post.title} - Travel Blog Platform</title>
<meta name="description" content={post.excerpt || post.description}>
<meta property="og:title" content={post.title}>
<meta property="og:description" content={post.excerpt}>
<meta property="og:image" content={post.coverImage}>
<meta property="og:type" content="article">
<meta property="article:published_time" content={post.createdAt}>
<meta property="article:author" content={post.author.name}>
```

## 4. Sitemap & Robots Configuration

- **Sitemap**: `public/sitemap.xml` - guides search engines to your pages
- **Robots**: `public/robots.txt` - tells crawlers which areas to index
- **Update both** with your actual domain before deploying

## 5. Additional SEO Best Practices

✅ **Already implemented:**
- Semantic HTML structure
- Mobile responsive design
- Fast loading (lazy image loading)
- Clean URL slugs

🔧 **Consider adding:**
- Automated sitemap generation (express middleware for dynamic posts)
- Structured data for blog posts (Article schema)
- Image alt text optimization
- Heading hierarchy (H1, H2, H3)
- Internal linking strategy
- Performance monitoring (Core Web Vitals)

## 6. Deployment Checklist

Before going live:
- [ ] Replace all `yourdomain.com` references
- [ ] Add high-quality OG image (1200x630px)
- [ ] Test meta tags with [OpenGraph validator](https://www.opengraphcheck.com/)
- [ ] Submit sitemap to Google Search Console
- [ ] Monitor robots.txt for crawl errors
- [ ] Set up Google Analytics
- [ ] Enable indexing in Google Search Console

## 7. Tool Links

- [SEO Meta Tags Checker](https://www.seotesteronline.com/seo-meta-tags-checker)
- [Google Search Console](https://search.google.com/search-console)
- [Bing Webmaster Tools](https://www.bing.com/webmaster)
- [Schema.org JSON-LD Generator](https://www.schema.org/)
