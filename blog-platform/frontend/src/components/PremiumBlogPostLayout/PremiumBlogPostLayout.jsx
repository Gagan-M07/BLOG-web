/**
 * Premium Blog Post Layout Component
 * Full blog post view with immersive reading experience
 */

import React, { useState, useEffect } from 'react';
import styles from './PremiumBlogPostLayout.module.css';

const PremiumBlogPostLayout = ({
  post = {
    title: 'Discovering the Hidden Temples of Southeast Asia',
    author: 'Sarah Chen',
    authorBio: 'Travel writer and photography enthusiast exploring the world one story at a time.',
    authorImage: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=100&h=100&fit=crop',
    date: new Date().toISOString(),
    readTime: 8,
    category: 'Travel',
    destination: 'Southeast Asia',
    coverImage: 'https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=1200&h=600&fit=crop',
    content: '<p>This is your blog post content...</p>',
    tags: ['travel', 'asia', 'adventure'],
    likes: 234,
    views: 1200,
  }
}) => {
  const [readingProgress, setReadingProgress] = useState(0);
  const [isBookmarked, setIsBookmarked] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      const scrolled = window.scrollY;
      const scrollPercent = docHeight > 0 ? (scrolled / docHeight) * 100 : 0;
      setReadingProgress(scrollPercent);
    };

    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const formatDate = (dateStr) => {
    try {
      return new Date(dateStr).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric'
      });
    } catch {
      return dateStr;
    }
  };

  return (
    <article className={styles.postContainer}>
      {/* Reading Progress Bar */}
      <div className={styles.progressBar}>
        <div 
          className={styles.progressFill}
          style={{ width: `${readingProgress}%` }}
        ></div>
      </div>

      {/* Hero Section */}
      <div className={styles.heroSection}>
        <img 
          src={post.coverImage}
          alt={post.title}
          className={styles.heroImage}
          loading="lazy"
        />
        <div className={styles.heroOverlay}></div>

        {/* Hero Content */}
        <div className={styles.heroContent}>
          <div className={styles.heroBadges}>
            <span className={styles.categoryBadge}>{post.category}</span>
            <span className={styles.destinationBadge}>📍 {post.destination}</span>
          </div>
          
          <h1 className={styles.title}>{post.title}</h1>

          {/* Meta Info */}
          <div className={styles.metaInfo}>
            <div className={styles.metaLeft}>
              <img 
                src={post.authorImage}
                alt={post.author}
                className={styles.authorAvatar}
              />
              <div className={styles.authorMeta}>
                <div className={styles.authorName}>{post.author}</div>
                <div className={styles.publishInfo}>
                  {formatDate(post.date)} • {post.readTime} min read
                </div>
              </div>
            </div>

            {/* Share & Actions */}
            <div className={styles.actions}>
              <button 
                className={`${styles.actionBtn} ${isBookmarked ? styles.active : ''}`}
                onClick={() => setIsBookmarked(!isBookmarked)}
                aria-label="Bookmark"
              >
                <svg viewBox="0 0 24 24" fill={isBookmarked ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2">
                  <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z" />
                </svg>
              </button>
              <button 
                className={styles.actionBtn}
                onClick={() => setShareOpen(!shareOpen)}
                aria-label="Share"
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"/>
                  <polyline points="16 6 12 2 8 6"/>
                  <line x1="12" y1="2" x2="12" y2="15"/>
                </svg>
              </button>
              <button className={styles.actionBtn} aria-label="More">
                <svg viewBox="0 0 24 24" fill="currentColor">
                  <circle cx="12" cy="12" r="2"/>
                  <circle cx="19" cy="12" r="2"/>
                  <circle cx="5" cy="12" r="2"/>
                </svg>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Share Modal */}
      {shareOpen && (
        <div className={styles.shareModal}>
          <div className={styles.shareContent}>
            <h3>Share this story</h3>
            <div className={styles.shareButtons}>
              <button className={styles.shareBtn}>Twitter</button>
              <button className={styles.shareBtn}>Facebook</button>
              <button className={styles.shareBtn}>LinkedIn</button>
              <button className={styles.shareBtn}>Copy Link</button>
            </div>
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className={styles.contentWrapper}>
        <div className={styles.content}>
          {/* Author Bio */}
          <div className={styles.authorBio}>
            <img 
              src={post.authorImage}
              alt={post.author}
              className={styles.bioAvatar}
            />
            <div>
              <div className={styles.bioAuthor}>About {post.author}</div>
              <p className={styles.bioText}>{post.authorBio}</p>
            </div>
          </div>

          {/* Blog Post HTML Content */}
          <div 
            className={styles.postContent}
            dangerouslySetInnerHTML={{ __html: post.content }}
          />

          {/* Tags */}
          {post.tags && post.tags.length > 0 && (
            <div className={styles.tagList}>
              {post.tags.map((tag, index) => (
                <a key={index} href={`/tags/${tag}`} className={styles.tagLink}>
                  #{tag}
                </a>
              ))}
            </div>
          )}

          {/* Engagement */}
          <div className={styles.engagement}>
            <div className={styles.engagementStat}>
              <span className={styles.statValue}>{post.likes}</span>
              <span className={styles.statLabel}>Likes</span>
            </div>
            <div className={styles.engagementStat}>
              <span className={styles.statValue}>{post.views}</span>
              <span className={styles.statLabel}>Views</span>
            </div>
            <div className={styles.engagementStat}>
              <span className={styles.statValue}>32</span>
              <span className={styles.statLabel}>Comments</span>
            </div>
          </div>

          {/* Divider */}
          <hr className={styles.divider} />

          {/* CTA Section */}
          <div className={styles.ctaSection}>
            <h3>Ready to start your adventure?</h3>
            <p>Explore more stories from travelers around the world.</p>
            <button className={styles.ctaButton}>
              Explore More Stories
            </button>
          </div>
        </div>

        {/* Sidebar */}
        <aside className={styles.sidebar}>
          {/* About Author Card */}
          <div className={styles.card}>
            <h4>About the Author</h4>
            <img 
              src={post.authorImage}
              alt={post.author}
              className={styles.sidebarAvatar}
            />
            <h5>{post.author}</h5>
            <p className={styles.sidebarBio}>{post.authorBio}</p>
            <button className={styles.followBtn}>Follow Author</button>
          </div>

          {/* Related Articles */}
          <div className={styles.card}>
            <h4>Related Articles</h4>
            <div className={styles.relatedList}>
              {[1, 2, 3].map((item) => (
                <a key={item} href="#" className={styles.relatedItem}>
                  <div className={styles.relatedImage}></div>
                  <div className={styles.relatedText}>
                    <div className={styles.relatedTitle}>
                      Amazing travel story title goes here
                    </div>
                    <div className={styles.relatedMeta}>5 min read</div>
                  </div>
                </a>
              ))}
            </div>
          </div>

          {/* Newsletter Signup */}
          <div className={styles.card}>
            <h4>Join Our Community</h4>
            <p className={styles.newsletterText}>
              Get weekly travel tips and stories delivered to your inbox.
            </p>
            <input 
              type="email"
              placeholder="Your email"
              className={styles.emailInput}
            />
            <button className={styles.subscribeBtn}>Subscribe</button>
          </div>
        </aside>
      </div>
    </article>
  );
};

export default PremiumBlogPostLayout;
