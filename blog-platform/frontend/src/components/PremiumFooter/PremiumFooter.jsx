/**
 * Premium Footer Component
 * Elegant footer with links, newsletter signup, and social media
 */

import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import styles from './PremiumFooter.module.css';

const PremiumFooter = () => {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [subscribed, setSubscribed] = useState(false);

  const handleSubscribe = (e) => {
    e.preventDefault();
    if (email) {
      setSubscribed(true);
      setTimeout(() => {
        setEmail('');
        setSubscribed(false);
      }, 3000);
    }
  };

  const currentYear = new Date().getFullYear();

  const footerLinks = {
    Explore: [
      { label: 'Destinations', path: '/destinations' },
      { label: 'Stories', path: '/stories' },
      { label: 'Categories', path: '/categories' },
      { label: 'Top Rated', path: '/trending' },
    ],
    Community: [
      { label: 'Authors', path: '/authors' },
      { label: 'Followers', path: '/followers' },
      { label: 'Following', path: '/following' },
      { label: 'Collections', path: '/collections' },
    ],
    Company: [
      { label: 'About', path: '/about' },
      { label: 'Blog', path: '/blog' },
      { label: 'Careers', path: '/careers' },
      { label: 'Contact', path: '/contact' },
    ],
    Legal: [
      { label: 'Privacy Policy', path: '/privacy' },
      { label: 'Terms of Service', path: '/terms' },
      { label: 'Cookie Policy', path: '/cookies' },
      { label: 'Sitemap', path: '/sitemap' },
    ],
  };

  const socialLinks = [
    { icon: 'twitter', label: 'Twitter' },
    { icon: 'facebook', label: 'Facebook' },
    { icon: 'instagram', label: 'Instagram' },
    { icon: 'youtube', label: 'YouTube' },
  ];

  return (
    <footer className={styles.footer}>
      <div className={styles.container}>
        {/* Top Section */}
        <div className={styles.topSection}>
          {/* Brand Section */}
          <div className={styles.brandSection}>
            <div className={styles.brand}>
              <svg 
                className={styles.logo} 
                viewBox="0 0 24 24" 
                fill="none" 
                stroke="currentColor" 
                strokeWidth="2"
              >
                <circle cx="12" cy="12" r="10" />
                <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
              </svg>
              <span className={styles.brandText}>WanderWorld</span>
            </div>
            <p className={styles.tagline}>
              Discover incredible travel stories, tips, and inspiration from travelers around the world.
            </p>

            {/* Newsletter Signup */}
            <form className={styles.newsletter} onSubmit={handleSubscribe}>
              <div className={styles.newsletterInput}>
                <input
                  type="email"
                  placeholder="Your email address"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  className={styles.emailField}
                />
                <button 
                  type="submit"
                  className={styles.subscribeBtn}
                  disabled={subscribed}
                >
                  {subscribed ? '✓ Subscribed' : 'Subscribe'}
                </button>
              </div>
              <p className={styles.newsletterText}>
                Get weekly travel tips delivered to your inbox.
              </p>
            </form>
          </div>

          {/* Links Grid */}
          <div className={styles.linksGrid}>
            {Object.entries(footerLinks).map(([title, links]) => (
              <div key={title} className={styles.linkColumn}>
                <h4 className={styles.columnTitle}>{title}</h4>
                <ul className={styles.linkList}>
                  {links.map((link) => (
                    <li key={link.path}>
                      <a 
                        href={link.path}
                        onClick={(e) => {
                          e.preventDefault();
                          navigate(link.path);
                        }}
                        className={styles.link}
                      >
                        {link.label}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        <hr className={styles.divider} />

        {/* Bottom Section */}
        <div className={styles.bottomSection}>
          <div className={styles.copyright}>
            <p>
              &copy; {currentYear} WanderWorld. All rights reserved. Crafted with ❤️ by travelers.
            </p>
          </div>

          {/* Social Links */}
          <div className={styles.socialLinks}>
            {socialLinks.map((social) => (
              <a 
                key={social.icon}
                href="#"
                className={styles.socialLink}
                aria-label={social.label}
                title={social.label}
              >
                {social.icon === 'twitter' && (
                  <svg viewBox="0 0 24 24" fill="currentColor">
                    <path d="M23 3a10.9 10.9 0 01-3.14 1.53 4.48 4.48 0 00-7.86 3v1A10.66 10.66 0 013 4s-4 9 5 13a11.64 11.64 0 01-7 2s9 5 20 5a9.5 9.5 0 00-9-5.5c4.75 2.25 7-7 7-7" />
                  </svg>
                )}
                {social.icon === 'facebook' && (
                  <svg viewBox="0 0 24 24" fill="currentColor">
                    <path d="M18 2h-3a6 6 0 00-6 6v3H7v4h2v8h4v-8h3l1-4h-4V8a1 1 0 011-1h3z" />
                  </svg>
                )}
                {social.icon === 'instagram' && (
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
                    <path d="M16 11.37A4 4 0 1112.63 8 4 4 0 0116 11.37z" />
                    <circle cx="17.5" cy="6.5" r="1.5" />
                  </svg>
                )}
                {social.icon === 'youtube' && (
                  <svg viewBox="0 0 24 24" fill="currentColor">
                    <path d="M22.54 6.42a2.78 2.78 0 00-1.94-2C18.88 4 12 4 12 4s-6.88 0-8.6.46a2.78 2.78 0 00-1.94 2A29 29 0 001 11.75a29 29 0 00.46 5.33A2.78 2.78 0 003.4 19.54c1.72.46 8.6.46 8.6.46s6.88 0 8.6-.46a2.78 2.78 0 001.94-2 29 29 0 00.46-5.33 29 29 0 00-.46-5.42zM9.75 15.02v-6.04l5.38 3.02-5.38 3.02z" />
                  </svg>
                )}
              </a>
            ))}
          </div>
        </div>
      </div>

      {/* Gradient Decoration */}
      <div className={styles.decoration}></div>
    </footer>
  );
};

export default PremiumFooter;
