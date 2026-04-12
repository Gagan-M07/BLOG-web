/**
 * SearchBar Component
 * Provides search functionality with filters
 */

import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import styles from './SearchBar.module.css';

const defaultCategoryOptions = [
  { value: '', label: 'All Categories' },
  { value: 'web', label: 'Web Development' },
  { value: 'nodejs', label: 'Node.js' },
  { value: 'react', label: 'React' },
  { value: 'database', label: 'Database' },
  { value: 'devops', label: 'DevOps' }
];

const SearchBar = ({
  onSearch,
  showFilters = true,
  initialQuery = '',
  placeholder = 'Search posts...',
  categoryOptions = defaultCategoryOptions
}) => {
  const navigate = useNavigate();
  const [query, setQuery] = useState(initialQuery || '');
  const [category, setCategory] = useState('');
  const [showAdvanced, setShowAdvanced] = useState(false);

  const handleSearch = (e) => {
    e.preventDefault();
    if (query.trim()) {
      if (onSearch) {
        onSearch(query, category);
      } else {
        navigate(`/search?q=${encodeURIComponent(query)}${category ? `&category=${category}` : ''}`);
      }
    }
  };

  return (
    <div className={styles.container}>
      <form onSubmit={handleSearch} className={styles.form}>
        <div className={styles.inputGroup}>
          <input
            type="text"
            placeholder={placeholder}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className={styles.input}
          />
          <button type="submit" className={styles.submitBtn} aria-label="Search">
            🔍
          </button>
        </div>

        {showFilters && (
          <>
            <button
              type="button"
              onClick={() => setShowAdvanced(!showAdvanced)}
              className={styles.filterToggle}
            >
              {showAdvanced ? '✕ Hide Filters' : '⚙ Filters'}
            </button>

            {showAdvanced && (
              <div className={styles.advanced}>
                <div className={styles.filterGroup}>
                  <label htmlFor="category">Category</label>
                  <select
                    id="category"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className={styles.select}
                  >
                    {categoryOptions.map((option) => (
                      <option key={option.value || 'all'} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            )}
          </>
        )}
      </form>
    </div>
  );
};

export default SearchBar;
