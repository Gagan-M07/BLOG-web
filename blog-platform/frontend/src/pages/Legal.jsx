import { Link } from 'react-router-dom';
import Seo from '../components/Seo';
import styles from './Static.module.css';

/**
 * Plain-language policy pages. They describe what the code actually does.
 * The site owner should have them reviewed before launch; they are a starting
 * point, not legal advice.
 */
const PAGES = {
  privacy: {
    title: 'Privacy',
    lede: 'What we collect, why, and what you can ask us to do with it.',
    updated: '2026-12-18',
    body: (
      <>
        <h2>What we store</h2>
        <ul>
          <li><strong>Account details</strong>: your name, email address, an optional short bio and profile photo. Your password is stored only as a salted bcrypt hash; nobody can read it.</li>
          <li><strong>What you write</strong>: stories, drafts, comments and collections, together with the dates they were created and edited.</li>
          <li><strong>Interactions</strong>: which stories you have saved or appreciated, so the buttons show the right state for you.</li>
          <li><strong>Newsletter</strong>: if you subscribe, your email address and the date you subscribed or unsubscribed.</li>
          <li><strong>Contact messages</strong>: sent to the editors by email and not stored in the site database.</li>
        </ul>
        <h2>Cookies and local storage</h2>
        <p>
          We set one cookie, <code>ww_session</code>, when you sign in. It is HttpOnly (scripts cannot read it), is only sent over
          HTTPS and expires after seven days or when you sign out. Your light or dark theme choice is kept in your browser&apos;s local
          storage. We do not use advertising or analytics cookies.
        </p>
        <h2>Service providers</h2>
        <p>
          The site runs on third-party infrastructure: the application server, the database (MongoDB Atlas), image hosting
          (Cloudinary) for photos you upload, and an email provider for password resets, newsletter confirmations and contact
          messages. They process data only to provide those services.
        </p>
        <h2>Your choices</h2>
        <ul>
          <li>Edit your name, bio and photo at any time from your profile.</li>
          <li>Delete any story or comment you wrote.</li>
          <li>Unsubscribe from the newsletter with the link in every email.</li>
          <li>To have your account and data deleted, <Link to="/contact">contact the editors</Link>.</li>
        </ul>
      </>
    )
  },
  terms: {
    title: 'Terms of use',
    lede: 'The ground rules for reading and writing on Wander World.',
    updated: '2026-12-18',
    body: (
      <>
        <h2>Your account</h2>
        <p>Keep your password private and tell us if you think someone else has used your account. You are responsible for what is published from it.</p>
        <h2>Your content</h2>
        <p>
          You keep the rights to what you write. By publishing, you allow Wander World to display it on the site and in links that
          share it. Only upload text and photos you wrote or took yourself, or have permission to use.
        </p>
        <h2>Acceptable use</h2>
        <p>
          Follow the <Link to="/guidelines">community guidelines</Link>. Do not attempt to break, overload or gain unauthorised access
          to the service. Editors may remove content or suspend accounts that break these terms.
        </p>
        <h2>No guarantees</h2>
        <p>
          Travel information changes. Stories reflect each writer&apos;s experience at the time; check opening times, prices,
          visas and safety advice with official sources before you travel.
        </p>
      </>
    )
  },
  guidelines: {
    title: 'Community guidelines',
    lede: 'How to write stories and comments that help other travellers.',
    updated: '2026-12-18',
    body: (
      <>
        <h2>Write from experience</h2>
        <p>Tell readers what you saw and did. Specific detail (times, routes, costs, what you would change) is more useful than superlatives.</p>
        <h2>Be accurate and fair</h2>
        <p>Mark opinions as opinions. Say when you visited. If you were given a free stay or ticket, say so in the story.</p>
        <h2>Respect people and places</h2>
        <p>No harassment, hate speech or personal attacks. Do not share private information about other people, and be careful with photos of people who did not agree to be published.</p>
        <h2>Use only your own work</h2>
        <p>Do not copy text or photos from other websites or books. Link to sources instead.</p>
        <h2>No spam</h2>
        <p>Promotional posts, affiliate link lists and repeated comments will be removed.</p>
        <p>To report something, <Link to="/contact">contact the editors</Link> with a link to the page.</p>
      </>
    )
  }
};

export default function Legal({ page }) {
  const content = PAGES[page] || PAGES.privacy;
  return (
    <div className="container">
      <Seo title={content.title} description={content.lede} />
      <header className={styles.header}>
        <p className="kicker">Policies</p>
        <h1 className="page-title">{content.title}</h1>
        <p className="lede">{content.lede}</p>
        <p className="meta">Last updated <time dateTime={content.updated}>{new Date(content.updated).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}</time></p>
      </header>
      <div className={styles.body}>
        <div className="prose">{content.body}</div>
        <nav className={styles.aside} aria-label="Policies">
          <div>
            <h2>Policies</h2>
            <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'grid', gap: 'var(--space-2)' }}>
              <li><Link className="text-link" to="/privacy" aria-current={page === 'privacy' ? 'page' : undefined}>Privacy</Link></li>
              <li><Link className="text-link" to="/terms" aria-current={page === 'terms' ? 'page' : undefined}>Terms of use</Link></li>
              <li><Link className="text-link" to="/guidelines" aria-current={page === 'guidelines' ? 'page' : undefined}>Community guidelines</Link></li>
            </ul>
          </div>
        </nav>
      </div>
    </div>
  );
}
