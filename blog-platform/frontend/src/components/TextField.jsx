import { useId } from 'react';

/** Labelled input/textarea/select with hint and error wired up for screen readers. */
export default function TextField({ label, hint, error, as = 'input', children, id: givenId, ...props }) {
  const autoId = useId();
  const id = givenId || autoId;
  const describedBy = [hint ? `${id}-hint` : null, error ? `${id}-error` : null].filter(Boolean).join(' ') || undefined;
  const Control = as;
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <Control id={id} aria-invalid={error ? 'true' : 'false'} aria-describedby={describedBy} {...props}>
        {children}
      </Control>
      {hint ? <p id={`${id}-hint`} className="hint">{hint}</p> : null}
      {error ? <p id={`${id}-error`} className="error" role="alert">{error}</p> : null}
    </div>
  );
}
