import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_')
  const base = (env.VITE_API_BASE_URL || '/api').trim().replace(/\/$/, '')
  if (process.env.VERCEL || process.env.RENDER) {
    throw new Error('This portfolio is local-only. Cloud deployment is disabled.')
  }
  if (base !== '/api') throw new Error('Use VITE_API_BASE_URL=/api for this local portfolio')
  const proxy = { '/api': { target: 'http://127.0.0.1:5000', changeOrigin: true } }
  const securityHeaders = {
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'no-referrer',
    'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=(), usb=()',
    'X-Frame-Options': 'DENY',
    'X-Robots-Tag': 'noindex, nofollow',
  }
  return {
  plugins: [react()],
  server: { host: '127.0.0.1', port: 5173, strictPort: true, proxy, headers: securityHeaders },
  preview: { host: '127.0.0.1', port: 4173, strictPort: true, proxy, headers: {
    ...securityHeaders,
    'Content-Security-Policy': "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' https: data: blob:; font-src 'self'; connect-src 'self'; frame-src https://www.google.com https://maps.google.com https://www.openstreetmap.org; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'",
  } },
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
