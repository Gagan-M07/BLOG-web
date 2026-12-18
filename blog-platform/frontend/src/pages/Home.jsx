import { Link } from 'react-router-dom';
import Seo from '../components/Seo';
import StoryCard from '../components/StoryCard';
import SmartImage from '../components/SmartImage';
import NewsletterForm from '../components/NewsletterForm';
import { CardSkeletons, ErrorState } from '../components/States';
import { useApi } from '../hooks/useApi';
import { useAuth } from '../hooks/useAuth';
import { titleCase } from '../utils/format';
import { SITE_NAME, absoluteUrl } from '../utils/seo';
import styles from './Home.module.css';

const LATEST_PARAMS = { limit: 10, sort: 'newest' };
const ITINERARY_PARAMS = { limit: 4, travelType: 'itinerary' };

export default function Home() {
  const { isAuthenticated } = useAuth();
  const latest = useApi('/posts', { params: LATEST_PARAMS });
  const itineraries = useApi('/posts', { params: ITINERARY_PARAMS });
  const destinations = useApi('/search/destinations');
  const categories = useApi('/search/categories');

  const posts = latest.data?.posts || [];
  const [lead, second, third, ...rest] = posts;
  const leadIds = new Set(posts.slice(0, 3).map((p) => p._id));
  const itineraryPosts = (itineraries.data?.posts || []).filter((p) => !leadIds.has(p._id)).slice(0, 3);
  const places = destinations.data?.destinations || [];
  const topics = categories.data?.counts || [];

  return (
    <>
      <Seo
        description="Slow destination guides, honest itineraries and field notes from independent travel writers."
        structuredData={{ '@context': 'https://schema.org', '@type': 'WebSite', name: SITE_NAME, url: absoluteUrl('/'), potentialAction: { '@type': 'SearchAction', target: `${absoluteUrl('/search')}?q={query}`, 'query-input': 'required name=query' } }}
      />

      <h1 className="visually-hidden">Wander World: independent travel writing</h1>

      {/* Lead */}
      <section className={`container-wide ${styles.opening}`} aria-label="Featured story">
        {latest.loading ? (
          <div className={styles.leadSkeleton}>
            <div className="skeleton" style={{ aspectRatio: '4 / 3' }} />
            <div style={{ display: 'grid', gap: '1rem', alignContent: 'end' }}>
              <div className="skeleton" style={{ height: '1rem', width: '30%' }} />
              <div className="skeleton" style={{ height: '3rem' }} />
              <div className="skeleton" style={{ height: '1rem', width: '80%' }} />
            </div>
          </div>
        ) : latest.error ? (
          <ErrorState error={latest.error} onRetry={latest.reload} title="Stories could not be loaded" />
        ) : !lead ? (
          <div className={styles.welcome}>
            <p className="kicker">A new travel publication</p>
            <p className={styles.welcomeTitle}>The first stories are being written.</p>
            <p className="lede">Wander World publishes slow guides and honest itineraries from writers who have actually been there.</p>
            <div className={styles.welcomeActions}>
              <Link to={isAuthenticated ? '/write' : '/auth/register'} className="btn">Write the first story</Link>
              <Link to="/about" className="btn btn-secondary">About the publication</Link>
            </div>
          </div>
        ) : (
          <StoryCard post={lead} variant="lead" headingLevel={2} priority />
        )}
      </section>

      {/* Latest */}
      {posts.length > 1 ? (
        <section className="container-wide section" aria-labelledby="latest-heading" style={{ paddingTop: 'var(--space-7)' }}>
          <div className="section-head">
            <h2 id="latest-heading">Latest stories</h2>
            <Link to="/search?sort=newest" className="text-link">All stories</Link>
          </div>
          <div className={styles.latest}>
            <div className={styles.latestPair}>
              {[second, third].filter(Boolean).map((post) => (
                <StoryCard key={post._id} post={post} />
              ))}
            </div>
            {rest.length > 0 ? (
              <ol className={styles.latestList}>
                {rest.slice(0, 5).map((post) => (
                  <li key={post._id}>
                    <StoryCard post={post} variant="row" showExcerpt={false} />
                  </li>
                ))}
              </ol>
            ) : null}
          </div>
        </section>
      ) : null}

      {/* Destinations */}
      {places.length > 0 ? (
        <section className={styles.destinations} aria-labelledby="destinations-heading">
          <div className="container-wide section">
            <div className="section-head">
              <h2 id="destinations-heading">Where we have been</h2>
              <Link to="/destinations" className="text-link">Every destination</Link>
            </div>
            <div className={styles.placeGrid}>
              {places.slice(0, 3).map((place, index) => (
                <Link key={place.country} to={`/search?country=${encodeURIComponent(place.country)}`} className={`${styles.place} ${index === 0 ? styles.placeLarge : ''}`}>
                  <SmartImage src={place.coverImage} alt="" ratio={index === 0 ? '4 / 5' : '3 / 2'} sizes="(min-width: 64rem) 33vw, 100vw" />
                  <span className={styles.placeName}>{titleCase(place.country)}</span>
                  <span className={styles.placeMeta}>{place.count} {place.count === 1 ? 'story' : 'stories'}{place.cities.length ? ` · ${place.cities.slice(0, 3).map(titleCase).join(', ')}` : ''}</span>
                </Link>
              ))}
            </div>
            {places.length > 3 ? (
              <ul className={styles.placeIndex}>
                {places.slice(3, 15).map((place) => (
                  <li key={place.country}>
                    <Link to={`/search?country=${encodeURIComponent(place.country)}`}>{titleCase(place.country)}</Link>
                    <span>{place.count}</span>
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
        </section>
      ) : null}

      {/* Itineraries */}
      {itineraryPosts.length > 0 ? (
        <section className="container-wide section" aria-labelledby="itinerary-heading">
          <div className="section-head">
            <h2 id="itinerary-heading">Day-by-day itineraries</h2>
            <Link to="/search?type=itinerary" className="text-link">All itineraries</Link>
          </div>
          <div className={styles.threeUp}>
            {itineraryPosts.map((post) => <StoryCard key={post._id} post={post} />)}
          </div>
        </section>
      ) : itineraries.loading ? (
        <section className="container-wide section"><CardSkeletons count={3} /></section>
      ) : null}

      {/* Topics */}
      {topics.length > 0 ? (
        <section className="container-wide section" aria-labelledby="topics-heading">
          <div className={styles.topics}>
            <div>
              <h2 id="topics-heading" className={styles.topicsTitle}>Read by interest</h2>
              <p className={styles.topicsIntro}>Every story is filed under the kind of journey it describes.</p>
            </div>
            <ul className={styles.topicList}>
              {topics.slice(0, 8).map((topic) => (
                <li key={topic.name}>
                  <Link to={`/search?category=${encodeURIComponent(topic.name)}`}>
                    <span>{titleCase(topic.name)}</span>
                    <span className={styles.count}>{topic.count}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>
      ) : null}

      {/* Newsletter */}
      <section className="container-wide" aria-labelledby="newsletter-heading">
        <div className={styles.newsletter}>
          <div>
            <p className="kicker">The letter</p>
            <h2 id="newsletter-heading" className={styles.newsletterTitle}>New routes, sent when they are ready.</h2>
          </div>
          <NewsletterForm />
        </div>
      </section>

    </>
  );
}
