/**
 * Home Page - Professional Blog Landing
 * Shows featured posts, trending, latest articles, and newsletter
 */

import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { usePost } from '../hooks/usePost';
import { useAuth } from '../hooks/useAuth';
import SearchBar from '../components/SearchBar/SearchBar';
import PostCard from '../components/PostCard/PostCard';
import PostSkeleton from '../components/PostSkeleton';
import apiClient from '../api/client';
import toast from 'react-hot-toast';
import { fallbackTravelPosts } from '../data/travelFallbackData';
import styles from './Pages.module.css';

const fallbackTrendingStories = fallbackTravelPosts.slice(0, 4).map((post, index) => ({
  _id: post._id || `fallback-trending-${index}`,
  slug: post.slug,
  title: post.title,
  excerpt: post.excerpt,
  views: Number(post.views || 0),
  likes: Number(Array.isArray(post.likes) ? post.likes.length : post.likes || 0),
  readingTime: Number(post.readingTime || 5)
}));

const fallbackLatestArticles = fallbackTravelPosts.slice(0, 9).map((post, index) => ({
  _id: post._id || `fallback-latest-${index}`,
  slug: post.slug,
  title: post.title,
  excerpt: post.excerpt,
  author: post.author?.name || 'Travel Editorial Team',
  createdAt: post.createdAt
}));

const getLikeCount = (likes) => (Array.isArray(likes) ? likes.length : Number(likes || 0));

