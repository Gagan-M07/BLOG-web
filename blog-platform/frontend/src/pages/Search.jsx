/**
 * Search Page
 * Search and filter blog posts
 */

import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { usePost } from '../hooks/usePost';
import SearchBar from '../components/SearchBar/SearchBar';
import PostCard from '../components/PostCard/PostCard';
import PostSkeleton from '../components/PostSkeleton';
import styles from './Search.module.css';
import { fallbackTravelPosts } from '../data/travelFallbackData';

const PAGE_SIZE = 12;
const SEED_CATEGORIES = ['Adventure', 'Culture', 'Nature', 'Beach', 'Food', 'Luxury'];

export default function Search() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { searchPosts, getPosts, isLoading, error } = usePost();
  const [results, setResults] = useState([]);
  const [totalPages, setTotalPages] = useState(1);
  const [sortBy, setSortBy] = useState('relevance');
  const [viewMode, setViewMode] = useState('grid');

  const query = (searchParams.get('q') || '').trim();
  const selectedCategory = searchParams.get('category') || '';
  const selectedTags = searchParams.get('tags') || '';
  const selectedCountry = searchParams.get('country') || '';
  const selectedCity = searchParams.get('city') || '';
  const selectedTravelType = searchParams.get('travelType') || '';
  const page = Math.max(1, Number(searchParams.get('page') || 1));

  const quickSearches = ['Mountain sunrise', 'Island hopping', 'Street food trails', 'Weekend escapes'];

  const updateParams = (updates) => {
    const params = new URLSearchParams(searchParams);
    Object.entries(updates).forEach(([key, value]) => {
      if (!value || (key === 'page' && Number(value) <= 1)) {
        params.delete(key);
      } else {
        params.set(key, String(value));
      }
    });
    setSearchParams(params);
  };

  const handleSearch = (nextQuery) => {
    updateParams({ q: nextQuery.trim(), page: 1 });
  };

  const applyQuickSearch = (nextQuery) => {
    updateParams({ q: nextQuery, category: '', tags: '', country: '', city: '', travelType: '', page: 1 });
  };

  const goToPage = (nextPage) => {
    updateParams({ page: nextPage });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  useEffect(() => {
    const performSearch = async () => {
      const apiFilters = {
        category: selectedCategory,
        tags: selectedTags,
        country: selectedCountry,
        city: selectedCity,
        travelType: selectedTravelType
      };
      const data = query
        ? await searchPosts(query, page, PAGE_SIZE, apiFilters)
        : await getPosts(page, PAGE_SIZE, apiFilters);

      const hasApiPayload = data && Array.isArray(data.posts);
      if (hasApiPayload && (data.posts.length > 0 || query)) {
        setResults(data.posts);
        setTotalPages(data.pagination?.pages || 1);
        return;
      }

      const normalizedQuery = query.toLowerCase();
      const filteredFallback = normalizedQuery
        ? fallbackTravelPosts.filter((post) => {
            const haystack = [
              post.title,
              post.excerpt,
              post.category,
              post.destination?.country,
              post.destination?.city,
              post.travelType,
              ...(post.tags || [])
            ]
              .join(' ')
              .toLowerCase();
            return haystack.includes(normalizedQuery);
          })
        : fallbackTravelPosts;

      const start = (page - 1) * PAGE_SIZE;
      const paged = filteredFallback.slice(start, start + PAGE_SIZE);

      setResults(paged);
      setTotalPages(Math.max(1, Math.ceil(filteredFallback.length / PAGE_SIZE)));
    };

    performSearch();
  }, [query, page, selectedCategory, selectedTags, selectedCountry, selectedCity, selectedTravelType, searchPosts, getPosts]);

  const categories = useMemo(() => {
    const apiCategories = results
      .map((post) => post.category)
      .filter(Boolean)
      .map((category) => String(category));

    return ['All', ...new Set([...SEED_CATEGORIES, ...apiCategories])];
  }, [results]);

  const categoryOptions = useMemo(
    () => categories.map((category) => ({
      value: category === 'All' ? '' : category,
      label: category === 'All' ? 'All Categories' : category
    })),
    [categories]
  );

  const displayedResults = useMemo(() => {
    const normalizedCategory = selectedCategory.toLowerCase();
    const normalizedTags = selectedTags
      .split(',')
      .map((tag) => tag.trim().toLowerCase())
      .filter(Boolean);
    const normalizedCountry = selectedCountry.toLowerCase();
    const normalizedCity = selectedCity.toLowerCase();
    const normalizedTravelType = selectedTravelType.toLowerCase();
    let filtered = [...results];

    if (normalizedCategory) {
      filtered = filtered.filter((post) =>
        String(post.category || '').toLowerCase().includes(normalizedCategory)
      );
    }
    if (normalizedTags.length > 0) {
      filtered = filtered.filter((post) => {
        const postTags = Array.isArray(post.tags) ? post.tags.map((tag) => String(tag).toLowerCase()) : [];
        return normalizedTags.every((tag) => postTags.some((postTag) => postTag.includes(tag)));
      });
    }
    if (normalizedCountry) {
      filtered = filtered.filter((post) =>
        String(post.destination?.country || '').toLowerCase().includes(normalizedCountry)
      );
    }
    if (normalizedCity) {
      filtered = filtered.filter((post) =>
        String(post.destination?.city || '').toLowerCase().includes(normalizedCity)
      );
    }
    if (normalizedTravelType) {
      filtered = filtered.filter((post) =>
        String(post.travelType || '').toLowerCase().includes(normalizedTravelType)
      );
    }

    if (sortBy === 'newest') {
      filtered.sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
    } else if (sortBy === 'title') {
      filtered.sort((a, b) => String(a.title || '').localeCompare(String(b.title || '')));
    } else if (sortBy === 'popular') {
      filtered.sort((a, b) => Number(b.views || 0) - Number(a.views || 0));
    }

    return filtered;
  }, [results, selectedCategory, selectedTags, selectedCountry, selectedCity, selectedTravelType, sortBy]);

  const showingLabel = query
    ? `Showing ${displayedResults.length} result${displayedResults.length === 1 ? '' : 's'} for "${query}"`
    : `Showing ${displayedResults.length} latest travel stories`;

  return (
    <div className={styles.page}>
      <section className={styles.exploreHero}>
        <div className={styles.heroScrim}></div>
        <div className={styles.heroContent}>
          <p className={styles.heroKicker}>Explore</p>
          <h1 className={styles.heroTitle}>Find your next adventure story</h1>
          <p className={styles.heroSubtitle}>
            Search destinations, guides, and first-hand travel journals curated for modern explorers.
          </p>

          <div className={styles.quickSearchRow}>
            {quickSearches.map((term) => (
              <button
                key={term}
                className={styles.quickChip}
                onClick={() => applyQuickSearch(term)}
                type="button"
              >
                {term}
              </button>
            ))}
          </div>
        </div>
      </section>

      <div className={styles.contentWrap}>
        <SearchBar
          onSearch={handleSearch}
          showFilters={false}
          initialQuery={query}
          placeholder="Search destinations, stories, itineraries..."
          categoryOptions={categoryOptions}
        />

        <div className={styles.controlBar}>
          <div className={styles.categoryFilters}>
            {categories.map((category) => {
              const active = (category === 'All' && !selectedCategory) || category === selectedCategory;
              return (
                <button
                  key={category}
                  className={`${styles.categoryChip} ${active ? styles.activeCategory : ''}`}
                  onClick={() => updateParams({ category: category === 'All' ? '' : category, page: 1 })}
                  type="button"
                >
                  {category}
                </button>
              );
            })}
          </div>

          <div className={styles.viewControls}>
            <input
              value={selectedTags}
              onChange={(e) => updateParams({ tags: e.target.value, page: 1 })}
              placeholder="Tags (comma separated)"
              className={styles.sortSelect}
              style={{ minWidth: '170px' }}
            />
            <input
              value={selectedCountry}
              onChange={(e) => updateParams({ country: e.target.value, page: 1 })}
              placeholder="Country"
              className={styles.sortSelect}
              style={{ minWidth: '130px' }}
            />
            <input
              value={selectedCity}
              onChange={(e) => updateParams({ city: e.target.value, page: 1 })}
              placeholder="City"
              className={styles.sortSelect}
              style={{ minWidth: '130px' }}
            />
            <select
              className={styles.sortSelect}
              value={selectedTravelType}
              onChange={(e) => updateParams({ travelType: e.target.value, page: 1 })}
            >
              <option value="">All Types</option>
              <option value="guide">Guides</option>
              <option value="story">Stories</option>
              <option value="itinerary">Itineraries</option>
              <option value="tips">Tips</option>
              <option value="review">Reviews</option>
            </select>
            <select
              className={styles.sortSelect}
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
            >
              <option value="relevance">Sort: Relevance</option>
              <option value="newest">Sort: Newest</option>
              <option value="popular">Sort: Most Viewed</option>
              <option value="title">Sort: Title A-Z</option>
            </select>

            <div className={styles.viewToggle}>
              <button
                type="button"
                className={`${styles.viewBtn} ${viewMode === 'grid' ? styles.viewBtnActive : ''}`}
                onClick={() => setViewMode('grid')}
              >
                Grid
              </button>
              <button
                type="button"
                className={`${styles.viewBtn} ${viewMode === 'list' ? styles.viewBtnActive : ''}`}
                onClick={() => setViewMode('list')}
              >
                List
              </button>
            </div>
          </div>
        </div>

        <div className={styles.resultsHeader}>
          <h2 className={styles.sectionTitle}>{query ? `Results for "${query}"` : 'Discover New Stories'}</h2>
          <p className={styles.resultsMeta}>{showingLabel}</p>
        </div>

        {isLoading ? (
          <div className={`${styles.postsGrid}`}>
            {[...Array(12)].map((_, i) => <PostSkeleton key={i} />)}
          </div>
        ) : error ? (
          <div className={styles.error}>{error}</div>
        ) : displayedResults.length === 0 ? (
          <div className={styles.empty}>
            <p>No matches yet. Try another keyword or remove category filters.</p>
            <div className={styles.emptyActions}>
              <button type="button" className={styles.resetBtn} onClick={() => setSearchParams({})}>
                Reset Filters
              </button>
            </div>
          </div>
        ) : (
          <>
            <div className={`${styles.postsGrid} ${viewMode === 'list' ? styles.listView : ''}`}>
              {displayedResults.map((post) => (
                <PostCard
                  key={post._id}
                  slug={post.slug}
                  title={post.title}
                  description={post.excerpt}
                  author={post.author?.name || 'Travel Editorial Team'}
                  date={post.createdAt ? new Date(post.createdAt).toLocaleDateString() : 'Recently'}
                  coverImage={post.coverImage}
                  category={post.category}
                  readingTime={post.readingTime}
                  views={post.views}
                />
              ))}
            </div>

            <div className={styles.pagination}>
              <button
                onClick={() => goToPage(Math.max(1, page - 1))}
                disabled={page === 1}
                className={styles.pageBtn}
              >
                ← Previous
              </button>
              <span className={styles.pageInfo}>Page {page} of {totalPages}</span>
              <button
                onClick={() => goToPage(Math.min(totalPages, page + 1))}
                disabled={page === totalPages}
                className={styles.pageBtn}
              >
                Next →
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
