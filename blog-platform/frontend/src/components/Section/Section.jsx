/**
 * Section Component
 * Flexible, responsive section for travel blog content
 */

import styles from './Section.module.css';

function Section({ 
  title, 
  subtitle, 
  children, 
  className = '', 
  bgColor = 'white',
  fullBleed = false 
}) {
  return (
    <section 
      className={`${styles.section} ${fullBleed ? styles.fullBleed : ''} ${className}`}
      style={{ backgroundColor: bgColor }}
    >
      <div className={styles.inner}>
        {title && <h2 className={styles.title}>{title}</h2>}
        {subtitle && <p className={styles.subtitle}>{subtitle}</p>}
        <div className={styles.content}>
          {children}
        </div>
      </div>
    </section>
  );
}

export default Section;
