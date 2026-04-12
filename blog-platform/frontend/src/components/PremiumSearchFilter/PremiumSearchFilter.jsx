/**
 * Premium Search & Filter Component
 * Advanced search with destination, category, and tag filters
 */

import React, { useState, useCallback } from 'react';
import styles from './PremiumSearchFilter.module.css';

const PremiumSearchFilter = ({
  onSearch = () => {},
  onFiltersChange = () => {},
  onCategoryChange = () => {},
  onDestinationChange = () => {},
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [selectedDestination, setSelectedDestination] = useState('');
  const [showFilters, setShowFilters] = useState(false);

  const categories = [
    'All',
    'Adventure',
    'Beach',
    'Culture',
    'Food',
    'History',
    'Nature',
    'Urban',
  ];

  const destinations = [
    'All Destinations',
    'Southeast Asia',
    'Europe',
    'Americas',
    'Africa',
    'Asia-Pacific',
    'Middle East',
  ];

  const handleSearch = useCallback((query) => {
    setSearchQuery(query);
    onSearch(query);
    onFiltersChange({
      query,
      category: selectedCategory,
      destination: selectedDestination,
    });
  }, [onSearch, onFiltersChange, selectedCategory, selectedDestination]);

  const handleCategoryChange = useCallback((category) => {
    setSelectedCategory(category);
    onCategoryChange(category);
    onFiltersChange({
      query: searchQuery,
      category,
      destination: selectedDestination,
    });
  }, [onCategoryChange, onFiltersChange, searchQuery, selectedDestination]);

  const handleDestinationChange = useCallback((destination) => {
    setSelectedDestination(destination);
    onDestinationChange(destination);
    onFiltersChange({
      query: searchQuery,
      category: selectedCategory,
      destination,
    });
  }, [onDestinationChange, onFiltersChange, searchQuery, selectedCategory]);

  return (
    <div className={styles.searchFilterContainer}>
      {/* Search Bar */}
      <div className={styles.searchBar}>
        <div className={styles.searchInput}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="11" cy="11" r="8" />
            <path d="m21 21-4.35-4.35" />
          </svg>
          <input
            type="text"
            placeholder="Search stories, destinations, authors..."
            value={searchQuery}
            onChange={(e) => handleSearch(e.target.value)}
            className={styles.input}
          />
          {searchQuery && (
            <button 
              className={styles.clearBtn}
              onClick={() => handleSearch('')}
            >
              ✕
            </button>
          )}
        </div>

        {/* Filter Toggle */}
        <button 
          className={`${styles.filterToggle} ${showFilters ? styles.active : ''}`}
          onClick={() => setShowFilters(!showFilters)}
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <line x1="4" y1="6" x2="20" y2="6" />
            <line x1="4" y1="12" x2="20" y2="12" />
            <line x1="4" y1="18" x2="20" y2="18" />
          </svg>
          <span>Filters</span>
        </button>
      </div>

      {/* Filters Panel */}
      {showFilters && (
        <div className={styles.filterPanel}>
          {/* Categories */}
          <div className={styles.filterGroup}>
            <h4 className={styles.filterTitle}>Categories</h4>
            <div className={styles.filterOptions}>
              {categories.map((category) => (
                <button
                  key={category}
                  className={`${styles.filterOption} ${selectedCategory === category ? styles.active : ''}`}
                  onClick={() => handleCategoryChange(category)}
                >
                  {category}
                </button>
              ))}
            </div>
          </div>

          {/* Destinations */}
          <div className={styles.filterGroup}>
            <h4 className={styles.filterTitle}>Destinations</h4>
            <div className={styles.filterOptions}>
              {destinations.map((destination) => (
                <button
                  key={destination}
                  className={`${styles.filterOption} ${selectedDestination === destination ? styles.active : ''}`}
                  onClick={() => handleDestinationChange(destination)}
                >
                  {destination}
                </button>
              ))}
            </div>
          </div>

          {/* Additional Filters */}
          <div className={styles.filterGroup}>
            <h4 className={styles.filterTitle}>Sort By</h4>
            <select className={styles.filterSelect}>
              <option value="recent">Most Recent</option>
              <option value="popular">Most Popular</option>
              <option value="trending">Trending</option>
              <option value="oldest">Oldest First</option>
            </select>
          </div>

          {/* Clear Filters */}
          <button 
            className={styles.clearFiltersBtn}
            onClick={() => {
              setSelectedCategory('');
              setSelectedDestination('');
              setSearchQuery('');
              onFiltersChange({ query: '', category: '', destination: '' });
            }}
          >
            Clear All Filters
          </button>
        </div>
      )}
    </div>
  );
};

export default PremiumSearchFilter;
