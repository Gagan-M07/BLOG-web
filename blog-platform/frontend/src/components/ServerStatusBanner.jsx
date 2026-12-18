/**
 * Explains slow first loads: the free Render instance sleeps after inactivity
 * and needs up to a minute to wake. Shown only while the API client is retrying.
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
        ? 'Our server is waking up after a quiet spell. This can take up to a minute on the first visit.'
        : 'The server is not responding right now. Please refresh in a minute.'}
    </div>
  );
}
