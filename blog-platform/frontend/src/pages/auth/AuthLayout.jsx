import styles from './Auth.module.css';

/** Shared two-column frame for sign-in, registration and password pages. */
export default function AuthLayout({ kicker, title, lede, children, panelTitle }) {
  return (
    <div className={`container ${styles.page}`}>
      <div className={styles.intro}>
        {kicker ? <p className="kicker">{kicker}</p> : null}
        <h1 className="page-title">{title}</h1>
        {lede ? <p className="lede">{lede}</p> : null}
      </div>
      <section className={styles.panel} aria-labelledby="auth-panel-title">
        <h2 id="auth-panel-title">{panelTitle}</h2>
        {children}
      </section>
    </div>
  );
}
