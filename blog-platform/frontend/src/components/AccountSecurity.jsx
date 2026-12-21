import { useState } from 'react';
import toast from 'react-hot-toast';
import api, { errorMessage } from '../api/client';
import { useAuth } from '../hooks/useAuth';
import TextField from './TextField';
import PasswordField from './PasswordField';

const heading = { fontFamily: 'var(--font-serif)', fontSize: 'var(--text-xl)', margin: 0 };
const codeStyle = { fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace', fontSize: 'var(--text-sm)', overflowWrap: 'anywhere' };

/** Notice and resend button for accounts that have not confirmed their email. */
export function EmailVerificationNotice() {
  const { user } = useAuth();
  const [busy, setBusy] = useState(false);
  if (!user || user.emailVerified !== false) return null;
  const resend = async () => {
    setBusy(true);
    try {
      const data = await api.post('/auth/verify-email/resend');
      toast.success(data.message);
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="notice notice-warning" role="status" style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-3)', alignItems: 'center', justifyContent: 'space-between' }}>
      <span>Confirm your email ({user.email}) to publish and comment. Drafts are saved either way.</span>
      <button type="button" className="btn btn-secondary btn-small" onClick={resend} disabled={busy}>{busy ? 'Sending…' : 'Send a new link'}</button>
    </div>
  );
}

/** Two-step sign-in (authenticator app) settings. */
export function TwoStepSettings() {
  const { user, setUser } = useAuth();
  const [stage, setStage] = useState('idle'); // idle | password | scan | codes | disable
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [setup, setSetup] = useState(null);
  const [codes, setCodes] = useState([]);
  const [busy, setBusy] = useState(false);

  const run = async (fn) => {
    setBusy(true);
    try {
      await fn();
    } catch (error) {
      // The setup expired or was replaced in another window: go back to the first step.
      if (error?.code === 'MFA_SETUP_EXPIRED') {
        setSetup(null);
        setCode('');
        setStage('idle');
      }
      toast.error(errorMessage(error));
    } finally {
      setBusy(false);
    }
  };

  const start = (event) => {
    event.preventDefault();
    run(async () => {
      const data = await api.post('/auth/mfa/setup', { password });
      setSetup(data);
      setPassword('');
      setStage('scan');
    });
  };

  const enable = (event) => {
    event.preventDefault();
    run(async () => {
      const data = await api.post('/auth/mfa/enable', { code: code.trim() });
      setUser((prev) => ({ ...prev, ...data.user }));
      setCodes(data.recoveryCodes);
      setCode('');
      setSetup(null);
      setStage('codes');
    });
  };

  const disable = (event) => {
    event.preventDefault();
    run(async () => {
      const data = await api.post('/auth/mfa/disable', { password, code: code.trim() });
      setUser((prev) => ({ ...prev, ...data.user }));
      setPassword('');
      setCode('');
      setStage('idle');
      toast.success(data.message);
    });
  };

  return (
    <section className="form-stack" aria-labelledby="two-step-heading">
      <h2 id="two-step-heading" style={heading}>Two-step sign-in</h2>
      {stage === 'codes' ? (
        <>
          <p className="notice notice-success" role="status">Two-step sign-in is on. Save these recovery codes somewhere safe. Each works once if you lose your phone, and they will not be shown again.</p>
          <ul style={{ ...codeStyle, columns: 2, margin: 0, paddingLeft: '1.2rem' }}>
            {codes.map((c) => <li key={c}>{c}</li>)}
          </ul>
          <div><button type="button" className="btn" onClick={() => { setCodes([]); setStage('idle'); }}>I have saved them</button></div>
        </>
      ) : user.mfaEnabled ? (
        stage === 'disable' ? (
          <form className="form-stack" onSubmit={disable} noValidate>
            <PasswordField label="Password" value={password} onChange={(e) => setPassword(e.target.value)} />
            <TextField label="Current 6-digit code" inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={code} onChange={(e) => setCode(e.target.value)} />
            <div style={{ display: 'flex', gap: 'var(--space-2)' }}>
              <button type="submit" className="btn btn-danger" disabled={busy}>Turn off</button>
              <button type="button" className="btn btn-ghost" onClick={() => setStage('idle')}>Cancel</button>
            </div>
          </form>
        ) : (
          <>
            <p className="meta" style={{ margin: 0 }}>On. Signing in asks for a code from your authenticator app.</p>
            {user.role !== 'admin' ? <div><button type="button" className="btn btn-secondary btn-small" onClick={() => setStage('disable')}>Turn off</button></div> : null}
          </>
        )
      ) : stage === 'scan' && setup ? (
        <form className="form-stack" onSubmit={enable} noValidate>
          <p style={{ margin: 0 }}>
            Add this key to an authenticator app (for example Google Authenticator, Microsoft Authenticator, 1Password or Aegis).
            On a phone you can <a className="text-link" href={setup.otpauthUrl}>open it in your app</a>.
          </p>
          <p style={{ ...codeStyle, margin: 0 }} aria-label="Setup key">{setup.secret.replace(/(.{4})/g, '$1 ').trim()}</p>
          <TextField label="Enter the 6-digit code the app shows" inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={code} onChange={(e) => setCode(e.target.value)} />
          <div><button type="submit" className="btn" disabled={busy || !/^\d{6}$/.test(code.trim())}>Turn on</button></div>
        </form>
      ) : stage === 'password' ? (
        <form className="form-stack" onSubmit={start} noValidate>
          <PasswordField label="Confirm your password" value={password} onChange={(e) => setPassword(e.target.value)} />
          <div style={{ display: 'flex', gap: 'var(--space-2)' }}>
            <button type="submit" className="btn" disabled={busy || !password}>Continue</button>
            <button type="button" className="btn btn-ghost" onClick={() => setStage('idle')}>Cancel</button>
          </div>
        </form>
      ) : (
        <>
          <p className="meta" style={{ margin: 0 }}>
            Off. Add a code from an authenticator app to every sign-in.{user.role === 'admin' ? ' Required to use the admin area.' : ''}
          </p>
          <div><button type="button" className="btn btn-secondary" onClick={() => setStage('password')}>Set up two-step sign-in</button></div>
        </>
      )}
    </section>
  );
}
