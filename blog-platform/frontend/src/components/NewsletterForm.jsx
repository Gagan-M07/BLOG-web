import { useId, useState } from 'react';
import api, { errorMessage } from '../api/client';
import styles from './NewsletterForm.module.css';

export default function NewsletterForm({ tone = 'light' }) {
  const [email, setEmail] = useState('');
  const [state, setState] = useState({ status: 'idle', message: '' });
  const id = useId();

  const submit = async (event) => {
    event.preventDefault();
    if (state.status === 'sending') return;
    setState({ status: 'sending', message: '' });
    try {
      const data = await api.post('/newsletter/subscribe', { email });
      setState({ status: 'done', message: data.message });
      setEmail('');
    } catch (error) {
      setState({ status: 'error', message: errorMessage(error) });
    }
  };

  return (
    <form className={`${styles.form} ${styles[tone]}`} onSubmit={submit} noValidate={false}>
      <label htmlFor={id} className="visually-hidden">Email address</label>
      <div className={styles.row}>
        <input
          id={id}
          type="email"
          required
          autoComplete="email"
          placeholder="Your email address"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          className={styles.input}
        />
        <button type="submit" className={`btn ${styles.button}`} disabled={state.status === 'sending'}>
          {state.status === 'sending' ? 'Subscribing…' : 'Subscribe'}
        </button>
      </div>
      <p className={styles.status} role="status" aria-live="polite">
        {state.message || 'One considered email when new guides are published. Unsubscribe any time.'}
      </p>
    </form>
  );
}
