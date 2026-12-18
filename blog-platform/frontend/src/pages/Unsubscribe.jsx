import { useState } from 'react';
import { Link, useSearchParams, useLocation } from 'react-router-dom';
import api, { errorMessage } from '../api/client';
import Seo from '../components/Seo';
import styles from './Static.module.css';

/**
 * Unsubscribing needs a button press (a POST), so that link scanners in mail
 * clients that "visit" every link cannot unsubscribe people by accident.
 */
export default function Unsubscribe() {
  const [params] = useSearchParams();
  const { hash } = useLocation();
  const token = new URLSearchParams(hash.slice(1)).get('token') || params.get('token') || '';
  const valid = /^[a-f0-9]{48}$/i.test(token);
  const [state, setState] = useState({ status: 'idle', message: '' });

  const confirm = async () => {
    setState({ status: 'busy', message: '' });
    try {
      const data = await api.post('/newsletter/unsubscribe', { token });
      setState({ status: 'done', message: data.message });
    } catch (error) {
      setState({ status: 'error', message: errorMessage(error) });
    }
  };

  return (
    <div className={`container ${styles.narrow}`}>
      <Seo title="Unsubscribe" noindex />
      <p className="kicker">Newsletter</p>
      <h1 className="page-title">Unsubscribe</h1>
      {!valid ? (
        <p className="notice notice-error" role="alert">This unsubscribe link is incomplete. Open the link from the newsletter email again.</p>
      ) : state.status === 'done' ? (
        <p className="notice notice-success" role="status">{state.message}</p>
      ) : (
        <>
          <p className="lede">Stop receiving the Wander World newsletter at this address?</p>
          {state.status === 'error' ? <p className="notice notice-error" role="alert">{state.message}</p> : null}
          <div className={styles.links}>
            <button type="button" className="btn" onClick={confirm} disabled={state.status === 'busy'}>
              {state.status === 'busy' ? 'Unsubscribing…' : 'Unsubscribe'}
            </button>
            <Link className="btn btn-secondary" to="/">Keep my subscription</Link>
          </div>
        </>
      )}
    </div>
  );
}
