/**
 * Story teaser in several editorial layouts:
 *  - "lead":     large image beside a big headline (front-page opener)
 *  - "standard": image above text (grids)
 *  - "row":      small image beside text (lists, sidebars)
 *  - "text":     headline and dek only (typographic lists)
 * The whole card is one link; the headline carries the accessible name.
 */

import { Link } from 'react-router-dom';
import SmartImage from './SmartImage';
import { formatShortDate, placeLabel, storyDate, travelTypeLabel } from '../utils/format';
import styles from './StoryCard.module.css';

export default function StoryCard({ post, variant = 'standard', headingLevel = 3, priority = false, showExcerpt = true }) {
  if (!post) return null;
  const Heading = `h${headingLevel}`;
  const place = placeLabel(post.destination);
  const kicker = place || travelTypeLabel(post.travelType);
  const href = `/post/${post.slug}`;

  return (
    <article className={`${styles.card} ${styles[variant]}`}>
      {variant !== 'text' ? (
        <Link to={href} className={styles.media} tabIndex={-1} aria-hidden="true">
          <SmartImage
            src={post.coverImage}
            alt=""
            ratio={variant === 'lead' ? '4 / 3' : variant === 'row' ? '1 / 1' : '3 / 2'}
            sizes={variant === 'lead' ? '(min-width: 64rem) 60vw, 100vw' : variant === 'row' ? '8rem' : '(min-width: 64rem) 33vw, (min-width: 40rem) 50vw, 100vw'}
            widths={variant === 'row' ? [160, 320] : [480, 800, 1200, 1600]}
            priority={priority}
          />
        </Link>
      ) : null}
      <div className={styles.body}>
        <p className="kicker">{kicker}</p>
        <Heading className={styles.title}>
          <Link to={href} className={styles.link}>{post.title}</Link>
        </Heading>
        {showExcerpt && post.excerpt && variant !== 'row' ? <p className={styles.excerpt}>{post.excerpt}</p> : null}
        <p className={`meta ${styles.meta}`}>
          {post.author?.name ? <span>{post.author.name}</span> : null}
          {storyDate(post) ? <span><time dateTime={storyDate(post)}>{formatShortDate(storyDate(post))}</time></span> : null}
          {post.readingTime ? <span>{post.readingTime} min read</span> : null}
        </p>
      </div>
    </article>
  );
}
