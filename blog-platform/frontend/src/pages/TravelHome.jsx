/**
 * Travel Blog Home Page
 * Modern, responsive travel blog landing page
 */

import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { usePost } from '../hooks/usePost';
import Loader from '../components/Loader/Loader';
import Section from '../components/Section/Section';
import Grid from '../components/Grid/Grid';
import DestinationCard from '../components/DestinationCard/DestinationCard';
import styles from './TravelHome.module.css';
import { fallbackSiteInsights, fallbackTravelPosts } from '../data/travelFallbackData';

const FALLBACK_COVER = 'https://images.unsplash.com/photo-1476514525535-07fb3b4ae5f1?auto=format&fit=crop&w=1200&q=80';

const CATEGORY_THEME = {
  adventure: { icon: '🏔️', hint: 'Treks, hikes, and high-altitude escapes', accent: '#ff8f66' },
  beach: { icon: '🏖️', hint: 'Island guides and oceanfront getaways', accent: '#58c8d9' },
  culture: { icon: '🍽️', hint: 'Street food trails and local traditions', accent: '#f79b57' },
  history: { icon: '🏛️', hint: 'Ancient landmarks and heritage routes', accent: '#9b89ff' },
  nature: { icon: '🌲', hint: 'Wild landscapes and scenic routes', accent: '#67c587' },
  luxury: { icon: '✨', hint: 'Premium stays and curated experiences', accent: '#f2b15a' }
};

const formatNumber = (value) => new Intl.NumberFormat('en-US', { notation: 'compact' }).format(Number(value || 0));

const normalizeCategory = (category = '') => String(category).trim().toLowerCase();

const toCategoryLabel = (category = '') => {
  if (!category) return 'Travel';
  return String(category)
    .split(/[-_\s]+/)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
};

const getCategoryTheme = (category) => {
  const key = normalizeCategory(category);
  if (CATEGORY_THEME[key]) return CATEGORY_THEME[key];
  if (key.includes('food') || key.includes('culture')) return CATEGORY_THEME.culture;
  return { icon: '🧭', hint: 'Guides and real-world travel insights', accent: '#ff8f66' };
};

const mapPostToDestination = (post, index) => {
  const category = toCategoryLabel(post.category);
  const theme = getCategoryTheme(post.category);
  const likesCount = Array.isArray(post.likes) ? post.likes.length : Number(post.likes || 0);
  const viewsCount = Number(post.views || 0);
  const readingTime = Number(post.readingTime || 3);
  const engagement = viewsCount > 0 ? likesCount / viewsCount : 0;
  const score = Math.min(5, Math.max(3.8, 3.8 + engagement * 6));

  return {
    id: post._id || `${post.slug || 'post'}-${index}`,
    slug: post.slug || post.title?.toLowerCase().replace(/[^\w\s-]/g, '').trim().replace(/\s+/g, '-') || `${post._id || index}`,
    title: post.title,
    location: post.tags?.[0] || `${category} Guide`,
    description: post.excerpt || 'Fresh travel insights from our latest editorial story.',
    image: post.coverImage || FALLBACK_COVER,
    category,
    rating: Number(score.toFixed(1)),
    duration: `${readingTime} min read`,
    difficulty: readingTime >= 9 ? 'Deep Dive' : readingTime >= 5 ? 'Insightful' : 'Quick Read',
    author: post.author?.name || 'Wander World Editorial',
    views: viewsCount,
    likes: likesCount,
    accent: theme.accent
  };
};

