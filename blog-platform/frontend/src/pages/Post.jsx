/**
 * Post Page
 * Displays a single blog post with comments
 */

import { useEffect, useMemo, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { usePost } from '../hooks/usePost';
import { useAuth } from '../hooks/useAuth';
import { formatDate } from '../utils/formatters';
import Markdown from 'react-markdown';
import CommentSection from '../components/CommentSection/CommentSection';
import Loader from '../components/Loader/Loader';
import Modal from '../components/Modal/Modal';
import { fallbackTravelPosts } from '../data/travelFallbackData';
import styles from './Pages.module.css';

const fallbackPostBySlug = Object.fromEntries(
  fallbackTravelPosts.map((item) => [
    item.slug,
    {
      _id: item._id,
      slug: item.slug,
      title: item.title,
      excerpt: item.excerpt,
      content: item.content,
      coverImage: item.coverImage,
      category: item.category,
      tags: item.tags || [],
      readingTime: item.readingTime || 5,
      views: Number(item.views || 0),
      likes: Array.from({ length: Number(item.likes || 0) }),
      bookmarks: [],
      createdAt: item.createdAt,
      commentCount: 0,
      author: {
        _id: `fallback-author-${item.slug}`,
        name: item.author?.name || 'Travel Editorial Team',
        bio: 'Travel writer focused on practical routes, local context, and realistic planning.'
      }
    }
  ])
);

const fallbackPostByTitleSlug = Object.fromEntries(
  fallbackTravelPosts.map((item) => [
    item.title
      .toLowerCase()
      .replace(/[^\w\s-]/g, '')
      .trim()
      .replace(/\s+/g, '-'),
    fallbackPostBySlug[item.slug]
  ])
);

const buildRichFallbackContent = (postLike = {}) => {
  const title = postLike.title || 'Travel Story';
  const excerpt = postLike.excerpt || 'A practical travel guide with realistic tips.';
  const tags = Array.isArray(postLike.tags) ? postLike.tags.filter(Boolean).slice(0, 4) : [];
  const category = String(postLike.category || 'travel');

  return [
    `## Overview`,
    excerpt,
    '',
    `## What You Will Learn`,
    `- Best time windows and realistic daily pacing`,
    `- Budget-smart choices for transport and food`,
    `- Local context and practical etiquette for ${category} travel`,
    '',
    `## Suggested Route`,
    `1. Start early and anchor your first stop around major highlights from ${title}.`,
    `2. Keep midday flexible for weather, crowd changes, and local recommendations.`,
    `3. End with a slower neighborhood walk to discover authentic experiences.`,
    '',
    `## Pro Tips`,
    `- Save offline maps before leaving your hotel or station.`,
    `- Carry a light layer and water even on short city walks.`,
    tags.length > 0 ? `- Focus on these themes: ${tags.join(', ')}.` : `- Prioritize one signature experience instead of over-packing the schedule.`
  ].join('\n');
};

const withPostFallbacks = (postLike = {}) => {
  const content = String(postLike.content || '').trim();

  return {
    ...postLike,
    excerpt: postLike.excerpt || postLike.title || 'Travel notes and practical route details.',
    content: content.length >= 120 ? content : buildRichFallbackContent(postLike),
    tags: Array.isArray(postLike.tags) ? postLike.tags : [],
    author: postLike.author?.name
      ? postLike.author
      : {
          _id: 'fallback-author-generic',
          name: 'Travel Editorial Team',
          bio: 'Travel writer focused on practical routes, local context, and realistic planning.'
        }
  };
};

export default function Post() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { getPostBySlug, toggleLike, toggleBookmark, deletePost, isLoading, error } = usePost();
  const [post, setPost] = useState(null);
  const [isLiked, setIsLiked] = useState(false);
  const [isBookmarked, setIsBookmarked] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [readingProgress, setReadingProgress] = useState(0);
  const [apiRelatedPosts, setApiRelatedPosts] = useState([]);

  useEffect(() => {
    const onScroll = () => {
      const scrollTop = window.scrollY;
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      const next = docHeight > 0 ? Math.min(100, Math.max(0, (scrollTop / docHeight) * 100)) : 0;
      setReadingProgress(next);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const fetchPost = async () => {
      const data = await getPostBySlug(slug);
      setApiRelatedPosts(Array.isArray(data?.relatedPosts) ? data.relatedPosts : []);
      const resolvedPost =
        data?.post ||
        fallbackPostBySlug[slug] ||
        fallbackPostByTitleSlug[slug] ||
        null;

      const hydratedPost = resolvedPost ? withPostFallbacks(resolvedPost) : null;

      setPost(hydratedPost);
      if (user && hydratedPost) {
        setIsLiked(hydratedPost.likes?.includes(user.id));
        setIsBookmarked(hydratedPost.bookmarks?.includes(user.id));
      }
    };

    fetchPost();
  }, [slug, getPostBySlug, user]);

  const handleLike = async () => {
    if (!user) {
      alert('Please login to like posts');
      return;
    }
    await toggleLike(slug);
    setIsLiked(!isLiked);
  };

  const handleBookmark = async () => {
    if (!user) {
      alert('Please login to bookmark posts');
      return;
    }
    await toggleBookmark(slug);
    setIsBookmarked(!isBookmarked);
  };

  const handleDelete = async () => {
    await deletePost(slug);
    navigate('/');
  };

  const handleShare = () => {
    if (navigator.share) {
      navigator.share({
        title: post.title,
        text: post.excerpt,
        url: window.location.href
      });
    } else {
      navigator.clipboard.writeText(window.location.href);
      alert('Link copied to clipboard!');
    }
  };

  const relatedPosts = useMemo(() => {
    if (!post) return [];
    if (apiRelatedPosts.length > 0) return apiRelatedPosts;
    return fallbackTravelPosts
      .filter((item) => item.slug !== post.slug)
      .filter(
        (item) =>
          item.category === post.category ||
          (Array.isArray(item.tags) && item.tags.some((tag) => (post.tags || []).includes(tag)))
      )
      .slice(0, 3);
  }, [apiRelatedPosts, post]);

  if (isLoading) return <Loader />;
  if (error) return <div className={styles.error}>{error}</div>;
  if (!post) return <div className={styles.empty}><p>Post not found</p></div>;

  const isAuthor = user?.id === post.author._id;

  return (
    <div className={styles.page}>
      <div
        style={{
          position: 'fixed',
          top: 0,
          left: 0,
          width: `${readingProgress}%`,
          height: '4px',
          background: 'linear-gradient(90deg, var(--primary), var(--accent))',
          zIndex: 1200,
          transition: 'width 0.12s ease-out'
        }}
      />
      {/* Hero */}
      <section className={styles.hero} style={{
        backgroundImage: post.coverImage ? `url(${post.coverImage})` : 'linear-gradient(135deg, var(--primary) 0%, var(--accent) 100%)',
        backgroundSize: 'cover',
        backgroundPosition: 'center'
      }}>
        <div
          className={styles.postHeroOverlay}
          style={{ backgroundColor: post.coverImage ? 'rgba(8, 12, 24, 0.58)' : 'transparent' }}
        >
          <div className={styles.heroContent}>
            <h1 className={styles.postHeroTitle}>{post.title}</h1>
            <p className={styles.postHeroSubtitle}>{post.excerpt}</p>
          </div>
        </div>
      </section>

      <div className={styles.container}>
        {/* Meta Info */}
        <div className={styles.postMetaBar}>
          <div className={styles.postAuthorBlock}>
            <div className={styles.postAvatar}>
              {post.author.name[0]}
            </div>
            <div>
              <strong>{post.author.name}</strong>
              <p className={styles.postMetaText}>
                {formatDate(post.createdAt)} • {post.readingTime} min read • {post.views} views
              </p>
            </div>
          </div>

          {/* Actions */}
          <div className={styles.postActionGroup}>
            <button
              onClick={handleLike}
              className={`${styles.btn} ${styles.postActionBtn} ${isLiked ? styles.postActionLikeActive : ''}`}
              title="Like post"
            >
              ❤️ {post.likes?.length || 0}
            </button>
            <button
              onClick={handleBookmark}
              className={`${styles.btn} ${styles.postActionBtn} ${isBookmarked ? styles.postActionBookmarkActive : ''}`}
              title="Bookmark post"
            >
              🔖
            </button>
            <button
              onClick={handleShare}
              className={`${styles.btn} ${styles.postActionBtn}`}
              title="Share post"
            >
              🔗
            </button>
            {isAuthor && (
              <>
                <Link to={`/edit/${slug}`} className={`${styles.btn} ${styles.postActionBtn} ${styles.postEditBtn}`}>
                  ✏️ Edit
                </Link>
                <button
                  onClick={() => setShowDeleteModal(true)}
                  className={`${styles.btn} ${styles.postActionBtn} ${styles.postDeleteBtn}`}
                >
                  🗑️ Delete
                </button>
              </>
            )}
          </div>
        </div>

        {/* Tags and Category */}
        <div className={styles.postTaxonomy}>
          {post.category && (
            <span className={`${styles.postPill} ${styles.postCategoryPill}`}>
              {post.category}
            </span>
          )}
          {post.tags?.map(tag => (
            <span key={tag} className={`${styles.postPill} ${styles.postTagPill}`}>
              #{tag}
            </span>
          ))}
        </div>

        {/* Content */}
        <div className={styles.postContent}>
          <Markdown>{post.content}</Markdown>
        </div>

        {post.destination?.mapEmbedUrl && (
          <div className={styles.postAuthorPanel} style={{ marginTop: '1.4rem', display: 'block' }}>
            <h3 className={styles.postAuthorName}>Map</h3>
            <div style={{ marginTop: '0.8rem', borderRadius: '12px', overflow: 'hidden' }}>
              <iframe
                title="Destination map"
                src={post.destination.mapEmbedUrl}
                width="100%"
                height="320"
                style={{ border: 0 }}
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                allowFullScreen
              />
            </div>
          </div>
        )}

        {Array.isArray(post.gallery) && post.gallery.length > 0 && (
          <div className={styles.postAuthorPanel} style={{ marginTop: '1.4rem', display: 'block' }}>
            <h3 className={styles.postAuthorName}>Photo Gallery</h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(220px,1fr))', gap: '0.85rem', marginTop: '0.9rem' }}>
              {post.gallery.slice(0, 8).map((imageUrl) => (
                <img
                  key={imageUrl}
                  src={imageUrl}
                  alt={post.title}
                  loading="lazy"
                  style={{ width: '100%', height: '180px', objectFit: 'cover', borderRadius: '10px' }}
                />
              ))}
            </div>
          </div>
        )}

        {Array.isArray(post.bestPlaces) && post.bestPlaces.length > 0 && (
          <div className={styles.postAuthorPanel} style={{ marginTop: '1.4rem', display: 'block' }}>
            <h3 className={styles.postAuthorName}>Best Places to Visit</h3>
            <div style={{ marginTop: '0.8rem', display: 'grid', gap: '0.8rem' }}>
              {post.bestPlaces.slice(0, 8).map((place, index) => (
                <div key={`${place.name}-${index}`} style={{ padding: '0.9rem', border: '1px solid var(--border)', borderRadius: '12px' }}>
                  <strong>{place.name}</strong>
                  {place.description ? <p style={{ margin: '0.35rem 0 0', opacity: 0.85 }}>{place.description}</p> : null}
                  {place.mapLink ? (
                    <a href={place.mapLink} target="_blank" rel="noreferrer" style={{ color: 'var(--primary)', fontWeight: 600 }}>
                      View on map
                    </a>
                  ) : null}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Author Info */}
        <div className={styles.postAuthorPanel}>
          <div className={styles.postAuthorAvatar}>
            {post.author.name[0]}
          </div>
          <div>
            <h3 className={styles.postAuthorName}>{post.author.name}</h3>
            <p className={styles.postAuthorBio}>
              {post.author.bio || 'Software engineer and tech enthusiast'}
            </p>
          </div>
        </div>

        {/* Comments */}
        <CommentSection postId={post._id} commentCount={post.commentCount || 0} />

        {relatedPosts.length > 0 && (
          <section style={{ marginTop: '2rem', maxWidth: '920px', marginLeft: 'auto', marginRight: 'auto' }}>
            <h3 className={styles.sectionTitle} style={{ marginBottom: '1rem' }}>Related posts</h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(220px,1fr))', gap: '1rem' }}>
              {relatedPosts.map((item) => (
                <Link
                  key={item.slug || item._id}
                  to={`/post/${item.slug}`}
                  style={{
                    textDecoration: 'none',
                    background: 'var(--bg)',
                    border: '1px solid var(--border)',
                    borderRadius: '12px',
                    padding: '0.75rem',
                    color: 'var(--text)'
                  }}
                >
                  <img
                    src={item.coverImage}
                    alt={item.title}
                    loading="lazy"
                    style={{ width: '100%', height: '130px', objectFit: 'cover', borderRadius: '8px' }}
                  />
                  <p style={{ marginTop: '0.6rem', fontWeight: 600 }}>{item.title}</p>
                </Link>
              ))}
            </div>
          </section>
        )}
      </div>

      {/* Delete Modal */}
      <Modal
        isOpen={showDeleteModal}
        title="Delete Post"
        onClose={() => setShowDeleteModal(false)}
        onConfirm={handleDelete}
        confirmText="Delete"
        cancelText="Cancel"
        isDanger={true}
      >
        <p>Are you sure you want to delete this post? This action cannot be undone.</p>
      </Modal>
    </div>
  );
}
