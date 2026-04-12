# Premium CSS Reference Guide

## 🎨 Complete CSS Architecture

This guide explains the CSS structure, variables, and patterns used in the premium travel blog design system.

---

## 📋 CSS Variables (Custom Properties)

### Location
`src/styles/globalStyles.css` - CSS variables defined in `:root`

### Color Variables

```css
/* Primary Colors */
--color-primary-dark: #0f172a;    /* deepest blue */
--color-primary: #1e293b;         /* standard dark */
--color-primary-light: #334155;   /* lighter variant */

/* Accent Colors */
--color-accent: #f97316;          /* sunset orange */
--color-accent-light: #fb923c;    /* lighter orange */
--color-accent-pale: #fed7aa;     /* palest orange */

/* Secondary Colors */
--color-sand: #f5f5dc;            /* sand beige */
--color-sky-light: #e0f2fe;       /* light sky blue */
--color-sky-dark: #0284c7;        /* dark sky blue */

/* Neutral Colors */
--color-white: #ffffff;
--color-off-white: #f8fafc;
--color-light-gray: #e2e8f0;
--color-gray: #94a3b8;
--color-dark-gray: #475569;
```

### Typography Variables

```css
/* Font Families */
--font-serif: 'Playfair Display', 'Georgia', serif;
--font-sans: 'Inter', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', sans-serif;
--font-mono: 'Roboto Mono', 'Courier New', monospace;

/* Font Sizes (px values) */
--text-xs: 0.75rem;      /* 12px */
--text-sm: 0.875rem;     /* 14px */
--text-base: 1rem;       /* 16px */
--text-lg: 1.125rem;     /* 18px */
--text-xl: 1.25rem;      /* 20px */
--text-2xl: 1.5rem;      /* 24px */
--text-3xl: 1.875rem;    /* 30px */
--text-4xl: 2.25rem;     /* 36px */
--text-5xl: 3rem;        /* 48px */
--text-6xl: 3.75rem;     /* 60px */
```

### Spacing Variables

```css
--spacing-xs: 0.5rem;    /* 8px */
--spacing-sm: 1rem;      /* 16px */
--spacing-md: 1.5rem;    /* 24px */
--spacing-lg: 2rem;      /* 32px */
--spacing-xl: 3rem;      /* 48px */
--spacing-2xl: 4rem;     /* 64px */
--spacing-3xl: 5rem;     /* 80px */
--spacing-4xl: 6rem;     /* 96px */
```

### Shadow Variables

```css
--shadow-sm: 0 1px 2px 0 rgba(0, 0, 0, 0.05);
--shadow-md: 0 4px 6px -1px rgba(0, 0, 0, 0.1);
--shadow-lg: 0 10px 15px -3px rgba(0, 0, 0, 0.1);
--shadow-xl: 0 20px 25px -5px rgba(0, 0, 0, 0.1);
--shadow-2xl: 0 25px 50px -12px rgba(0, 0, 0, 0.25);
--shadow-luxe: 0 20px 40px rgba(0, 0, 0, 0.15);
--shadow-subtle: 0 2px 8px rgba(0, 0, 0, 0.08);
```

### Transition Variables

```css
--transition-fast: all 0.15s ease-in-out;
--transition-normal: all 0.3s ease-in-out;
--transition-smooth: all 0.4s cubic-bezier(0.4, 0, 0.2, 1);
```

### Border Radius Variables

```css
--radius-sm: 0.375rem;   /* 6px */
--radius-md: 0.75rem;    /* 12px */
--radius-lg: 1rem;       /* 16px */
--radius-xl: 1.5rem;     /* 24px */
```

---

## 🎯 CSS Class Patterns

### Container Pattern

```css
.container {
  max-width: 1200px;
  margin: 0 auto;
  padding: 0 var(--spacing-lg);
}

@media (max-width: 768px) {
  .container {
    padding: 0 var(--spacing-md);
  }
}
```

### Card Pattern

```css
.card {
  background: var(--bg-primary);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-md);
  border: 1px solid rgba(0, 0, 0, 0.05);
  transition: var(--transition-smooth);
}

.card:hover {
  box-shadow: var(--shadow-xl);
  transform: translateY(-4px);
}
```

### Button Pattern

```css
.btn {
  padding: 0.75rem 1.5rem;
  border: none;
  border-radius: var(--radius-md);
  font-weight: 600;
  cursor: pointer;
  transition: var(--transition-normal);
}

.btn-primary {
  background: linear-gradient(135deg, var(--color-accent), var(--color-accent-light));
  color: white;
  box-shadow: 0 4px 12px rgba(249, 115, 22, 0.3);
}

.btn-primary:hover {
  transform: translateY(-2px);
  box-shadow: 0 8px 20px rgba(249, 115, 22, 0.4);
}
```