export default function TravelHome() {
  const navigate = useNavigate();
  const { getPosts, getSiteInsights } = usePost();
  const [destinations, setDestinations] = useState([]);
  const [categories, setCategories] = useState([]);
  const [communityStats, setCommunityStats] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchHomeData = async () => {
      setLoading(true);

      const [postsData, insightsData] = await Promise.all([
        getPosts(1, 6),
        getSiteInsights()
      ]);

      const livePosts = Array.isArray(postsData?.posts) ? postsData.posts : [];
      const sourcePosts = livePosts.length > 0 ? livePosts : fallbackTravelPosts;
      const insights = insightsData?.insights || fallbackSiteInsights;

      setDestinations(sourcePosts.slice(0, 6).map(mapPostToDestination));

      const topCategories = insights.topCategories || fallbackSiteInsights.topCategories;
      const categoryCards = topCategories.slice(0, 4).map((entry) => {
        const label = toCategoryLabel(entry.name);
        const theme = getCategoryTheme(entry.name);
        return {
          name: label,
          count: entry.count,
          hint: theme.hint,
          icon: theme.icon,
          accent: theme.accent
        };
      });

      setCategories(categoryCards);

      const metrics = insights.metrics || fallbackSiteInsights.metrics;
      if (metrics) {
        setCommunityStats([
          { label: 'Published Stories', value: formatNumber(metrics.totalPosts) },
          { label: 'Contributors', value: formatNumber(metrics.totalAuthors) },
          { label: 'Community Comments', value: formatNumber(metrics.totalComments) },
          { label: 'Story Views', value: formatNumber(metrics.totalViews) }
        ]);
      }

      setLoading(false);
    };

    fetchHomeData();
  }, [getPosts, getSiteInsights]);

  return (
    <div className={styles.page}>
      {/* Hero Section */}
      <section className={styles.hero}>
        <div className={styles.heroInner}>
          <div className={styles.heroContent}>
            <span className={styles.heroTag}>✈️ Discover the World</span>
            <h1 className={styles.heroTitle}>
              Explore Unforgettable <span className={styles.gradient}>Destinations</span>
            </h1>
            <p className={styles.heroSubtitle}>
              Join our community of travelers sharing authentic stories,
              practical guides, and inspiring adventures from around the globe.
            </p>
            <div className={styles.heroButtons}>
              <button className={`${styles.btn} ${styles.primary}`} onClick={() => navigate('/search')}>
                <svg className={styles.btnIcon} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                  <circle cx="12" cy="12" r="9" />
                  <path d="M3 12h18" />
                  <path d="M12 3a15.3 15.3 0 0 1 4 9 15.3 15.3 0 0 1-4 9 15.3 15.3 0 0 1-4-9 15.3 15.3 0 0 1 4-9z" />
                </svg>
                Start Exploring
              </button>
              <button className={`${styles.btn} ${styles.secondary}`} onClick={() => navigate('/create')}>
                <svg className={styles.btnIcon} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                  <path d="M4 20h4l10-10a2 2 0 0 0-4-4L4 16v4z" />
                  <path d="M12 6l6 6" />
                </svg>
                Share Your Story
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Featured Destinations */}
      <Section 
        title="Featured Stories"
        subtitle="Freshly published narratives and practical travel guides from our community"
        className={styles.featured}
      >
        {loading ? (
          <Loader />
        ) : destinations.length > 0 ? (
          <Grid columns={3} columnsTablet={2} columnsMobile={1} gap={32}>
            {destinations.map(destination => (
              <DestinationCard
                key={destination.id}
                {...destination}
              />
            ))}
          </Grid>
        ) : (
          <div className={styles.emptyFeatured}>
            <p>No published stories yet. Create the first one and shape the journey.</p>
          </div>
        )}
      </Section>

      {/* Travel Categories */}
      <Section 
        title="Explore by Category"
        subtitle="Top categories based on published story data"
        className={styles.categories}
      >
        {loading ? (
          <Loader />
        ) : categories.length > 0 ? (
          <Grid columns={4} columnsTablet={2} columnsMobile={1} gap={24}>
            {categories.map(category => (
              <button
                key={category.name}
                className={styles.categoryCard}
                style={{ '--category-accent': category.accent }}
                onClick={() => navigate(`/search?category=${encodeURIComponent(category.name.toLowerCase())}`)}
                type="button"
              >
                <div className={styles.categoryIcon}>{category.icon}</div>
                <h3 className={styles.categoryName}>{category.name}</h3>
                <p className={styles.categoryHint}>{category.hint}</p>
                <p className={styles.categoryCount}>{formatNumber(category.count)} stories</p>
              </button>
            ))}
          </Grid>
        ) : (
          <div className={styles.emptyFeatured}>
            <p>Categories will appear here as soon as published stories are available.</p>
          </div>
        )}
      </Section>

      {/* CTA Section */}
      <Section 
        title="Ready to Share Your Journey?"
        subtitle="Join thousands of travelers sharing their stories and inspiring others"
        className={styles.cta}
      >
        <div className={styles.ctaContent}>
          <button
            className={`${styles.btn} ${styles.ctaBtn}`}
            onClick={() => navigate('/create')}
            type="button"
          >
            ✍️ Write Your First Travel Story →
          </button>
        </div>
      </Section>

      {/* Stats Section */}
      <Section 
        title="Our Community"
        subtitle="Live platform insights powered by real backend data"
        className={styles.community}
      >
        {loading ? (
          <Loader />
        ) : communityStats.length > 0 ? (
          <Grid columns={4} columnsTablet={2} columnsMobile={1} gap={40}>
            {communityStats.map(stat => (
              <div key={stat.label} className={styles.stat}>
                <div className={styles.statValue}>{stat.value}</div>
                <div className={styles.statLabel}>{stat.label}</div>
              </div>
            ))}
          </Grid>
        ) : (
          <div className={styles.emptyFeatured}>
            <p>Community insights will show up once content and engagement data is available.</p>
          </div>
        )}
      </Section>
    </div>
  );
}
