import styles from './Pagination.module.css';

export default function Pagination({ page, pages, onChange }) {
  if (!pages || pages <= 1) return null;
  return (
    <nav className={styles.nav} aria-label="Pagination">
      <button type="button" className="btn btn-secondary btn-small" onClick={() => onChange(page - 1)} disabled={page <= 1}>
        Previous
      </button>
      <span className={styles.status} aria-live="polite">Page {page} of {pages}</span>
      <button type="button" className="btn btn-secondary btn-small" onClick={() => onChange(page + 1)} disabled={page >= pages}>
        Next
      </button>
    </nav>
  );
}
