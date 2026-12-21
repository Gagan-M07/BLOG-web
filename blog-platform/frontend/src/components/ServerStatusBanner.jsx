/**
 * Explains local API startup or connection errors. Shown while the API client is retrying.
 */

import { useEffect, useState } from 'react';
import { SERVER_STATUS_EVENT } from '../api/client';
import styles from './ServerStatusBanner.module.css';

export default function ServerStatusBanner() {
  const [status, setStatus] = useState('awake');

  useEffect(() => {
    const handler = (event) => setStatus(event.detail);
    window.addEventListener(SERVER_STATUS_EVENT, handler);
    return () => window.removeEventListener(SERVER_STATUS_EVENT, handler);
  }, []);

  if (status === 'awake') return null;
  return (
    <div className={styles.banner} role="status" aria-live="polite">
      {status === 'waking'
        ? 'Connecting to the local API. Make sure the backend and MongoDB are running.'
        : 'Local API unavailable. Start the backend, then refresh.'}
    </div>
  );
}
