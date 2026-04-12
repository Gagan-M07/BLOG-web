/**
 * Modal Component
 * Reusable modal dialog for confirmations and forms
 */

import React from 'react';
import styles from './Modal.module.css';

const Modal = ({ isOpen, title, children, onClose, onConfirm, confirmText = 'Confirm', cancelText = 'Cancel', isDanger = false }) => {
  if (!isOpen) return null;

  const handleOverlayClick = (e) => {
    if (e.target === e.currentTarget) {
      onClose();
    }
  };

  return (
    <div className={styles.overlay} onClick={handleOverlayClick}>
      <div className={styles.modal}>
        {title && (
          <div className={styles.header}>
            <h2 className={styles.title}>{title}</h2>
            <button
              onClick={onClose}
              className={styles.closeBtn}
              aria-label="Close modal"
            >
              ✕
            </button>
          </div>
        )}

        <div className={styles.content}>{children}</div>

        {onConfirm && (
          <div className={styles.footer}>
            <button
              onClick={onClose}
              className={styles.cancelBtn}
            >
              {cancelText}
            </button>
            <button
              onClick={onConfirm}
              className={`${styles.confirmBtn} ${isDanger ? styles.danger : ''}`}
            >
              {confirmText}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default Modal;
