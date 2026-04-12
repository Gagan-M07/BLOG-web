/**
 * About Page
 */

import { Link } from 'react-router-dom';
import styles from './StoryConnect.module.css';

export default function About() {
  const focusAreas = [
    {
      icon: '🏔️',
      title: 'Adventure Trails',
      description: 'Multi-day treks, alpine routes, and practical planning for high-elevation journeys.'
    },
    {
      icon: '🍜',
      title: 'Culture & Food',
      description: 'Street food paths, neighborhood stories, and locally rooted travel perspectives.'
    },
    {
      icon: '🧭',
      title: 'Smart Itineraries',
      description: 'Well-paced travel plans balancing hidden gems, logistics, and authentic experiences.'
    },
    {
      icon: '📸',
      title: 'Visual Storytelling',
      description: 'Photo-first guides and narrative travel writing to inspire your next destination.'
    }
  ];

  const milestones = [
    'Curate destination stories from explorers around the world',
    'Publish practical guides with real budget and timing insights',
    'Build a trusted community for first-time and seasoned travelers'
  ];

  return (
    <div className={styles.page}>
      <section className={`${styles.hero} ${styles.storyHero}`}>
        <div className={styles.heroOverlay}></div>
        <div className={styles.heroContent}>
          <p className={styles.heroKicker}>Stories</p>
          <h1 className={styles.heroTitle}>Travel stories with purpose and depth</h1>
          <p className={styles.heroSubtitle}>
            Wander World is built for curious travelers who want authentic narratives, practical guidance,
            and thoughtfully curated routes.
          </p>
        </div>
      </section>

      <div className={styles.contentWrap}>
        <section className={styles.storyIntroPanel}>
          <div>
            <h2>Our Mission</h2>
            <p>
              We help travelers discover meaningful destinations through stories that combine inspiration,
              local context, and actionable planning tips.
            </p>
          </div>
          <div className={styles.statRow}>
            <div className={styles.statChip}><strong>250+</strong><span>Destinations</span></div>
            <div className={styles.statChip}><strong>5K+</strong><span>Stories Shared</span></div>
            <div className={styles.statChip}><strong>150+</strong><span>Countries Covered</span></div>
          </div>
        </section>

        <section className={styles.sectionBlock}>
          <h3 className={styles.sectionHeading}>What We Cover</h3>
          <div className={styles.focusGrid}>
            {focusAreas.map((item) => (
              <article key={item.title} className={styles.focusCard}>
                <div className={styles.focusIcon}>{item.icon}</div>
                <h4>{item.title}</h4>
                <p>{item.description}</p>
              </article>
            ))}
          </div>
        </section>

        <section className={styles.sectionBlock}>
          <h3 className={styles.sectionHeading}>How We Build Stories</h3>
          <ol className={styles.timelineList}>
            {milestones.map((point) => (
              <li key={point}>{point}</li>
            ))}
          </ol>
        </section>

        <section className={styles.storyCtaPanel}>
          <h3>Ready to explore with us?</h3>
          <p>Browse the latest stories or reach out and contribute your own travel perspective.</p>
          <div className={styles.ctaActions}>
            <Link to="/search" className={`${styles.btn} ${styles.primaryBtn}`}>
              Explore Stories
            </Link>
            <Link to="/contact" className={`${styles.btn} ${styles.secondaryBtn}`}>
              Become a Contributor
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}

