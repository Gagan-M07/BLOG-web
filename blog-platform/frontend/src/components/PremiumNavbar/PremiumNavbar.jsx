/**
 * Premium Navbar Component
 * Transparent initially, becomes solid on scroll with premium animations
 */

import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import styles from './PremiumNavbar.module.css';

const PremiumNavbar = () => {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const [isScrolled, setIsScrolled] = useState(false);
  const [isDarkMode, setIsDarkMode] = useState(() => {
    const savedTheme = localStorage.getItem('theme');
    if (savedTheme) {
      return savedTheme === 'dark';
    }

    return window.matchMedia('(prefers-color-scheme: dark)').matches;
  });
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 50);
    };

    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    const newTheme = isDarkMode ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', newTheme);
    localStorage.setItem('theme', newTheme);
  }, [isDarkMode]);

  const toggleDarkMode = () => {
    setIsDarkMode((prev) => !prev);
  };

  const navItems = [
    { label: 'Home', path: '/' },
    { label: 'Explore', path: '/search' },
    { label: 'Stories', path: '/about' },
    { label: 'Connect', path: '/contact' },
  ];

  return (
    <nav className={`${styles.navbar} ${isScrolled ? styles.scrolled : ''}`}>
      <div className={styles.container}>
        {/* Logo */}
        <div className={styles.logo} onClick={() => navigate('/')}>
          <svg 
            className={styles.logoIcon} 
            viewBox="0 0 24 24" 
            fill="none" 
            stroke="currentColor" 
            strokeWidth="2"
          >
            <circle cx="12" cy="12" r="10" />
            <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
          </svg>
          <span className={styles.logoText}>
            Wander<span className={styles.accent}>World</span>
          </span>
        </div>

        {/* Desktop Nav Links */}
        <div className={styles.navLinks}>
          {navItems.map((item) => (
            <a 
              key={item.path}
              href={item.path}
              className={styles.navLink}
              onClick={(e) => {
                e.preventDefault();
                navigate(item.path);
              }}
            >
              {item.label}
            </a>
          ))}
        </div>

        {/* Right Section */}
        <div className={styles.rightSection}>
          {/* Search Icon */}
          <button 
            className={styles.iconButton}
            aria-label="Search"
            onClick={() => navigate('/search')}
          >
            <svg 
              viewBox="0 0 24 24" 
              fill="none" 
              stroke="currentColor" 
              strokeWidth="2"
            >
              <circle cx="11" cy="11" r="8" />
              <path d="m21 21-4.35-4.35" />
            </svg>
          </button>

          {/* Dark Mode Toggle */}
          <button 
            className={styles.iconButton}
            aria-label="Toggle dark mode"
            onClick={toggleDarkMode}
          >
            {isDarkMode ? (
              <svg viewBox="0 0 24 24" fill="currentColor" stroke="none">
                <circle cx="12" cy="12" r="5" />
                <path d="M12 1v6m0 6v6M4.22 4.22l4.24 4.24m5.08 5.08l4.24 4.24M1 12h6m6 0h6M4.22 19.78l4.24-4.24m5.08-5.08l4.24-4.24" 
                  fill="none" stroke="currentColor" strokeWidth="2" />
              </svg>
            ) : (
              <svg viewBox="0 0 24 24" fill="currentColor">
                <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
              </svg>
            )}
          </button>

          {/* Auth Buttons */}
          {user ? (
            <>
              <button 
                className={styles.ctaButton}
                onClick={() => navigate('/create')}
              >
                Share Story
                <svg 
                  viewBox="0 0 24 24" 
                  fill="none" 
                  stroke="currentColor" 
                  strokeWidth="2"
                  className={styles.arrowIcon}
                >
                  <line x1="5" y1="12" x2="19" y2="12" />
                  <polyline points="12 5 19 12 12 19" />
                </svg>
              </button>

              <button 
                className={styles.logoutButton}
                onClick={() => {
                  logout();
                  navigate('/');
                }}
              >
                Logout
              </button>
            </>
          ) : (
            <>
              <button 
                className={styles.loginButton}
                onClick={() => navigate('/auth/login')}
              >
                Login
              </button>
              <button 
                className={styles.signupButton}
                onClick={() => navigate('/auth/register')}
              >
                Sign Up
              </button>
            </>
          )}

          {/* Mobile Menu Toggle */}
          <button 
            className={`${styles.mobileMenuToggle} ${isMobileMenuOpen ? styles.active : ''}`}
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            aria-label="Toggle menu"
          >
            <span></span>
            <span></span>
            <span></span>
          </button>
        </div>
      </div>

      {/* Mobile Menu */}
      {isMobileMenuOpen && (
        <div className={styles.mobileMenu}>
          {navItems.map((item) => (
            <a 
              key={item.path}
              href={item.path}
              className={styles.mobileNavLink}
              onClick={(e) => {
                e.preventDefault();
                navigate(item.path);
                setIsMobileMenuOpen(false);
              }}
            >
              {item.label}
            </a>
          ))}

          {user ? (
            <>
              <button 
                className={styles.mobileCtaButton}
                onClick={() => {
                  navigate('/create');
                  setIsMobileMenuOpen(false);
                }}
              >
                Share Your Story
              </button>
              <button 
                className={styles.mobileLogoutButton}
                onClick={() => {
                  logout();
                  setIsMobileMenuOpen(false);
                  navigate('/');
                }}
              >
                Logout
              </button>
            </>
          ) : (
            <>
              <button 
                className={styles.mobileLoginButton}
                onClick={() => {
                  navigate('/auth/login');
                  setIsMobileMenuOpen(false);
                }}
              >
                Login
              </button>
              <button 
                className={styles.mobileSignupButton}
                onClick={() => {
                  navigate('/auth/register');
                  setIsMobileMenuOpen(false);
                }}
              >
                Sign Up
              </button>
            </>
          )}
        </div>
      )}
    </nav>
  );
};

export default PremiumNavbar;
