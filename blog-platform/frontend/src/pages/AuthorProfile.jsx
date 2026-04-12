/**
 * AuthorProfile Page
 * Displays public profile of any author with their posts
 */

import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { usePost } from '../hooks/usePost';
import PostCard from '../components/PostCard/PostCard';
import PostSkeleton from '../components/PostSkeleton';
import styles from './Pages.module.css';

export default function AuthorProfile() {
  const { authorId } = useParams();
  const { searchPosts, isLoading, error } = usePost();
  const [authorPosts, setAuthorPosts] = useState([]);
  const [authorInfo, setAuthorInfo] = useState(null);
  const [sortBy, setSortBy] = useState('newest');

  useEffect(() => {
    const fetchAuthorPosts = async () => {
      // Try to fetch posts by this author
      const data = await searchPosts(`author:${authorId}`, 1, 100);
      
      if (data && Array.isArray(data.posts)) {
        setAuthorPosts(data.posts);
        if (data.posts.length > 0) {
          setAuthorInfo({
            name: data.posts[0].author?.name || authorId,
            bio: data.posts[0].author?.bio || 'Travel writer and storyteller',
            postsCount: data.posts.length,
            image: data.posts[0].author?.profileImage
          });
        }
      }
    };

    if (authorId) {
      fetchAuthorPosts();
    }
  }, [authorId, searchPosts]);

  const sortedPosts = (() => {
    let sorted = [...authorPosts];
    if (sortBy === 'popular') {
      sorted.sort((a, b) => Number(b.views || 0) - Number(a.views || 0));
    } else if (sortBy === 'oldest') {
      sorted.sort((a, b) => new Date(a.createdAt || 0) - new Date(b.createdAt || 0));
    } else {
      sorted.sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
    }
    return sorted;
  })();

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
      {/* Author Header */}
      <section style={{
        background: 'linear-gradient(135deg, var(--primary) 0%, var(--accent) 100%)',
        padding: '4rem 2rem',
        color: 'white',
        textAlign: 'center'
      }}>
        <div style={{ maxWidth: '600px', margin: '0 auto' }}>
          {authorInfo?.image && (
            <img
              src={authorInfo.image}
              alt={authorInfo.name}
              style={{
                width: '120px',
                height: '120px',
                borderRadius: '50%',
                marginBottom: '1.5rem',
                border: '4px solid white',
                objectFit: 'cover'
              }}
            />
          )}
          <h1 style={{ fontSize: '2.5rem', fontWeight: '800', marginBottom: '0.5rem' }}>
            {isLoading ? 'Loading...' : authorInfo?.name || authorId}
          </h1>
          <p style={{ fontSize: '1rem', opacity: 0.95, marginBottom: '1rem' }}>
            {authorInfo?.bio}
          </p>
          <div style={{ display: 'flex', gap: '2rem', justifyContent: 'center', fontSize: '0.95rem' }}>
            <span>📝 {authorInfo?.postsCount || 0} posts</span>
          </div>
        </div>
      </section>

      {/* Posts Section */}
      <section style={{ padding: '4rem 2rem', maxWidth: '1200px', margin: '0 auto' }}>
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: '2rem',
          flexWrap: 'wrap',
          gap: '1rem'
        }}>
          <h2 style={{ fontSize: '1.75rem', fontWeight: '800' }}>All Posts</h2>
          
          {sortedPosts.length > 0 && (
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
            </select>
          )}
        </div>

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
        ) : sortedPosts.length === 0 ? (
          <div style={{
            padding: '3rem 2rem',
            textAlign: 'center',
            background: 'var(--bg)',
            borderRadius: '0.75rem',
            border: '2px dashed var(--border)'
          }}>
            <p style={{ fontSize: '1.1rem', color: 'var(--text)', margin: '0' }}>
              No posts from this author yet.
              <Link to="/home" style={{ color: 'var(--primary)', fontWeight: '600', marginLeft: '0.5rem' }}>
                Back to home
              </Link>
            </p>
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '2rem' }}>
            {sortedPosts.map(post => (
              <PostCard
                key={post._id}
                slug={post.slug}
                title={post.title}
                description={post.excerpt || post.title}
                author={post.author?.name || 'Travel Editorial Team'}
                date={formatCardDate(post.createdAt)}
                coverImage={post.coverImage}
                category={post.category}
                readingTime={post.readingTime}
                views={post.views}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
