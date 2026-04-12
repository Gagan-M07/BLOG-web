/**
 * Premium Hero Section Component
 * Full-screen immersive hero with overlay, animations, and storytelling focus
 */

import React, { useState } from 'react';
import styles from './PremiumHero.module.css';

const PremiumHero = ({ 
  backgroundImage = 'https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=1200&h=800&fit=crop',
  title = 'Explore the World',
  subtitle = 'Discover extraordinary destinations and travel stories from around the globe',
  ctaText = 'Start Your Journey',
  onCtaClick = () => {},
  showSearch = true
}) => {
  const [isVisible] = useState(true);
  const [searchValue, setSearchValue] = useState('');

  return (
    <section className={styles.hero}>
      {/* Background with lazy loading */}
      <div className={styles.backgroundContainer}>
        <img 
          src={backgroundImage}
          alt="Hero background"
          className={styles.backgroundImage}
          loading="lazy"
        />
        <div className={styles.overlay}></div>
      </div>

      {/* Animated background elements */}
      <div className={styles.floatingElements}>
        <div className={`${styles.element} ${styles.element1}`}></div>
        <div className={`${styles.element} ${styles.element2}`}></div>
        <div className={`${styles.element} ${styles.element3}`}></div>
      </div>

      {/* Content */}
      <div className={styles.content}>
        <div className={`${styles.textContent} ${isVisible ? styles.fadeIn : ''}`}>
          {/* Badge */}
          <div className={styles.badge}>
            <span className={styles.badgeDot}></span>
            <span>Welcome to WanderWorld</span>
          </div>

          {/* Main Title */}
          <h1 className={styles.title}>
            {title}
          </h1>

          {/* Subtitle */}
          <p className={styles.subtitle}>
            {subtitle}
          </p>

          {/* CTA Buttons */}
          <div className={styles.ctaGroup}>
            <button className={styles.primaryBtn} onClick={onCtaClick}>
              <span>{ctaText}</span>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <line x1="5" y1="12" x2="19" y2="12" />
                <polyline points="12 5 19 12 12 19" />
              </svg>
            </button>
            <button className={styles.secondaryBtn}>
              <svg viewBox="0 0 24 24" fill="currentColor">
                <polygon points="5 3 19 12 5 21 5 3" />
              </svg>
              <span>Watch Stories</span>
            </button>
          </div>
        </div>

        {/* Search Bar (Optional) */}
        {showSearch && (
          <div className={styles.searchContainer}>
            <div className={styles.searchBox}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="11" cy="11" r="8" />
                <path d="m21 21-4.35-4.35" />
              </svg>
              <input 
                type="text"
                placeholder="Search destinations, stories, authors..."
                value={searchValue}
                onChange={(e) => setSearchValue(e.target.value)}
                className={styles.searchInput}
              />
              <button className={styles.searchBtn}>
                Search
              </button>
            </div>
          </div>
        )}

        {/* Scroll Indicator */}
        <div className={styles.scrollIndicator}>
          <span>Scroll to explore</span>
          <div className={styles.scrollIcon}>
            <div className={styles.scrollWheel}></div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default PremiumHero;
