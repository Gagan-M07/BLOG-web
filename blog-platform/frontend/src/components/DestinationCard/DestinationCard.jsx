/**
 * DestinationCard Component
 * Beautiful card for travel destinations
 */

import { Link } from 'react-router-dom';
import styles from './DestinationCard.module.css';

const FALLBACK_IMAGE = 'https://images.unsplash.com/photo-1476514525535-07fb3b4ae5f1?auto=format&fit=crop&w=1200&q=80';

function DestinationCard({ 
  slug,
  title, 
  location,
  description, 
  image, 
  category = 'Adventure',
  rating = 4.8,
  duration = '5 days',
  difficulty = 'Moderate',
  author,
  views = 0,
  likes = 0 
}) {
  const resolvedSlug =
    slug ||
    title
      .toLowerCase()
      .replace(/[^\w\s-]/g, '')
      .trim()
      .replace(/\s+/g, '-');

  const handleImageError = (event) => {
    if (event.currentTarget.dataset.fallbackApplied === 'true') {
      return;
    }

    event.currentTarget.dataset.fallbackApplied = 'true';
    event.currentTarget.src = FALLBACK_IMAGE;
  };

  return (
    <Link to={`/post/${resolvedSlug}`} className={styles.cardLink}>
      <article className={styles.card}>
        {/* Image Container */}
        <div className={styles.imageContainer}>
          <img 
            src={image || FALLBACK_IMAGE} 
            alt={title}
            className={styles.image}
            loading="lazy"
            onError={handleImageError}
          />
          <div className={styles.overlay}></div>

          {/* Badge */}
          <span className={styles.badge}>{category}</span>

          {/* Rating */}
          <div className={styles.rating}>
            <span className={styles.stars}>⭐ {rating}</span>
          </div>
        </div>

        {/* Content */}
        <div className={styles.content}>
          {/* Location Tag */}
          <div className={styles.location}>
            📍 {location}
          </div>

          {/* Title */}
          <h3 className={styles.title}>{title}</h3>

          {/* Description */}
          <p className={styles.description}>{description}</p>

          {/* Meta Information */}
          <div className={styles.meta}>
            <div className={styles.metaItem}>
              <span className={styles.icon}>⏱️</span>
              <span>{duration}</span>
            </div>
            <div className={styles.metaItem}>
              <span className={styles.icon}>📈</span>
              <span>{difficulty}</span>
            </div>
          </div>

          {/* Footer */}
          <div className={styles.footer}>
            <div className={styles.author}>
              {author && <span>{author}</span>}
            </div>
            <div className={styles.actions}>
              <span className={styles.action}>❤️ {likes}</span>
              <span className={styles.action}>👁️ {views}</span>
            </div>
          </div>
        </div>
      </article>
    </Link>
  );
}

export default DestinationCard;
