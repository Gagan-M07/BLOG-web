/**
 * useTheme Hook
 * Custom hook for managing theme (dark mode)
 */

import { useState, useEffect } from 'react';

export const useTheme = () => {
  const [isDarkMode, setIsDarkMode] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  // Initialize theme from localStorage
  useEffect(() => {
    try {
      const savedTheme = localStorage.getItem('theme');
      const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
      const shouldBeDark = savedTheme ? savedTheme === 'dark' : prefersDark;

      setIsDarkMode(shouldBeDark);
      applyTheme(shouldBeDark);
    } catch (error) {
      console.error('Theme initialization error:', error);
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Apply theme to DOM
  const applyTheme = (dark) => {
    const html = document.documentElement;
    if (dark) {
      html.classList.add('dark');
    } else {
      html.classList.remove('dark');
    }
  };

  // Toggle theme
  const toggleTheme = () => {
    const newTheme = !isDarkMode;
    setIsDarkMode(newTheme);
    localStorage.setItem('theme', newTheme ? 'dark' : 'light');
    applyTheme(newTheme);
  };

  return {
    isDarkMode,
    isLoading,
    toggleTheme,
    setTheme: (dark) => {
      setIsDarkMode(dark);
      localStorage.setItem('theme', dark ? 'dark' : 'light');
      applyTheme(dark);
    }
  };
};
