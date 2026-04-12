import { Link } from "react-router-dom";
import styles from "./PostCard.module.css";

/**
 * Converts a title into a clean URL slug
 * Example:
 * "Node.js Architecture Guide"
 * -> "nodejs-architecture-guide"
 */
function generateSlug(title) {
  return title
    .toLowerCase()
    .replace(/[^\w\s]/g, "") // remove special characters (like . , !)
    .trim()
    .replace(/\s+/g, "-");   // replace spaces with hyphens
}

function PostCard({
  slug,
  title,
  description,
  author,
  date,
  coverImage,
  category,
  readingTime,
  views
}) {
  const resolvedSlug = slug || generateSlug(title);
  const hasImage = Boolean(coverImage);
  const safeCategory = category ? String(category) : 'Travel';
  const safeReadingTime = Number(readingTime || 0);
  const safeViews = Number(views || 0);
  const authorId = author?.replace(/\s+/g, '-').toLowerCase() || 'unknown';

  return (
    <div className={styles.linkWrapper}>
      <Link to={`/post/${resolvedSlug}`} className={styles.card} data-card>
        {hasImage ? (
          <div className={styles.coverWrap}>
            <img src={coverImage} alt={title} className={styles.coverImage} loading="lazy" />
          </div>
        ) : null}
        <div className={styles.badgeRow}>
          <span className={styles.categoryBadge}>{safeCategory}</span>
          {safeReadingTime > 0 ? (
            <span className={styles.metricBadge}>{safeReadingTime} min read</span>
          ) : null}
        </div>
        <h3>{title}</h3>
        <p>{description}</p>

        <div className={styles.meta}>
          <Link
            to={`/author/${authorId}`}
            onClick={(e) => e.stopPropagation()}
            style={{
              color: 'var(--primary)',
              textDecoration: 'none',
              fontWeight: '600',
              transition: 'opacity 0.3s'
            }}
            onMouseEnter={(e) => e.currentTarget.style.opacity = '0.7'}
            onMouseLeave={(e) => e.currentTarget.style.opacity = '1'}
          >
            {author}
          </Link>
          <span>{date}</span>
        </div>
        <div className={styles.meta}>
          {safeViews > 0 ? <span>{safeViews.toLocaleString()} views</span> : <span>Fresh story</span>}
        </div>
      </Link>
    </div>
  );
}

export default PostCard;
