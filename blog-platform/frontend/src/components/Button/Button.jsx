/**
 * Button Component
 * Reusable button component with multiple variants
 */

import React from 'react';
import styles from './Button.module.css';

const Button = ({
  children,
  variant = 'primary',
  size = 'md',
  disabled = false,
  loading = false,
  fullWidth = false,
  onClick,
  className = '',
  type = 'button',
  ...props
}) => {
  const baseClass = `${styles.button} ${styles[variant]} ${styles[size]}`;
  const finalClass = `${baseClass} ${fullWidth ? styles.fullWidth : ''} ${className}`;

  return (
    <button
      type={type}
      className={finalClass}
      disabled={disabled || loading}
      onClick={onClick}
      {...props}
    >
      {loading ? (
        <>
          <span className={styles.spinner}></span>
          {children}
        </>
      ) : (
        children
      )}
    </button>
  );
};

export default Button;