### Text Pattern

```css
h1 {
  font-family: var(--font-serif);
  font-size: clamp(2.25rem, 8vw, 4.5rem);
  font-weight: 800;
  line-height: 1.2;
  letter-spacing: -0.02em;
}

p {
  font-family: var(--font-sans);
  font-size: var(--text-base);
  line-height: 1.8;
  color: var(--text-secondary);
}
```

---

## 🌙 Dark Mode Implementation

### How It Works

The system uses `data-theme` attribute on the `<html>` element:

```html
<!-- Light mode (default) -->
<html data-theme="light">

<!-- Dark mode -->
<html data-theme="dark">
```

### CSS Selector Pattern

```css
/* Light mode (default) */
:root {
  --bg-primary: var(--color-white);
  --text-primary: var(--color-primary-dark);
}

/* Dark mode */
[data-theme='dark'] {
  --bg-primary: var(--color-primary-dark);
  --text-primary: #e2e8f0;
}

/* Component specific styles */
.component {
  background: var(--bg-primary);
  color: var(--text-primary);
  transition: background-color 0.3s, color 0.3s;
}
```

### JavaScript Implementation

```javascript
// Toggle theme
function toggleTheme() {
  const current = document.documentElement.getAttribute('data-theme');
  const newTheme = current === 'dark' ? 'light' : 'dark';
  document.documentElement.setAttribute('data-theme', newTheme);
  localStorage.setItem('theme', newTheme);
}

// Load saved theme on init
function initTheme() {
  const saved = localStorage.getItem('theme');
  const preferred = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  const theme = saved || preferred;
  document.documentElement.setAttribute('data-theme', theme);
}

// Run on load
initTheme();
```

---

## 🎬 Animation Patterns

### Animation States

```css
/* Enter animation */
@keyframes fadeInUp {
  from {
    opacity: 0;
    transform: translateY(30px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

/* Apply animation */
.element {
  animation: fadeInUp 0.8s ease-out;
}

/* Stagger effect */
.element:nth-child(1) { animation-delay: 0.1s; }
.element:nth-child(2) { animation-delay: 0.2s; }
.element:nth-child(3) { animation-delay: 0.3s; }
```

### Hover Animations

```css
.interactive {
  transition: var(--transition-smooth);
}

.interactive:hover {
  transform: translateY(-4px);
  box-shadow: var(--shadow-xl);
}

.interactive:active {
  transform: translateY(-1px);
  box-shadow: var(--shadow-md);
}
```

### Scroll Animations

```css
/* Use with Intersection Observer */
.fade-in-scroll {
  opacity: 0;
  transform: translateY(20px);
  transition: all 0.6s ease-out;
}

.fade-in-scroll.visible {
  opacity: 1;
  transform: translateY(0);
}
```

---

## 📱 Responsive Design Patterns

### Mobile-First Approach

```css
/* Base (mobile) styles */
.component {
  padding: var(--spacing-md);
  font-size: var(--text-base);
  column-count: 1;
}

/* Tablet and up */
@media (min-width: 768px) {
  .component {
    padding: var(--spacing-lg);
    font-size: var(--text-lg);
    column-count: 2;
  }
}

/* Desktop and up */
@media (min-width: 1024px) {
  .component {
    padding: var(--spacing-xl);
    column-count: 3;
  }
}
```

### Fluid Sizing with clamp()

```css
/* Fluid font size */
h1 {
  font-size: clamp(1.5rem, 8vw, 4.5rem);
  /* min: 1.5rem, preferred: 8% of viewport width, max: 4.5rem */
}

/* Fluid spacing */
.section {
  padding: clamp(2rem, 10vw, 6rem);
}
```

### Grid Layouts

```css
/* Auto-fit grid */
.grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(350px, 1fr));
  gap: var(--spacing-lg);
}

/* Responsive grid */
.grid-responsive {
  display: grid;
  grid-template-columns: 1fr;
  gap: var(--spacing-md);
}

@media (min-width: 768px) {
  .grid-responsive {
    grid-template-columns: repeat(2, 1fr);
    gap: var(--spacing-lg);
  }
}

@media (min-width: 1024px) {
  .grid-responsive {
    grid-template-columns: repeat(3, 1fr);
  }
}
```

---

## ♿ Accessibility Patterns

### Focus Styles

```css
button:focus-visible,
a:focus-visible,
input:focus-visible {
  outline: 2px solid var(--color-accent);
  outline-offset: 2px;
}
```

### Reduced Motion

