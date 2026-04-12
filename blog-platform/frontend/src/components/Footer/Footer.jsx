/**
 * Footer Component
 */

import React from 'react';
import { Link } from 'react-router-dom';
import styles from './Footer.module.css';

const Footer = () => {
  const currentYear = new Date().getFullYear();

  return (
    <footer className={styles.footer}>
      <div className={styles.ambientLayer} aria-hidden="true">
        <span className={`${styles.ambientIcon} ${styles.ambientGlobe}`}></span>
        <span className={`${styles.ambientIcon} ${styles.ambientStar}`}></span>
        <span className={`${styles.ambientIcon} ${styles.ambientPin}`}></span>
      </div>

      <div className={styles.container}>
        <div className={styles.grid}>
          {/* Brand */}
          <div className={styles.section}>
            <h3 className={styles.title}>WanderWorld</h3>
            <p className={styles.description}>
              Curated travel stories, practical route planning, and field notes from explorers around the world.
            </p>
          </div>

          {/* Quick Links */}
          <div className={styles.section}>
            <h4 className={styles.heading}>Quick Links</h4>
            <ul className={styles.list}>
              <li><Link to="/">Home</Link></li>
              <li><Link to="/search">Explore</Link></li>
              <li><Link to="/about">About</Link></li>
              <li><Link to="/contact">Contact</Link></li>
            </ul>
          </div>

          {/* Categories */}
          <div className={styles.section}>
            <h4 className={styles.heading}>Popular Routes</h4>
            <ul className={styles.list}>
              <li><Link to="/search?category=adventure">Adventure Trails</Link></li>
              <li><Link to="/search?category=beach">Beach Escapes</Link></li>
              <li><Link to="/search?category=culture">Cultural Journeys</Link></li>
              <li><Link to="/search?category=nature">Nature Retreats</Link></li>
            </ul>
          </div>

          {/* Follow */}
          <div className={styles.section}>
            <h4 className={styles.heading}>Keep in Touch</h4>
            <p className={styles.microCopy}>New trails, fresh stories, and destination tips every week.</p>
            <div className={styles.social}>
              <a href="https://x.com" target="_blank" rel="noreferrer" title="X" aria-label="X">X</a>
              <a href="https://www.instagram.com" target="_blank" rel="noreferrer" title="Instagram" aria-label="Instagram">IG</a>
              <a href="https://www.youtube.com" target="_blank" rel="noreferrer" title="YouTube" aria-label="YouTube">YT</a>
            </div>
          </div>
        </div>

        {/* Bottom */}
        <div className={styles.bottom}>
          <p>&copy; {currentYear} WanderWorld. Crafted for modern explorers.</p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
