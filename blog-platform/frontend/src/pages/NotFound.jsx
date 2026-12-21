import { Link } from 'react-router-dom';
import Seo from '../components/Seo';
import styles from './Static.module.css';

export default function NotFound() {
  return (
    <div className={`container ${styles.narrow}`}>
      <Seo title="Page not found" noindex />
      <p className={styles.notFoundCode} aria-hidden="true">404</p>
      <h1 className="page-title">This page took a wrong turn</h1>
      <p className="lede">The address may be mistyped, or the story may have been moved or unpublished.</p>
      <div className={styles.links}>
        <Link className="btn" to="/">Front page</Link>
        <Link className="btn btn-secondary" to="/search">Search stories</Link>
        <Link className="btn btn-ghost" to="/destinations">Browse destinations</Link>
      </div>
    </div>
  );
}
