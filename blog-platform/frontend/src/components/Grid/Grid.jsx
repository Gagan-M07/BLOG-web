/**
 * Grid Component
 * Responsive grid layout for cards and content
 */

import styles from './Grid.module.css';

function Grid({ 
  children, 
  columns = 3, 
  gap = 24,
  columnsMobile = 1,
  columnsTablet = 2,
  className = ''
}) {
  return (
    <div 
      className={`${styles.grid} ${className}`}
      style={{
        '--columns': columns,
        '--columns-tablet': columnsTablet,
        '--columns-mobile': columnsMobile,
        '--gap': `${gap}px`
      }}
    >
      {children}
    </div>
  );
}

export default Grid;
