import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { useTheme } from '../hooks/useTheme';
import Avatar from './Avatar';
import toast from 'react-hot-toast';
import { errorMessage } from '../api/client';
import styles from './SiteHeader.module.css';

const NAV = [
  { to: '/destinations', label: 'Destinations' },
  { to: '/search?type=guide', label: 'Guides', match: 'guide' },
  { to: '/search?type=itinerary', label: 'Itineraries', match: 'itinerary' },
  { to: '/search', label: 'All stories', match: '' },
  { to: '/about', label: 'About' }
];

function SearchIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.5-3.5" />
    </svg>
  );
}

function ThemeIcon({ dark }) {
  return dark ? (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
    </svg>
  ) : (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
      <path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5Z" />
    </svg>
  );
}

export default function SiteHeader() {
  const { user, isAdmin, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const [menuOpen, setMenuOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const accountRef = useRef(null);
  const menuButtonRef = useRef(null);
  const type = new URLSearchParams(location.search).get('type') || '';

  // Close menus on navigation (state adjusted during render, as React recommends).
  const locationKey = location.pathname + location.search;
  const [lastLocation, setLastLocation] = useState(locationKey);
  if (lastLocation !== locationKey) {
    setLastLocation(locationKey);
    setMenuOpen(false);
    setAccountOpen(false);
  }

  // Close the account menu on outside click or Escape.
  useEffect(() => {
    if (!accountOpen && !menuOpen) return undefined;
    const onKey = (event) => {
      if (event.key === 'Escape') {
        setAccountOpen(false);
        if (menuOpen) {
          setMenuOpen(false);
          menuButtonRef.current?.focus();
        }
      }
    };
    const onClick = (event) => {
      if (accountRef.current && !accountRef.current.contains(event.target)) setAccountOpen(false);
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('mousedown', onClick);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('mousedown', onClick);
    };
  }, [accountOpen, menuOpen]);

  useEffect(() => {
    document.body.style.overflow = menuOpen ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [menuOpen]);

  const isActive = (item) => {
    if (item.match === undefined) return location.pathname.startsWith(item.to);
    return location.pathname === '/search' && type === item.match;
  };

  const handleLogout = async () => {
    try {
      await logout();
      navigate('/');
    } catch (error) {
      toast.error(errorMessage(error, 'Could not sign out. Try again.'));
    }
  };

  return (
    <header className={styles.header}>
      <div className={`container-wide ${styles.bar}`}>
        <Link to="/" className={styles.brand} aria-label="Wander World, front page">
          Wander World
        </Link>

        <nav className={styles.nav} aria-label="Primary">
          <ul>
            {NAV.map((item) => (
              <li key={item.label}>
                <NavLink to={item.to} className={() => (isActive(item) ? styles.active : undefined)} aria-current={isActive(item) ? 'page' : undefined}>
                  {item.label}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>

        <div className={styles.tools}>
          <Link to="/search" className={styles.iconButton} aria-label="Search stories">
            <SearchIcon />
          </Link>
          <button type="button" className={styles.iconButton} onClick={toggleTheme} aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}>
            <ThemeIcon dark={theme === 'dark'} />
          </button>

          {user ? (
            <>
              <Link to="/write" className={`btn btn-small ${styles.write}`}>Write</Link>
              <div className={styles.account} ref={accountRef}>
                <button
                  type="button"
                  className={styles.accountButton}
                  aria-haspopup="menu"
                  aria-expanded={accountOpen}
                  onClick={() => setAccountOpen((open) => !open)}
                >
                  <Avatar name={user.name} src={user.avatar} size={32} />
                  <span className="visually-hidden">Account menu for {user.name}</span>
                </button>
                {accountOpen ? (
                  <ul className={styles.menu} role="menu">
                    <li role="none"><Link role="menuitem" to="/profile">Profile</Link></li>
                    <li role="none"><Link role="menuitem" to="/dashboard">My stories</Link></li>
                    <li role="none"><Link role="menuitem" to="/profile?tab=saved">Saved</Link></li>
                    {isAdmin ? <li role="none"><Link role="menuitem" to="/admin">Admin</Link></li> : null}
                    <li role="none"><button role="menuitem" type="button" onClick={handleLogout}>Sign out</button></li>
                  </ul>
                ) : null}
              </div>
            </>
          ) : (
            <Link to="/auth/login" className={`btn btn-secondary btn-small ${styles.signin}`}>Sign in</Link>
          )}

          <button
            ref={menuButtonRef}
            type="button"
            className={`${styles.iconButton} ${styles.menuToggle}`}
            aria-expanded={menuOpen}
            aria-controls="mobile-menu"
            onClick={() => setMenuOpen((open) => !open)}
          >
            <span className="visually-hidden">{menuOpen ? 'Close menu' : 'Open menu'}</span>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
              {menuOpen ? <path d="M6 6l12 12M18 6 6 18" /> : <path d="M3 7h18M3 12h18M3 17h18" />}
            </svg>
          </button>
        </div>
      </div>

      <div id="mobile-menu" className={styles.mobile} hidden={!menuOpen}>
        <nav aria-label="Mobile">
          <ul>
            {NAV.map((item) => (
              <li key={item.label}><Link to={item.to}>{item.label}</Link></li>
            ))}
            <li><Link to="/contact">Contact</Link></li>
          </ul>
          <div className={styles.mobileAccount}>
            {user ? (
              <>
                <Link to="/write" className="btn">Write a story</Link>
                <Link to="/profile" className="btn btn-secondary">Profile</Link>
                <Link to="/dashboard" className="btn btn-secondary">My stories</Link>
                {isAdmin ? <Link to="/admin" className="btn btn-secondary">Admin</Link> : null}
                <button type="button" className="btn btn-ghost" onClick={handleLogout}>Sign out</button>
              </>
            ) : (
              <>
                <Link to="/auth/login" className="btn">Sign in</Link>
                <Link to="/auth/register" className="btn btn-secondary">Create an account</Link>
              </>
            )}
          </div>
        </nav>
      </div>
    </header>
  );
}
