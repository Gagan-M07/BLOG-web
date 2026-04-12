import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import apiClient from '../api/client';
import styles from './Pages.module.css';

export default function NewsletterUnsubscribe() {
  const [searchParams] = useSearchParams();
  const [status, setStatus] = useState('idle');
  const [message, setMessage] = useState('');

  const token = useMemo(() => searchParams.get('token') || '', [searchParams]);

  useEffect(() => {
    const run = async () => {
      if (!token) {
        setStatus('error');
        setMessage('Invalid unsubscribe link.');
        return;
      }

      setStatus('loading');
      try {
        const response = await apiClient.post(`/newsletter/unsubscribe/${encodeURIComponent(token)}`);
        setStatus('success');
        setMessage(response?.message || 'You have been unsubscribed.');
      } catch (err) {
        setStatus('error');
        setMessage(err?.message || 'Unsubscribe request failed.');
      }
    };

    run();
  }, [token]);

  return (
    <div className={styles.page}>
      <div className={styles.container} style={{ maxWidth: 760, paddingTop: '4rem', paddingBottom: '4rem' }}>
        <div className={styles.form}>
          <h1 style={{ margin: 0 }}>Newsletter Preferences</h1>
          {status === 'loading' ? <p>Processing your request...</p> : <p>{message}</p>}
          <Link to="/" className={`${styles.btn} ${styles.primary}`} style={{ width: 'fit-content' }}>
            Return to Home
          </Link>
        </div>
      </div>
    </div>
  );
}
