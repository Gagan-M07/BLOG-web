/**
 * NotFound Page
 * 404 error page with helpful navigation
 */

import { Link } from 'react-router-dom';
import styles from './Pages.module.css';

export default function NotFound() {
  return (
    <div className={styles.page}>
      <section className={styles.hero} style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        minHeight: '90vh',
        position: 'relative',
        overflow: 'hidden'
      }}>
        {/* Decorative Background */}
        <div style={{
          position: 'absolute',
          top: '-50%',
          right: '-10%',
          width: '500px',
          height: '500px',
          background: 'radial-gradient(circle, var(--primary), transparent)',
          opacity: 0.1,
          borderRadius: '50%',
          pointerEvents: 'none'
        }} />
        
        <div className={styles.heroContent} style={{ textAlign: 'center', position: 'relative', zIndex: 1 }}>
          {/* Large 404 with Travel Theme */}
          <div style={{
            fontSize: '10rem',
            fontWeight: '900',
            lineHeight: '1',
            background: 'linear-gradient(135deg, var(--primary), var(--accent))',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            marginBottom: '1rem'
          }}>
            404
          </div>

          <h2 style={{
            fontSize: '2.5rem',
            fontWeight: '800',
            marginBottom: '1rem',
            color: 'var(--text)'
          }}>
            Lost in the Journey?
          </h2>

          <p className={styles.heroSubtitle} style={{ marginBottom: '2.5rem', fontSize: '1.1rem' }}>
            The page you're exploring doesn't exist. But don't worry—there are plenty of amazing stories waiting to be discovered!
          </p>

          {/* Suggestion Cards */}
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
            gap: '1.5rem',
            marginBottom: '2.5rem',
            maxWidth: '800px',
            margin: '0 auto 2.5rem'
          }}>
            <Link
              to="/"
              style={{
                padding: '1.5rem',
                background: 'var(--bg)',
                border: '2px solid var(--border)',
                borderRadius: '0.75rem',
                textDecoration: 'none',
                color: 'var(--text)',
                transition: 'all 0.3s',
                cursor: 'pointer'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.borderColor = 'var(--primary)';
                e.currentTarget.style.transform = 'translateY(-4px)';
                e.currentTarget.style.boxShadow = '0 12px 24px rgba(99, 102, 241, 0.1)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.borderColor = 'var(--border)';
                e.currentTarget.style.transform = 'translateY(0)';
                e.currentTarget.style.boxShadow = 'none';
              }}
            >
              <div style={{ fontSize: '2rem', marginBottom: '0.5rem' }}>🏠</div>
              <div style={{ fontWeight: '600' }}>Back to Home</div>
              <div style={{ fontSize: '0.85rem', opacity: 0.7, marginTop: '0.5rem' }}>Start fresh</div>
            </Link>

            <Link
              to="/search"
              style={{
                padding: '1.5rem',
                background: 'var(--bg)',
                border: '2px solid var(--border)',
                borderRadius: '0.75rem',
                textDecoration: 'none',
                color: 'var(--text)',
                transition: 'all 0.3s',
                cursor: 'pointer'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.borderColor = 'var(--primary)';
                e.currentTarget.style.transform = 'translateY(-4px)';
                e.currentTarget.style.boxShadow = '0 12px 24px rgba(99, 102, 241, 0.1)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.borderColor = 'var(--border)';
                e.currentTarget.style.transform = 'translateY(0)';
                e.currentTarget.style.boxShadow = 'none';
              }}
            >
              <div style={{ fontSize: '2rem', marginBottom: '0.5rem' }}>🔍</div>
              <div style={{ fontWeight: '600' }}>Explore Posts</div>
              <div style={{ fontSize: '0.85rem', opacity: 0.7, marginTop: '0.5rem' }}>Find stories</div>
            </Link>

            <Link
              to="/contact"
              style={{
                padding: '1.5rem',
                background: 'var(--bg)',
                border: '2px solid var(--border)',
                borderRadius: '0.75rem',
                textDecoration: 'none',
                color: 'var(--text)',
                transition: 'all 0.3s',
                cursor: 'pointer'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.borderColor = 'var(--primary)';
                e.currentTarget.style.transform = 'translateY(-4px)';
                e.currentTarget.style.boxShadow = '0 12px 24px rgba(99, 102, 241, 0.1)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.borderColor = 'var(--border)';
                e.currentTarget.style.transform = 'translateY(0)';
                e.currentTarget.style.boxShadow = 'none';
              }}
            >
              <div style={{ fontSize: '2rem', marginBottom: '0.5rem' }}>💬</div>
              <div style={{ fontWeight: '600' }}>Contact Us</div>
              <div style={{ fontSize: '0.85rem', opacity: 0.7, marginTop: '0.5rem' }}>Get support</div>
            </Link>
          </div>

          {/* Main CTA */}
          <div className={styles.heroButtons} style={{ marginTop: '1rem' }}>
            <Link to="/" className={`${styles.btn} ${styles.primary}`}>
              ← Explore the Platform
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
