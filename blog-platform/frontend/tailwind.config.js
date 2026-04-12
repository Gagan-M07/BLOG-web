/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,jsx,ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: '#6366f1',
        accent: '#22d3ee',
        dark: {
          bg: '#0f172a',
          card: '#1e293b',
          text: '#e2e8f0'
        }
      },
      backgroundImage: {
        'gradient-primary': 'linear-gradient(135deg, #6366f1 0%, #22d3ee 100%)',
      }
    },
  },
  darkMode: 'selector',
  plugins: [],
}
