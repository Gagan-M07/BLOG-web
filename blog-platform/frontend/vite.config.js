import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig(({ command, mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_')
  const base = (env.VITE_API_BASE_URL || '/api').trim().replace(/\/$/, '')
  if (command === 'build' && base !== '/api') {
    throw new Error('Production builds require VITE_API_BASE_URL=/api (Vercel same-origin rewrite)')
  }
  return {
  plugins: [react()],
  server: {
    // In development the API is reached through this proxy, exactly like the
    // Vercel rewrite does in production: the browser only ever talks to one origin.
    proxy: {
      '/api': {
        target: process.env.VITE_DEV_API_TARGET || 'http://localhost:5000',
        changeOrigin: true,
      },
    },
  },
  build: {
    target: 'es2020',
    sourcemap: false,
    rollupOptions: {
      output: {
        manualChunks: {
          react: ['react', 'react-dom', 'react-router-dom'],
          markdown: ['react-markdown', 'remark-gfm'],
        },
      },
    },
  },
  test: {
    environment: 'jsdom',
    globals: false,
    setupFiles: ['./src/test/setup.js'],
    css: { modules: { classNameStrategy: 'non-scoped' } },
  },
  }
})
