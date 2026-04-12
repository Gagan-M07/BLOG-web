/**
 * Design System & Theme Tokens
 * Premium Travel Blog Design System
 */

export const designTokens = {
  // Color Palette
  colors: {
    // Primary
    primary: {
      dark: '#0f172a',      // Deep ocean blue
      DEFAULT: '#1e293b',   // Dark slate
      light: '#334155',
    },
    
    // Accent
    accent: {
      DEFAULT: '#f97316',   // Sunset orange
      light: '#fb923c',
      pale: '#fed7aa',
    },
    
    // Secondary
    secondary: {
      sand: '#f5f5dc',      // Sand beige
      skyLight: '#e0f2fe',
      skyDark: '#0284c7',
    },
    
    // Neutral
    neutral: {
      white: '#ffffff',
      offWhite: '#f8fafc',
      lightGray: '#e2e8f0',
      gray: '#94a3b8',
      darkGray: '#475569',
      veryDark: '#1a202c',
    },
    
    // Semantic
    success: '#10b981',
    warning: '#f59e0b',
    error: '#ef4444',
  },

  // Typography
  typography: {
    // Font families
    fonts: {
      serif: "'Playfair Display', 'Georgia', serif",
      sans: "'Inter', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', sans-serif",
      mono: "'Roboto Mono', 'Courier New', monospace",
    },

    // Font sizes
    sizes: {
      xs: '0.75rem',      // 12px
      sm: '0.875rem',     // 14px
      base: '1rem',       // 16px
      lg: '1.125rem',     // 18px
      xl: '1.25rem',      // 20px
      '2xl': '1.5rem',    // 24px
      '3xl': '1.875rem',  // 30px
      '4xl': '2.25rem',   // 36px
      '5xl': '3rem',      // 48px
      '6xl': '3.75rem',   // 60px
      '7xl': '4.5rem',    // 72px
    },

    // Font weights
    weights: {
      light: 300,
      normal: 400,
      medium: 500,
      semibold: 600,
      bold: 700,
      extrabold: 800,
    },

    // Line heights
    lineHeights: {
      tight: 1.2,
      snug: 1.375,
      normal: 1.5,
      relaxed: 1.625,
      loose: 2,
      reading: 1.8,  // For body text
    },

    // Letter spacing
    letterSpacing: {
      tightest: '-0.05em',
      tight: '-0.02em',
      normal: '0em',
      wide: '0.025em',
      wider: '0.05em',
      widest: '0.1em',
    },
  },

  // Spacing
  spacing: {
    xs: '0.5rem',       // 8px
    sm: '1rem',         // 16px
    md: '1.5rem',       // 24px
    lg: '2rem',         // 32px
    xl: '3rem',         // 48px
    '2xl': '4rem',      // 64px
    '3xl': '5rem',      // 80px
    '4xl': '6rem',      // 96px
    '5xl': '8rem',      // 128px
    '6xl': '10rem',     // 160px
  },

  // Border radius
  radius: {
    sm: '0.375rem',     // 6px
    md: '0.75rem',      // 12px
    lg: '1rem',         // 16px
    xl: '1.5rem',       // 24px
    '2xl': '2rem',      // 32px
    full: '9999px',
  },

  // Shadows
  shadows: {
    sm: '0 1px 2px 0 rgba(0, 0, 0, 0.05)',
    md: '0 4px 6px -1px rgba(0, 0, 0, 0.1)',
    lg: '0 10px 15px -3px rgba(0, 0, 0, 0.1)',
    xl: '0 20px 25px -5px rgba(0, 0, 0, 0.1)',
    '2xl': '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
    luxe: '0 20px 40px rgba(0, 0, 0, 0.15)',
    subtle: '0 2px 8px rgba(0, 0, 0, 0.08)',
  },

  // Transitions
  transitions: {
    fast: 'all 0.15s ease-in-out',
    normal: 'all 0.3s ease-in-out',
    slow: 'all 0.5s ease-in-out',
    smooth: 'all 0.4s cubic-bezier(0.4, 0, 0.2, 1)',
  },

  // Breakpoints
  breakpoints: {
    xs: '320px',
    sm: '640px',
    md: '768px',
    lg: '1024px',
    xl: '1280px',
    '2xl': '1536px',
  },

  // Z-index
  zIndex: {
    hide: '-1',
    base: '0',
    dropdown: '1000',
    sticky: '1020',
    fixed: '1030',
    modal: '1040',
    popover: '1050',
    tooltip: '1060',
  },

  // Layout
  layout: {
    maxWidth: '1200px',
    contentWidth: '700px',  // For blog content
    containerPadding: '2rem',
    gapLarge: '6rem',       // 96px
    gapMedium: '4rem',      // 64px
    gapSmall: '2rem',       // 32px
  },

  // Gradients
  gradients: {
    heroOverlay: 'linear-gradient(135deg, rgba(15, 23, 42, 0.7), rgba(249, 115, 22, 0.3))',
    skylight: 'linear-gradient(180deg, #e0f2fe 0%, #ffffff 100%)',
    sunset: 'linear-gradient(135deg, #f97316, #fb923c)',
    darkOverlay: 'linear-gradient(135deg, rgba(15, 23, 42, 0.95), rgba(30, 41, 59, 0.9))',
  },
};

export default designTokens;
