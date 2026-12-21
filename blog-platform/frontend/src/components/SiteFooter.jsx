import { Link } from 'react-router-dom';
import NewsletterForm from './NewsletterForm';
import styles from './SiteFooter.module.css';

export default function SiteFooter() {
  return (
    <footer className={styles.footer}>
      <div className={`container-wide ${styles.grid}`}>
        <div className={styles.lead}>
          <p className={styles.brand}>Wander World</p>
          <p className={styles.tagline}>Independent travel writing: slow guides, honest itineraries and field notes from the road.</p>
          <NewsletterForm tone="dark" />
        </div>
        <nav aria-label="Footer: explore" className={styles.col}>
          <h2 className={styles.heading}>Explore</h2>
          <ul>
            <li><Link to="/destinations">Destinations</Link></li>
            <li><Link to="/search?type=guide">Guides</Link></li>
            <li><Link to="/search?type=itinerary">Itineraries</Link></li>
            <li><Link to="/search">All stories</Link></li>
          </ul>
        </nav>
        <nav aria-label="Footer: publication" className={styles.col}>
          <h2 className={styles.heading}>Publication</h2>
          <ul>
            <li><Link to="/about">About</Link></li>
            <li><Link to="/contact">Contact</Link></li>
            <li><Link to="/write">Write for us</Link></li>
            <li><Link to="/guidelines">Community guidelines</Link></li>
          </ul>
        </nav>
        <nav aria-label="Footer: legal" className={styles.col}>
          <h2 className={styles.heading}>Legal</h2>
          <ul>
            <li><Link to="/privacy">Privacy</Link></li>
            <li><Link to="/terms">Terms</Link></li>
          </ul>
        </nav>
      </div>
      <div className={`container-wide ${styles.base}`}>
        <p>© {new Date().getFullYear()} Wander World. Words and photographs belong to their authors.</p>
      </div>
    </footer>
  );
}