export default function Home() {
  const { user } = useAuth();
  const { getPosts, getTrendingPosts, isLoading, error } = usePost();
  const [posts, setPosts] = useState([]);
  const [trending, setTrending] = useState([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [newsletter, setNewsletter] = useState('');
  const [newsletterLoading, setNewsletterLoading] = useState(false);
  const [sortBy, setSortBy] = useState('newest');
  const [selectedCategory, setSelectedCategory] = useState('');

  const featuredStories = trending.length > 0 ? trending : fallbackTrendingStories;
  const latestArticles = posts.length > 0 ? posts : fallbackLatestArticles;

  // Get unique categories from posts
  const categories = ['All', ...new Set(posts
    .map(p => p.category)
    .filter(Boolean)
    .map(c => String(c))
  )];

  // Apply sorting and filtering
  const filteredAndSortedPosts = (() => {
    let filtered = [...latestArticles];

    // Filter by category
    if (selectedCategory && selectedCategory !== 'All') {
      filtered = filtered.filter(p =>
        String(p.category || '').toLowerCase() === selectedCategory.toLowerCase()
      );
    }

    // Sort
    if (sortBy === 'popular') {
      filtered.sort((a, b) => Number(b.views || 0) - Number(a.views || 0));
    } else if (sortBy === 'oldest') {
      filtered.sort((a, b) => new Date(a.createdAt || 0) - new Date(b.createdAt || 0));
    } else if (sortBy === 'trending') {
      filtered.sort((a, b) => {
        const scoreA = (Number(b.views || 0) + Number(getLikeCount(b.likes) || 0)) / 2;
        const scoreB = (Number(a.views || 0) + Number(getLikeCount(a.likes) || 0)) / 2;
        return scoreA - scoreB;
      });
    } else {
      // newest (default)
      filtered.sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
    }

    return filtered;
  })();

  useEffect(() => {
    const fetchData = async () => {
      const [postsData, trendingData] = await Promise.all([
        getPosts(page, 9),
        getTrendingPosts()
      ]);

      if (postsData) {
        setPosts(postsData.posts);
        setTotalPages(postsData.pagination.pages);
      }
      if (trendingData) {
        setTrending(trendingData.posts);
      }
    };

    fetchData();
  }, [page, getPosts, getTrendingPosts]);

  const handleSearch = () => {
    // Search will be handled by Search page
  };

  const handleNewsletterSubmit = async (e) => {
    e.preventDefault();
    if (!newsletter || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(newsletter)) {
      toast.error('Please enter a valid email address');
      return;
    }

    setNewsletterLoading(true);
    try {
      await apiClient.post('/newsletter/subscribe', { email: newsletter.trim() });
      toast.success('You are subscribed. Please check your inbox.');
      setNewsletter('');
    } catch (err) {
      toast.error(err?.message || 'Subscription failed. Please try again.');
    } finally {
      setNewsletterLoading(false);
    }
  };

  const formatCardDate = (value) => {
    if (!value) return 'Recently published';
    const parsed = new Date(value);
    if (Number.isNaN(parsed.getTime())) return String(value);
    return parsed.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });
  };

  return (
    <div className={styles.page}>
      {/* Hero Section - Enhanced */}
      <section className={styles.hero} style={{ paddingTop: '4rem', paddingBottom: '4rem' }}>
        <div className={styles.heroContent} style={{ maxWidth: '900px' }}>
          <h1 className={styles.heroTitle} style={{ fontSize: '3.5rem', marginBottom: '1.5rem' }}>
            Knowledge Shared,<br />
            <span className={styles.gradient}>Impact Multiplied</span>
          </h1>
          <p className={styles.heroSubtitle} style={{ fontSize: '1.25rem', maxWidth: '600px', margin: '0 auto 2rem' }}>
            Discover insightful articles on web development, technology trends, and best practices from developers worldwide.
          </p>
          <div className={styles.heroButtons}>
            <Link to="/search" className={`${styles.btn} ${styles.primary}`}>
              ✨ Explore Articles
            </Link>
            {user ? (
              <Link to="/create" className={`${styles.btn} ${styles.secondary}`}>
                ✍️ Write Article
              </Link>
            ) : (
              <Link to="/auth/login" className={`${styles.btn} ${styles.secondary}`}>
                🚀 Get Started
              </Link>
            )}
          </div>
        </div>
      </section>

      {/* Search */}
      <section className={styles.container}>
        <SearchBar onSearch={handleSearch} showFilters={true} />
      </section>

      {/* Featured Article Section */}
      {featuredStories.length > 0 && (
        <section style={{ padding: '4rem 2rem', maxWidth: '1200px', margin: '0 auto' }}>
          <h2 style={{ fontSize: '2.5rem', fontWeight: '800', marginBottom: '2rem', textAlign: 'center' }}>
            ⭐ Featured This Week
          </h2>
          <div style={{
            background: 'linear-gradient(135deg, var(--primary) 0%, var(--accent) 100%)',
            borderRadius: '1rem',
            padding: '3rem',
            color: 'white',
            textAlign: 'center',
            marginBottom: '3rem',
            boxShadow: '0 20px 40px rgba(99, 102, 241, 0.2)'
          }}>
            {featuredStories[0] && (
              <div>
                <span style={{ fontSize: '0.875rem', fontWeight: '600', textTransform: 'uppercase', opacity: 0.9 }}>
                  This Week's Top Article
                </span>
                <h3 style={{ fontSize: '2.25rem', fontWeight: '800', margin: '1rem 0' }}>
                  {featuredStories[0].title}
                </h3>
                <p style={{ fontSize: '1.1rem', opacity: 0.95, margin: '1rem 0 2rem' }}>
                  {featuredStories[0].excerpt || featuredStories[0].title}
                </p>
                <div style={{ display: 'flex', gap: '2rem', justifyContent: 'center', marginBottom: '2rem', fontSize: '0.95rem' }}>
                  <span>👁 {featuredStories[0].views} views</span>
                  <span>❤️ {getLikeCount(featuredStories[0].likes)} likes</span>
                  <span>⏱️ {featuredStories[0].readingTime || 5} min read</span>
                </div>
                <Link
                  to={`/post/${featuredStories[0].slug}`}
                  style={{
                    display: 'inline-block',
                    padding: '0.875rem 2rem',
                    background: 'white',
                    color: 'var(--primary)',
                    borderRadius: '0.5rem',
                    textDecoration: 'none',
                    fontWeight: '600',
                    transition: 'all 0.3s',
                    cursor: 'pointer'
                  }}
                  className={styles.btn}
                >
                  Read Full Article →
                </Link>
              </div>
            )}
          </div>
        </section>
      )}

      {/* Trending Posts Section */}
      {featuredStories.length > 1 && (
        <section style={{ padding: '3rem 2rem', maxWidth: '1200px', margin: '0 auto' }}>
          <h2 style={{ fontSize: '2rem', fontWeight: '800', marginBottom: '2rem' }}>
            🔥 Trending Now
          </h2>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '1.5rem' }}>
            {featuredStories.slice(1, 4).map((post, idx) => (
              <Link
                key={post._id}
                to={`/post/${post.slug}`}
                style={{
                  padding: '1.5rem',
                  background: 'var(--bg)',
                  border: '1px solid var(--border)',
                  borderRadius: '0.75rem',
                  textDecoration: 'none',
                  transition: 'all 0.3s',
                  display: 'flex',
                  flexDirection: 'column',
                  cursor: 'pointer'
                }}
                onMouseEnter={(e) => e.currentTarget.style.transform = 'translateY(-4px)'}
                onMouseLeave={(e) => e.currentTarget.style.transform = 'translateY(0)'}
              >
                <span style={{
                  display: 'inline-block',
                  background: 'var(--primary)',
                  color: 'white',
                  padding: '0.25rem 0.75rem',
                  borderRadius: '9999px',
                  fontSize: '0.75rem',
                  fontWeight: '700',
                  width: 'fit-content',
                  marginBottom: '1rem'
                }}>
                  #{idx + 2}
                </span>
                <h3 style={{
                  fontSize: '1.1rem',
                  fontWeight: '700',
                  margin: '0 0 0.75rem',
                  color: 'var(--text)',
                  lineHeight: '1.4'
                }}>
                  {post.title}
                </h3>
                <p style={{
                  fontSize: '0.875rem',
                  color: 'var(--text)',
                  opacity: 0.7,
                  margin: '0 0 1rem',
                  flex: 1
                }}>
                  {post.excerpt || post.title}
                </p>
                <div style={{
                  display: 'flex',
                  gap: '1rem',
                  fontSize: '0.875rem',
                  color: 'var(--text)',
                  opacity: 0.6,
                  paddingTop: '1rem',
                  borderTop: '1px solid var(--border)'
                }}>
                  <span>👁 {post.views}</span>
                  <span>❤️ {getLikeCount(post.likes)}</span>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Latest Articles Section */}
      <section style={{ padding: '4rem 2rem', maxWidth: '1200px', margin: '0 auto' }}>
        <h2 style={{ fontSize: '2rem', fontWeight: '800', marginBottom: '0.5rem' }}>Latest Articles</h2>
        <p style={{ color: 'var(--text)', opacity: 0.6, marginBottom: '2rem' }}>
          Fresh insights and stories from our community
        </p>
        {posts.length === 0 && (
          <p style={{ color: 'var(--text)', opacity: 0.65, marginBottom: '1.5rem', fontSize: '0.95rem' }}>
            Showing sample stories while live articles are loading.
          </p>
        )}

        {/* Sort & Filter Controls */}
        {posts.length > 0 && (
          <div style={{
            display: 'flex',
            gap: '1.5rem',
            marginBottom: '2rem',
            flexWrap: 'wrap',
            alignItems: 'center'
          }}>
            {/* Category Filter */}
            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
              {categories.map(category => (
                <button
                  key={category}
                  onClick={() => setSelectedCategory(category === 'All' ? '' : category)}
                  style={{
                    padding: '0.5rem 1rem',
                    background: (category === 'All' && !selectedCategory) || category === selectedCategory 
                      ? 'var(--primary)' 
                      : 'var(--border)',
                    color: (category === 'All' && !selectedCategory) || category === selectedCategory 
                      ? 'white' 
                      : 'var(--text)',
                    border: 'none',
                    borderRadius: '9999px',
                    cursor: 'pointer',
                    fontSize: '0.875rem',
                    fontWeight: '600',
                    transition: 'all 0.3s',
                    whiteSpace: 'nowrap'
                  }}
                  onMouseEnter={(e) => !((category === 'All' && !selectedCategory) || category === selectedCategory) && (e.currentTarget.style.background = 'var(--primary)', e.currentTarget.style.color = 'white')}
                  onMouseLeave={(e) => !((category === 'All' && !selectedCategory) || category === selectedCategory) && (e.currentTarget.style.background = 'var(--border)', e.currentTarget.style.color = 'var(--text)')}
                >
                  {category}
                </button>
              ))}
            </div>

            {/* Sort Dropdown */}
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              style={{
                padding: '0.5rem 1rem',
                background: 'var(--bg)',
                color: 'var(--text)',
                border: '1px solid var(--border)',
                borderRadius: '0.5rem',
                cursor: 'pointer',
                fontSize: '0.875rem',
                fontWeight: '600'
              }}
            >
              <option value="newest">Newest First</option>
              <option value="oldest">Oldest First</option>
              <option value="popular">Most Viewed</option>
              <option value="trending">Trending</option>
            </select>
          </div>
        )}

        {isLoading ? (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '2rem' }}>
            {[...Array(6)].map((_, i) => <PostSkeleton key={i} />)}
          </div>
        ) : error ? (
          <div style={{
            padding: '2rem',
            background: 'rgba(220, 38, 38, 0.1)',
            color: '#dc2626',
            borderRadius: '0.5rem',
            textAlign: 'center'
          }}>
            {error}
          </div>
        ) : filteredAndSortedPosts.length === 0 ? (
          <div style={{
            padding: '3rem 2rem',
            textAlign: 'center',
            background: 'var(--bg)',
            borderRadius: '0.75rem',
            border: '2px dashed var(--border)'
          }}>
            <p style={{ fontSize: '1.1rem', color: 'var(--text)', margin: '0' }}>
              {selectedCategory ? 'No posts in this category.' : 'No posts yet. '}
              {user ? (
                selectedCategory ? (
                  <button
                    onClick={() => setSelectedCategory('')}
                    style={{ color: 'var(--primary)', fontWeight: '600', background: 'none', border: 'none', cursor: 'pointer' }}
                  >
                    Clear filter
                  </button>
                ) : (
                  <Link to="/create" style={{ color: 'var(--primary)', fontWeight: '600' }}>
                    Create the first one!
                  </Link>
                )
              ) : (
                <Link to="/auth/register" style={{ color: 'var(--primary)', fontWeight: '600' }}>
                  Register to create posts!
                </Link>
              )}
            </p>
          </div>
        ) : (
          <>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '2rem', marginBottom: '3rem' }}>
              {filteredAndSortedPosts.map(post => (
                <PostCard
                  key={post._id}
                  slug={post.slug}
                  title={post.title}
                  description={post.excerpt || post.title}
                  author={post.author?.name || post.author || 'Travel Editorial Team'}
                  date={formatCardDate(post.createdAt || post.date)}
                  coverImage={post.coverImage}
                  category={post.category}
                  readingTime={post.readingTime}
                  views={post.views}
                />
              ))}
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '1rem', marginTop: '3rem' }}>
                <button
                  onClick={() => setPage(Math.max(1, page - 1))}
                  disabled={page === 1}
                  style={{
                    padding: '0.75rem 1.5rem',
                    background: page === 1 ? 'var(--border)' : 'var(--primary)',
                    color: page === 1 ? 'var(--text)' : 'white',
                    border: 'none',
                    borderRadius: '0.5rem',
                    cursor: page === 1 ? 'not-allowed' : 'pointer',
                    fontWeight: '600',
                    transition: 'all 0.3s',
                    opacity: page === 1 ? 0.5 : 1
                  }}
                >
                  ← Previous
                </button>
                <span style={{ color: 'var(--text)', fontWeight: '600' }}>
                  Page <strong>{page}</strong> of <strong>{totalPages}</strong>
                </span>
                <button
                  onClick={() => setPage(Math.min(totalPages, page + 1))}
                  disabled={page === totalPages}
                  style={{
                    padding: '0.75rem 1.5rem',
                    background: page === totalPages ? 'var(--border)' : 'var(--primary)',
                    color: page === totalPages ? 'var(--text)' : 'white',
                    border: 'none',
                    borderRadius: '0.5rem',
                    cursor: page === totalPages ? 'not-allowed' : 'pointer',
                    fontWeight: '600',
                    transition: 'all 0.3s',
                    opacity: page === totalPages ? 0.5 : 1
                  }}
                >
                  Next →
                </button>
              </div>
            )}
          </>
        )}
      </section>

      {/* Newsletter Section */}
      <section style={{
        background: 'linear-gradient(135deg, var(--primary) 0%, var(--accent) 100%)',
        padding: '4rem 2rem',
        marginTop: '4rem'
      }}>
        <div style={{ maxWidth: '600px', margin: '0 auto', textAlign: 'center', color: 'white' }}>
          <h2 style={{ fontSize: '2rem', fontWeight: '800', marginBottom: '1rem' }}>
            Stay Updated
          </h2>
          <p style={{ fontSize: '1.1rem', marginBottom: '2rem', opacity: 0.95 }}>
            Subscribe to our newsletter and get the latest articles delivered to your inbox every week.
          </p>
          <form onSubmit={handleNewsletterSubmit} style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
            <input
              type="email"
              placeholder="your@email.com"
              value={newsletter}
              onChange={(e) => setNewsletter(e.target.value)}
              disabled={newsletterLoading}
              style={{
                flex: 1,
                minWidth: '200px',
                padding: '0.875rem',
                border: 'none',
                borderRadius: '0.5rem',
                fontSize: '1rem',
                color: 'var(--text)',
                fontFamily: 'inherit'
              }}
            />
            <button
              type="submit"
              disabled={newsletterLoading}
              style={{
                padding: '0.875rem 2rem',
                background: 'white',
                color: 'var(--primary)',
                border: 'none',
                borderRadius: '0.5rem',
                fontWeight: '600',
                cursor: 'pointer',
                transition: 'all 0.3s',
                opacity: newsletterLoading ? 0.7 : 1
              }}
            >
              {newsletterLoading ? 'Subscribing...' : 'Subscribe'}
            </button>
          </form>
        </div>
      </section>

      {/* CTA Section */}
      <section style={{ padding: '4rem 2rem', maxWidth: '1200px', margin: '0 auto', textAlign: 'center' }}>
        <h2 style={{ fontSize: '2.5rem', fontWeight: '800', marginBottom: '1.5rem' }}>
          Ready to Share Your Knowledge?
        </h2>
        <p style={{ fontSize: '1.1rem', color: 'var(--text)', opacity: 0.7, marginBottom: '2rem', maxWidth: '600px', margin: '0 auto 2rem' }}>
          Join thousands of writers sharing their journey and helping others grow.
        </p>
        {user ? (
          <Link
            to="/create"
            style={{
              display: 'inline-block',
              padding: '1rem 2.5rem',
              background: 'linear-gradient(135deg, var(--primary) 0%, #4f46e5 100%)',
              color: 'white',
              textDecoration: 'none',
              borderRadius: '0.5rem',
              fontWeight: '600',
              fontSize: '1.05rem',
              transition: 'all 0.3s',
              boxShadow: '0 8px 20px rgba(99, 102, 241, 0.3)'
            }}
            onMouseEnter={(e) => e.currentTarget.style.transform = 'translateY(-2px)'}
            onMouseLeave={(e) => e.currentTarget.style.transform = 'translateY(0)'}
          >
            ✍️ Start Writing Now
          </Link>
        ) : (
          <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center', flexWrap: 'wrap' }}>
            <Link
              to="/auth/register"
              style={{
                display: 'inline-block',
                padding: '1rem 2rem',
                background: 'var(--primary)',
                color: 'white',
                textDecoration: 'none',
                borderRadius: '0.5rem',
                fontWeight: '600',
                transition: 'all 0.3s',
                boxShadow: '0 8px 20px rgba(99, 102, 241, 0.3)'
              }}
              onMouseEnter={(e) => e.currentTarget.style.transform = 'translateY(-2px)'}
              onMouseLeave={(e) => e.currentTarget.style.transform = 'translateY(0)'}
            >
              Create Account
            </Link>
            <Link
              to="/auth/login"
              style={{
                display: 'inline-block',
                padding: '1rem 2rem',
                background: 'var(--border)',
                color: 'var(--text)',
                textDecoration: 'none',
                borderRadius: '0.5rem',
                fontWeight: '600',
                transition: 'all 0.3s'
              }}
              onMouseEnter={(e) => e.currentTarget.style.transform = 'translateY(-2px)'}
              onMouseLeave={(e) => e.currentTarget.style.transform = 'translateY(0)'}
            >
              Sign In
            </Link>
          </div>
        )}
      </section>
    </div>
  );
}
