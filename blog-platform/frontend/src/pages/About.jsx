import { Link } from 'react-router-dom';
import Seo from '../components/Seo';
import { useApi } from '../hooks/useApi';
import { formatCompact } from '../utils/format';
import styles from './Static.module.css';

/**
 * About page. The numbers come from GET /api/site/insights (live counts from
 * the database); if they cannot be loaded, the section is simply left out.
 */
export default function About() {
  const { data } = useApi('/site/insights');
  const metrics = data?.insights?.metrics;

  return (
    <div className="container">
      <Seo title="About" description="Wander World is an independent travel publication written by people who have been there." />
      <header className={styles.header}>
        <p className="kicker">About</p>
        <h1 className="page-title">Travel writing from people who have been there</h1>
        <p className="lede">
          Wander World is a small, independent place for considered travel writing: detailed guides, honest itineraries and
          stories about the people and places that make a trip worth remembering.
        </p>
      </header>
      <div className={styles.body}>
        <div className="prose">
          <h2>What we publish</h2>
          <p>
            Every story on the site is written by a member of the community. We favour first-hand detail over lists of
            superlatives: how long the walk really took, which bus to catch, where the light is best in the afternoon and what
            you would do differently next time.
          </p>
          <h2>How it works</h2>
          <p>
            Anyone can read without an account. Members can write stories, save drafts until they are ready, keep private
            collections of pieces they want to come back to and take part in the conversation under each story.
          </p>
          <p>
            Contributions follow our <Link to="/guidelines">community guidelines</Link>. Editors may remove content that breaks
            them. If you spot something wrong, <Link to="/contact">tell us</Link>.
          </p>
          <h2>Write for us</h2>
          <p>
            If you know a place well, we would like to read about it. <Link to="/write">Start a story</Link> and save it as a
            draft; nothing is published until you choose to publish it.
          </p>
        </div>
        <aside className={styles.aside} aria-label="The site in numbers">
          {metrics && metrics.totalPosts > 0 ? (
            <div>
              <h2>The site today</h2>
              <dl className={styles.facts}>
                <div><dt>Published stories</dt><dd>{formatCompact(metrics.totalPosts)}</dd></div>
                <div><dt>Writers</dt><dd>{formatCompact(metrics.totalAuthors)}</dd></div>
                <div><dt>Countries covered</dt><dd>{formatCompact(metrics.totalCountries)}</dd></div>
              </dl>
              <p>Counted live from the published archive.</p>
            </div>
          ) : null}
          <div>
            <h2>Get in touch</h2>
            <p>Questions, corrections or partnership ideas: use the <Link className="text-link" to="/contact">contact form</Link>.</p>
          </div>
        </aside>
      </div>
    </div>
  );
}
