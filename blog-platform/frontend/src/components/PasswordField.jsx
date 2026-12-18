import { useId, useState } from 'react';

export default function PasswordField({ label = 'Password', name = 'password', value, onChange, error, hint, autoComplete = 'current-password', required = true }) {
  const [visible, setVisible] = useState(false);
  const id = useId();
  const describedBy = [hint ? `${id}-hint` : null, error ? `${id}-error` : null].filter(Boolean).join(' ') || undefined;

  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <div style={{ position: 'relative' }}>
        <input
          id={id}
          name={name}
          type={visible ? 'text' : 'password'}
          value={value}
          onChange={onChange}
          autoComplete={autoComplete}
          required={required}
          aria-invalid={error ? 'true' : 'false'}
          aria-describedby={describedBy}
          style={{ paddingRight: '4.5rem' }}
        />
        <button
          type="button"
          className="btn btn-ghost btn-small"
          onClick={() => setVisible((v) => !v)}
          aria-pressed={visible}
          aria-label={visible ? 'Hide password' : 'Show password'}
          style={{ position: 'absolute', right: '0.25rem', top: '50%', transform: 'translateY(-50%)' }}
        >
          {visible ? 'Hide' : 'Show'}
        </button>
      </div>
      {hint ? <p id={`${id}-hint`} className="hint">{hint}</p> : null}
      {error ? <p id={`${id}-error`} className="error">{error}</p> : null}
    </div>
  );
}
