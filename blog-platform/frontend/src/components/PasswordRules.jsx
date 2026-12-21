import { PASSWORD_RULES } from '../utils/password';

/** Live checklist of the password policy. Uses text, not only colour, to show state. */
export default function PasswordRules({ value, id }) {
  return (
    <ul id={id} style={{ listStyle: 'none', padding: 0, margin: 0, display: 'grid', gap: '0.15rem', fontSize: 'var(--text-sm)' }}>
      {PASSWORD_RULES.map((rule) => {
        const ok = rule.test(value || '');
        return (
          <li key={rule.id} style={{ color: ok ? 'var(--color-success)' : 'var(--color-text-muted)' }}>
            <span aria-hidden="true">{ok ? '✓' : '·'}</span> {rule.label}
            <span className="visually-hidden">{ok ? ' (met)' : ' (not met yet)'}</span>
          </li>
        );
      })}
    </ul>
  );
}
