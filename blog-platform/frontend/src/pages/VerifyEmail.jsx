import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import api, { errorMessage } from '../api/client';
import Seo from '../components/Seo';
import { useAuth } from '../hooks/useAuth';
import styles from './Static.module.css';

// Require an explicit click; email scanners must not confirm by visiting the link.
export default function VerifyEmail() {
  const { hash } = useLocation();
  const { refresh, isAuthenticated } = useAuth();
  const token = new URLSearchParams(hash.slice(1)).get('token') || '';
  const valid = /^[a-f0-9]{64}$/.test(token);
  const [state, setState] = useState({ status: 'idle', message: '' });

  const confirm = async () => {
    setState({ status: 'busy', message: '' });
    try {
      const data = await api.post('/auth/verify-email', { token });
      if (isAuthenticated) await refresh();
      setState({ status: 'done', message: data.message });
    } catch (error) {
      setState({ status: 'error', message: errorMessage(error) });
    }
  };

  return (
    <div className={`container ${styles.narrow}`}>
      <Seo title="Confirm your email" noindex />
      <p className="kicker">Account</p>
      <h1 className="page-title">Confirm your email</h1>
      {!valid ? (
        <p className="notice notice-error" role="alert">This link is incomplete. Send a new one from your profile.</p>
      ) : state.status === 'done' ? (
        <p className="notice notice-success" role="status">{state.message} You can now publish stories and comment.</p>
      ) : (
        <>
          <p className="lede">Confirm this address so you can publish stories and join the conversation.</p>
          {state.status === 'error' ? <p className="notice notice-error" role="alert">{state.message}</p> : null}
          <div>
            <button type="button" className="btn" onClick={confirm} disabled={state.status === 'busy'}>
              {state.status === 'busy' ? 'Confirming…' : 'Confirm my email'}
            </button>
          </div>
        </>
      )}
      <p><Link to={isAuthenticated ? '/write' : '/auth/login'} className="text-link">{isAuthenticated ? 'Start writing' : 'Sign in'}</Link></p>
    </div>
  );
}
