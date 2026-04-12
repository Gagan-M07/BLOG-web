/**
 * PostSkeleton - Animated loading skeleton for post cards
 */

export default function PostSkeleton() {
  return (
    <div style={{
      padding: '1.5rem',
      background: 'var(--bg)',
      border: '1px solid var(--border)',
      borderRadius: '0.75rem',
      animation: 'pulse 2s infinite'
    }}>
      <div style={{
        height: '200px',
        background: 'var(--border)',
        borderRadius: '0.5rem',
        marginBottom: '1rem',
        animation: 'pulse 2s infinite'
      }} />
      <div style={{
        height: '12px',
        background: 'var(--border)',
        borderRadius: '4px',
        marginBottom: '0.75rem',
        width: '40%',
        animation: 'pulse 2s infinite'
      }} />
      <div style={{
        height: '20px',
        background: 'var(--border)',
        borderRadius: '4px',
        marginBottom: '0.75rem',
        animation: 'pulse 2s infinite'
      }} />
      <div style={{
        height: '14px',
        background: 'var(--border)',
        borderRadius: '4px',
        marginBottom: '0.5rem',
        animation: 'pulse 2s infinite'
      }} />
      <div style={{
        height: '14px',
        background: 'var(--border)',
        borderRadius: '4px',
        width: '80%',
        animation: 'pulse 2s infinite'
      }} />
    </div>
  );
}
