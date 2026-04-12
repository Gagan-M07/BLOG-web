/**
 * Premium Blog Card Component
 * Beautiful travel story card with image, metadata, and hover animations
 */

import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import styles from './PremiumBlogCard.module.css';

const PremiumBlogCard = ({
  id,
  title,
  excerpt,
  coverImage,
  author = 'Anonymous Traveler',
  authorAvatar,
  date,
  readTime = 5,
  category = 'Travel',
  tags = [],
  likes = 0,
  views = 0,
  destination = 'Destination',
  featured = false,
  onClick
}) => {
  const navigate = useNavigate();
  const [isHovered, setIsHovered] = useState(false);
  const [like, setLike] = useState(false);

  const handleCardClick = () => {
    if (onClick) {
      onClick();
    } else {
      navigate(`/post/${id}`);
    }
  };

  const formatDate = (dateStr) => {
    try {
      return new Date(dateStr).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
      });
    } catch {
      return dateStr;
    }
  };

  return (
    <article 
      className={`${styles.card} ${featured ? styles.featured : ''}`}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      {/* Image Container */}
      <div className={styles.imageContainer}>
        <img 
          src={coverImage} 
          alt={title}
          className={styles.image}
          loading="lazy"
        />
        
        {/* Overlay */}
        <div className={`${styles.overlay} ${isHovered ? styles.active : ''}`}>
          <div className={styles.overlayContent}>
            <button 
              className={styles.readMoreBtn}
              onClick={handleCardClick}
            >
              Read Full Story
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <line x1="5" y1="12" x2="19" y2="12" />
                <polyline points="12 5 19 12 12 19" />
              </svg>
            </button>
          </div>
        </div>

        {/* Category Badge */}
        <div className={styles.categoryBadge}>
          {category}
        </div>

        {/* Featured Badge */}
        {featured && (
          <div className={styles.featuredBadge}>
            ⭐ Featured
          </div>
        )}

        {/* Destination Tag */}
        <div className={styles.destinationTag}>
          📍 {destination}
        </div>
      </div>

      {/* Content */}
      <div className={styles.content}>
        {/* Title */}
        <h3 className={styles.title} onClick={handleCardClick}>
          {title}
        </h3>

        {/* Excerpt */}
        <p className={styles.excerpt}>
          {excerpt}
        </p>

        {/* Tags */}
        {tags && tags.length > 0 && (
          <div className={styles.tags}>
            {tags.slice(0, 2).map((tag, index) => (
              <span key={index} className={styles.tag}>
                #{tag}
              </span>
            ))}
          </div>
        )}

        {/* Author Info */}
        <div className={styles.authorInfo}>
          <div className={styles.authorLeft}>
            {authorAvatar && (
              <img 
                src={authorAvatar}
                alt={author}
                className={styles.authorAvatar}
              />
            )}
            <div>
              <div className={styles.authorName}>{author}</div>
              <div className={styles.authorDate}>
                {formatDate(date)} • {readTime} min read
              </div>
            </div>
          </div>

          {/* Social Stats */}
          <div className={styles.stats}>
            <button 
              className={`${styles.likeBtn} ${like ? styles.liked : ''}`}
              onClick={(e) => {
                e.stopPropagation();
                setLike(!like);
              }}
              aria-label="Like post"
            >
              <svg viewBox="0 0 24 24" fill={like ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2">
                <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
              </svg>
              <span className={styles.count}>{likes + (like ? 1 : 0)}</span>
            </button>

            <div className={styles.viewsCount}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                <circle cx="12" cy="12" r="3" />
              </svg>
              <span>{views}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Divider */}
      <div className={styles.divider}></div>
    </article>
  );
};

export default PremiumBlogCard;
