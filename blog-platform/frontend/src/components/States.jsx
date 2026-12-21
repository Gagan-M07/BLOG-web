import { Link } from 'react-router-dom';
import styles from './States.module.css';

export function EmptyState({ title, children, action }) {
  return (
    <div className={styles.empty}>
      <h2 className={styles.title}>{title}</h2>
      {children ? <p className={styles.body}>{children}</p> : null}
      {action ? <div className={styles.action}>{action}</div> : null}
    </div>
  );
}

export function ErrorState({ error, onRetry, title = 'This page could not be loaded' }) {
  const isNotFound = error?.status === 404;
  return (
    <div className={styles.empty} role="alert">
      <h2 className={styles.title}>{isNotFound ? 'Not found' : title}</h2>
      <p className={styles.body}>{error?.message || 'Please try again in a moment.'}</p>
      <div className={styles.action}>
        {error?.code === 'MFA_SETUP_REQUIRED' ? (
          <Link className="btn" to="/profile?tab=account">Set up two-step sign-in</Link>
        ) : onRetry && !isNotFound ? (
          <button type="button" className="btn btn-secondary" onClick={onRetry}>Try again</button>
        ) : (
          <Link className="btn btn-secondary" to="/">Back to the front page</Link>
        )}
      </div>
    </div>
  );
}

export function PageLoader({ label = 'Loading' }) {
  return (
    <div className={styles.loader} role="status" aria-live="polite">
      <span className={styles.dot} aria-hidden="true" />
      <span>{label}…</span>
    </div>
  );
}

export function CardSkeletons({ count = 6 }) {
  return (
    <div className={styles.grid} aria-hidden="true">
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className={styles.card}>
          <div className={`skeleton ${styles.image}`} />
          <div className={`skeleton ${styles.line}`} style={{ width: '30%' }} />
          <div className={`skeleton ${styles.line}`} style={{ width: '90%', height: '1.4rem' }} />
          <div className={`skeleton ${styles.line}`} style={{ width: '70%' }} />
        </div>
      ))}
    </div>
  );
}
