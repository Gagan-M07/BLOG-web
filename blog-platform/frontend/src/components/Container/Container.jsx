/**
 * Container Component
 * Modern, responsive centered container for blog content
 * Perfect for travel blog layout
 */

import styles from './Container.module.css';

function Container({ children, className = '', full = false }) {
  return (
    <div className={`${styles.container} ${full ? styles.full : ''} ${className}`}>
      {children}
    </div>
  );
}

export default Container;
