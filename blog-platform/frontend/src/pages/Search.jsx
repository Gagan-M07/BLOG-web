/**
 * Explore / search. All filters live in the URL, so results can be shared,
 * bookmarked and restored with the back button. Typing is debounced and stale
 * requests are cancelled by useApi.
 */

import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import Seo from '../components/Seo';
import StoryCard from '../components/StoryCard';
import Pagination from '../components/Pagination';
import { CardSkeletons, EmptyState, ErrorState } from '../components/States';
import { useApi } from '../hooks/useApi';
import { useDebouncedValue } from '../hooks/useDebouncedValue';
import { TRAVEL_TYPES, titleCase, travelTypeLabel } from '../utils/format';
import styles from './Search.module.css';

const PAGE_SIZE = 12;
const SORTS = [
  { value: '', label: 'Most relevant' },
  { value: 'newest', label: 'Newest first' },
  { value: 'popular', label: 'Most read' },
  { value: 'oldest', label: 'Oldest first' }
];

export default function Search() {
  const [params, setParams] = useSearchParams();
  const q = params.get('q') || '';
  const type = params.get('type') || '';
  const category = params.get('category') || '';
  const country = params.get('country') || '';
  const tags = params.get('tags') || '';
  const sort = params.get('sort') || '';
  const page = Math.max(1, Number(params.get('page')) || 1);

  const [draft, setDraft] = useState(q);
  const debounced = useDebouncedValue(draft.trim(), 400);

  useEffect(() => setDraft(q), [q]);

  const update = (changes, { resetPage = true } = {}) => {
    const next = new URLSearchParams(params);
    Object.entries(changes).forEach(([key, value]) => {
      if (value) next.set(key, value);
      else next.delete(key);
    });
    if (resetPage) next.delete('page');
    setParams(next, { replace: 'q' in changes });
  };

  useEffect(() => {
    if (debounced !== q && (debounced.length === 0 || debounced.length >= 2)) update({ q: debounced });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debounced]);

  const apiParams = useMemo(() => {
    const base = { page, limit: PAGE_SIZE };
    if (type) base.travelType = type;
    if (category) base.category = category;
    if (country) base.country = country;
    if (tags) base.tags = tags;
    if (sort) base.sort = sort;
    else if (!q) base.sort = 'newest';
    if (q) base.q = q;
    return base;
  }, [page, type, category, country, tags, sort, q]);

  const results = useApi(q ? '/search' : '/posts', { params: apiParams });
  const categories = useApi('/search/categories');
  const destinations = useApi('/search/destinations');

  const posts = results.data?.posts || [];
  const total = results.data?.pagination?.total ?? 0;
  const pages = results.data?.pagination?.pages ?? 1;
  const activeFilters = [type && travelTypeLabel(type), category && titleCase(category), country && titleCase(country), tags && `#${tags}`].filter(Boolean);

  const heading = q ? `Results for “${q}”` : type ? `${travelTypeLabel(type)}s` : country ? titleCase(country) : category ? titleCase(category) : 'All stories';

  return (
    <div className="container-wide">
      <Seo title={heading} description="Search travel guides, itineraries and stories by destination, interest and format." noindex={Boolean(q)} />

      <header className={styles.header}>
        <p className="kicker">Explore</p>
        <h1 className="page-title">{heading}</h1>
        <form
          role="search"
          className={styles.searchForm}
          onSubmit={(event) => {
            event.preventDefault();
            update({ q: draft.trim() });
          }}
        >
          <label htmlFor="search-input" className="visually-hidden">Search stories</label>
          <input
            id="search-input"
            type="search"
            className={styles.searchInput}
            placeholder="Search a place, a route or an idea"
            value={draft}
            maxLength={120}
            onChange={(event) => setDraft(event.target.value)}
            autoComplete="off"
          />
          <button type="submit" className="btn">Search</button>
        </form>
      </header>

      <div className={styles.layout}>
        <aside className={styles.filters} aria-label="Filters">
          <fieldset className={styles.fieldset}>
            <legend className="kicker">Format</legend>
            <div className={styles.options}>
              {[{ value: '', label: 'Everything' }, ...TRAVEL_TYPES].map((option) => (
                <label key={option.value || 'all'} className={styles.option}>
                  <input type="radio" name="type" value={option.value} checked={type === option.value} onChange={() => update({ type: option.value })} />
                  <span>{option.label}</span>
                </label>
              ))}
            </div>
          </fieldset>

          <div className="field">
            <label htmlFor="filter-country" className="kicker">Destination</label>
            <select id="filter-country" value={country} onChange={(e) => update({ country: e.target.value })}>
              <option value="">Anywhere</option>
              {(destinations.data?.destinations || []).map((d) => (
                <option key={d.country} value={d.country}>{titleCase(d.country)} ({d.count})</option>
              ))}
            </select>
          </div>

          <div className="field">
            <label htmlFor="filter-category" className="kicker">Interest</label>
            <select id="filter-category" value={category} onChange={(e) => update({ category: e.target.value })}>
              <option value="">Any interest</option>
              {(categories.data?.counts || []).map((c) => (
                <option key={c.name} value={c.name}>{titleCase(c.name)} ({c.count})</option>
              ))}
            </select>
          </div>

          {activeFilters.length ? (
            <button type="button" className="btn btn-ghost btn-small" onClick={() => setParams(q ? { q } : {})}>
              Clear filters
            </button>
          ) : null}
        </aside>

        <section className={styles.results} aria-labelledby="results-count">
          <div className={styles.resultsBar}>
            <p id="results-count" className={styles.count} aria-live="polite">
              {results.loading ? 'Searching…' : `${total} ${total === 1 ? 'story' : 'stories'}`}
              {activeFilters.length ? <span className={styles.active}> · {activeFilters.join(' · ')}</span> : null}
            </p>
            <div className={styles.sort}>
              <label htmlFor="sort" className="visually-hidden">Sort results</label>
              <select id="sort" className="input" value={sort} onChange={(e) => update({ sort: e.target.value })}>
                {SORTS.filter((s) => q || s.value).map((s) => (
                  <option key={s.value} value={s.value}>{s.label}</option>
                ))}
              </select>
            </div>
          </div>

          {results.loading && posts.length === 0 ? (
            <CardSkeletons count={6} />
          ) : results.error ? (
            <ErrorState error={results.error} onRetry={results.reload} title="Search is unavailable" />
          ) : posts.length === 0 ? (
            <EmptyState
              title="No stories match"
              action={<button type="button" className="btn btn-secondary" onClick={() => setParams({})}>Start over</button>}
            >
              Try a broader word, a country name, or remove a filter.
            </EmptyState>
          ) : (
            <>
              <div className={styles.grid} aria-busy={results.loading}>
                {posts.map((post) => <StoryCard key={post._id} post={post} headingLevel={2} />)}
              </div>
              <Pagination
                page={page}
                pages={pages}
                onChange={(next) => {
                  update({ page: next > 1 ? String(next) : '' }, { resetPage: false });
                  window.scrollTo({ top: 0 });
                }}
              />
            </>
          )}
        </section>
      </div>
    </div>
  );
}
