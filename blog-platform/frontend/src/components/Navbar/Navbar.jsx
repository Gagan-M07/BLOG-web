import { Link, NavLink, useLocation } from "react-router-dom";
import { useContext, useEffect, useRef, useState } from "react";
import { ThemeContext } from "../../context/themeContextObject";
import { useAuth } from "../../hooks/useAuth";
import styles from "./Navbar.module.css";

function Navbar() {
  const location = useLocation();
  const { toggleTheme } = useContext(ThemeContext);
  const { user, logout } = useAuth();
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const navbarRef = useRef(null);
  const userMenuRef = useRef(null);
  const mobilePanelRef = useRef(null);

  useEffect(() => {
    const handleScroll = () => {
      const shift = Math.min(10, window.scrollY * 0.08);
      if (navbarRef.current) {
        navbarRef.current.style.setProperty('--ambient-shift', `${shift}px`);
      }
    };

    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    const handlePointerDown = (event) => {
      if (showUserMenu && userMenuRef.current && !userMenuRef.current.contains(event.target)) {
        setShowUserMenu(false);
      }

      if (
        isMobileMenuOpen
        && mobilePanelRef.current
        && !mobilePanelRef.current.contains(event.target)
        && !event.target.closest(`.${styles.mobileMenuButton}`)
      ) {
        setIsMobileMenuOpen(false);
      }
    };

    document.addEventListener('mousedown', handlePointerDown);
    return () => document.removeEventListener('mousedown', handlePointerDown);
  }, [showUserMenu, isMobileMenuOpen]);

  useEffect(() => {
    document.body.style.overflow = isMobileMenuOpen ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [isMobileMenuOpen]);

  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth > 860) {
        setIsMobileMenuOpen(false);
      }
    };

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const closeMenus = () => {
    setShowUserMenu(false);
    setIsMobileMenuOpen(false);
  };

  const isStoriesActive = location.pathname === '/about' || location.pathname.startsWith('/post/');

  return (
    <header className={styles.navbar} ref={navbarRef}>
      <div className={styles.ambientLayer} aria-hidden="true">
        <span className={`${styles.ambientIcon} ${styles.ambientGlobe}`}></span>
        <span className={`${styles.ambientIcon} ${styles.ambientStar}`}></span>
        <span className={`${styles.ambientIcon} ${styles.ambientPin}`}></span>
      </div>

      <div className={styles.container}>
        <Link to="/" className={styles.logo} onClick={closeMenus}>
          <span className={styles.logoMark} aria-hidden="true">
            <svg className={styles.logoGlyph} viewBox="0 0 24 24" fill="none">
              <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.7" />
              <path d="M3.5 12h17" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
              <path d="M12 3.2c2.6 2.3 4 5.4 4 8.8s-1.4 6.5-4 8.8c-2.6-2.3-4-5.4-4-8.8s1.4-6.5 4-8.8Z" stroke="currentColor" strokeWidth="1.35" />
            </svg>
          </span>
          <span className={styles.logoWordmark}>
            Wander <span>World</span>
          </span>
        </Link>

        <nav className={styles.navLinks}>
          <NavLink to="/" end onClick={closeMenus}>Home</NavLink>
          <NavLink to="/search" onClick={closeMenus}>Explore</NavLink>
          <NavLink to="/about" className={isStoriesActive ? styles.linkActive : undefined} onClick={closeMenus}>Stories</NavLink>
          <NavLink to="/contact" onClick={closeMenus}>Connect</NavLink>
        </nav>

        <div className={styles.actions}>
          {user ? (
            <>
              <Link to="/create" className={`${styles.btn} ${styles.primary}`} onClick={closeMenus}>
                ✍️ Share Story
              </Link>
              <div className={styles.userMenu} ref={userMenuRef}>
                <button
                  type="button"
                  onClick={() => setShowUserMenu(!showUserMenu)}
                  className={styles.userBtn}
                  title={user.name}
                  aria-expanded={showUserMenu}
                >
                  👤 {user.name}
                </button>
                {showUserMenu && (
                  <div className={styles.dropdown}>
                    <Link to="/profile" className={styles.dropdownItem} onClick={() => setShowUserMenu(false)}>
                      Profile
                    </Link>
                    <Link to="/dashboard" className={styles.dropdownItem} onClick={() => setShowUserMenu(false)}>
                      Dashboard
                    </Link>
                    <button
                      onClick={() => {
                        logout();
                        closeMenus();
                      }}
                      className={styles.dropdownItem}
                      style={{ width: '100%', textAlign: 'left', background: 'none', border: 'none', cursor: 'pointer' }}
                    >
                      Logout
                    </button>
                  </div>
                )}
              </div>
            </>
          ) : (
            <>
               <Link to="/auth/login" className={`${styles.btn} ${styles.secondary}`} onClick={closeMenus}>
                 Login
               </Link>
               <Link to="/auth/register" className={`${styles.btn} ${styles.primary}`} onClick={closeMenus}>
                 Sign Up
               </Link>
            </>
          )}

          <button
            type="button"
            className={`${styles.mobileMenuButton} ${isMobileMenuOpen ? styles.mobileMenuButtonActive : ''}`}
            onClick={() => setIsMobileMenuOpen((prev) => !prev)}
            aria-label="Toggle mobile navigation"
            aria-expanded={isMobileMenuOpen}
          >
            <span></span>
            <span></span>
            <span></span>
          </button>

          <button
            type="button"
            className={styles.themeToggle}
            onClick={toggleTheme}
            title="Toggle theme"
            aria-label="Toggle theme"
          >
            <svg className={styles.themeIcon} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
              <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z" />
            </svg>
          </button>
        </div>
      </div>

      <div className={`${styles.mobileBackdrop} ${isMobileMenuOpen ? styles.mobileBackdropActive : ''}`} />
      <aside
        className={`${styles.mobilePanel} ${isMobileMenuOpen ? styles.mobilePanelOpen : ''}`}
        ref={mobilePanelRef}
        aria-hidden={!isMobileMenuOpen}
      >
        <nav className={styles.mobileNavLinks}>
          <NavLink to="/" end onClick={closeMenus}>Home</NavLink>
          <NavLink to="/search" onClick={closeMenus}>Explore</NavLink>
          <NavLink to="/about" onClick={closeMenus}>Stories</NavLink>
          <NavLink to="/contact" onClick={closeMenus}>Connect</NavLink>
        </nav>

        <div className={styles.mobileAuthArea}>
          {user ? (
            <>
              <Link to="/create" className={`${styles.mobileBtn} ${styles.primary}`} onClick={closeMenus}>
                Share Story
              </Link>
              <Link to="/profile" className={`${styles.mobileBtn} ${styles.secondary}`} onClick={closeMenus}>
                Profile
              </Link>
              <button
                onClick={() => {
                  logout();
                  closeMenus();
                }}
                className={`${styles.mobileBtn} ${styles.secondary}`}
                type="button"
              >
                Logout
              </button>
            </>
          ) : (
            <>
              <Link to="/auth/login" className={`${styles.mobileBtn} ${styles.secondary}`} onClick={closeMenus}>
                Login
              </Link>
              <Link to="/auth/register" className={`${styles.mobileBtn} ${styles.primary}`} onClick={closeMenus}>
                Sign Up
              </Link>
            </>
          )}
        </div>
      </aside>
    </header>
  );
}

export default Navbar;

