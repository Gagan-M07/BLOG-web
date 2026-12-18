import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import api, { errorMessage } from '../api/client';
import Seo from '../components/Seo';
import styles from './Static.module.css';

// Require an explicit click; email scanners must not confirm by visiting the link.
export default function ConfirmSubscription() {
  const { hash } = useLocation();
  const token = new URLSearchParams(hash.slice(1)).get('token') || '';
  const valid = /^[a-f0-9]{64}$/.test(token);
  const [state, setState] = useState({ status: 'idle', message: '' });
  const confirm = async () => {
    setState({ status: 'busy', message: '' });
    try {
      const data = await api.post('/newsletter/confirm', { token });
      setState({ status: 'done', message: data.message });
    } catch (error) {
      setState({ status: 'error', message: errorMessage(error) });
    }
  };

  return (
    <div className={`container ${styles.narrow}`}>
      <Seo title="Confirm subscription" noindex />
      <p className="kicker">Newsletter</p>
      <h1 className="page-title">Confirm subscription</h1>
      {!valid ? (
        <p className="notice notice-error" role="alert">This confirmation link is incomplete. Request a new link.</p>
      ) : state.status === 'done' ? (
        <p className="notice notice-success" role="status">{state.message}</p>
      ) : (
        <>
          <p className="lede">Confirm that you want to receive Wander World emails.</p>
          {state.status === 'error' ? <p className="notice notice-error" role="alert">{state.message}</p> : null}
          <button type="button" className="btn" onClick={confirm} disabled={state.status === 'busy'}>
            {state.status === 'busy' ? 'Confirming…' : 'Confirm subscription'}
          </button>
        </>
      )}
      <p><Link to="/" className="text-link">Return home</Link></p>
    </div>
  );
}
