import { Link } from 'react-router-dom';
import Seo from '../components/Seo';
import SmartImage from '../components/SmartImage';
import { EmptyState, ErrorState, PageLoader } from '../components/States';
import { useApi } from '../hooks/useApi';
import { titleCase } from '../utils/format';
import styles from './Destinations.module.css';

export default function Destinations() {
  const { data, error, loading, reload } = useApi('/search/destinations');
  const places = data?.destinations || [];

  return (
    <div className="container-wide">
      <Seo title="Destinations" description="Every country our writers have covered, with the cities and routes inside each." />
      <header className={styles.header}>
        <p className="kicker">Destinations</p>
        <h1 className="page-title">Where the stories are</h1>
        <p className="lede">Countries are listed by how much we have written about them. Each one opens every guide, itinerary and story filed there.</p>
      </header>

      {loading ? <PageLoader /> : error ? <ErrorState error={error} onRetry={reload} /> : places.length === 0 ? (
        <EmptyState title="No destinations yet">Destinations appear here as soon as stories name a country.</EmptyState>
      ) : (
        <ul className={styles.grid}>
          {places.map((place) => (
            <li key={place.country}>
              <Link to={`/search?country=${encodeURIComponent(place.country)}`} className={styles.card}>
                <SmartImage src={place.coverImage} alt="" ratio="4 / 3" sizes="(min-width: 64rem) 25vw, 50vw" />
                <span className={styles.name}>{titleCase(place.country)}</span>
                <span className={styles.meta}>
                  {place.count} {place.count === 1 ? 'story' : 'stories'}
                  {place.cities.length ? ` · ${place.cities.slice(0, 4).map(titleCase).join(', ')}` : ''}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