```css
@media (prefers-reduced-motion: reduce) {
  *,
  *::before,
  *::after {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
  }
}
```

### Semantic Typography

```css
/* Proper heading hierarchy */
h1 { font-size: var(--text-6xl); }
h2 { font-size: var(--text-4xl); }
h3 { font-size: var(--text-3xl); }

/* Strong contrast */
body {
  color: var(--text-primary);
  background: var(--bg-primary);
  /* Ensures WCAG AA compliance */
}
```

### Skip Link Pattern

```css
.skip-link {
  position: absolute;
  top: -40px;
  left: 0;
  background: var(--color-accent);
  padding: 0.5rem 1rem;
  text-decoration: none;
  z-index: 100;
}

.skip-link:focus {
  top: 0;
}
```

---

## 🔧 Reusable Utility Classes

### Text Utilities

```css
.text-center { text-align: center; }
.text-left { text-align: left; }
.text-right { text-align: right; }

.font-serif { font-family: var(--font-serif); }
.font-sans { font-family: var(--font-sans); }
.font-mono { font-family: var(--font-mono); }

.font-light { font-weight: 300; }
.font-normal { font-weight: 400; }
.font-bold { font-weight: 700; }

.text-muted { color: var(--text-secondary); }
.text-accent { color: var(--color-accent); }
```

### Spacing Utilities

```css
.p-sm { padding: var(--spacing-sm); }
.p-md { padding: var(--spacing-md); }
.p-lg { padding: var(--spacing-lg); }

.m-sm { margin: var(--spacing-sm); }
.m-md { margin: var(--spacing-md); }
.m-lg { margin: var(--spacing-lg); }

.gap-sm { gap: var(--spacing-sm); }
.gap-md { gap: var(--spacing-md); }
.gap-lg { gap: var(--spacing-lg); }
```

### Flex Utilities

```css
.flex { display: flex; }
.flex-col { flex-direction: column; }
.items-center { align-items: center; }
.justify-center { justify-content: center; }
.gap-lg { gap: var(--spacing-lg); }
```

---

## 🎨 Gradient Patterns

### Linear Gradients

```css
/* Horizontal sunset */
.gradient-sunset {
  background: linear-gradient(90deg, var(--color-accent), var(--color-accent-light));
}

/* Diagonal accent */
.gradient-diagonal {
  background: linear-gradient(135deg, var(--color-accent), #764ba2);
}

/* Text gradient */
.gradient-text {
  background: linear-gradient(135deg, var(--color-accent), var(--color-accent-light));
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
}
```

### Radial Gradients

```css
/* Spotlight effect */
.gradient-radial {
  background: radial-gradient(circle at 30% 30%, rgba(249, 115, 22, 0.3), transparent);
}
```

---

## 🔍 Performance Optimization Patterns

### GPU Acceleration

```css
/* Use transform instead of position */
.animate-slide {
  /* ❌ Bad - causes reflow */
  animation: slide 1s;
}

@keyframes slide {
  from { left: 0; }
  to { left: 100px; }
}

/* ✅ Good - hardware accelerated */
.animate-slide {
  animation: slide 1s;
}

@keyframes slide {
  from { transform: translateX(0); }
  to { transform: translateX(100px); }
}
```

### Lazy Loading Patterns

```css
/* Smooth fade for lazy-loaded images */
img[loading="lazy"] {
  opacity: 0;
  transition: opacity 0.3s ease-out;
}

img[loading="lazy"][src] {
  opacity: 1;
}
```

---

## 📋 Checklist for New Components

When creating new components, ensure:

- [ ] Use CSS Modules for scoping
- [ ] Import design tokens from globalStyles.css
- [ ] Use CSS variables for colors, spacing, etc.
- [ ] Add responsive breakpoints
- [ ] Test dark mode
- [ ] Add hover/active states
- [ ] Include focus-visible styles
- [ ] Test with prefers-reduced-motion
- [ ] Verify image lazy loading
- [ ] Check mobile responsiveness
- [ ] Optimize animations for performance
- [ ] Add accessibility ARIA labels

---

## 🚀 Quick Tips

1. **Always use variables** - Never hardcode colors or sizes
2. **Mobile-first** - Start with mobile, add media queries for larger screens
3. **Test dark mode** - Toggle and verify contrast
4. **Use clamp()** - For truly fluid responsive sizing
5. **Prefer transform** - For animations, avoid layout shifts
6. **Accessible colors** - Use WCAG AA contrast checker
7. **Lazy load images** - Add `loading="lazy"` attribute
8. **Device testing** - Don't just use browser dev tools
9. **Performance first** - Profile animations with DevTools
10. **Keep it simple** - Elegant design with minimal code

---

**Last Updated:** March 2024
