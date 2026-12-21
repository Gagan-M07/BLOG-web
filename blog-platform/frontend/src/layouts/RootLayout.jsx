import { Outlet, ScrollRestoration } from 'react-router-dom';
import { Suspense } from 'react';
import { Toaster } from 'react-hot-toast';
import SiteHeader from '../components/SiteHeader';
import SiteFooter from '../components/SiteFooter';
import ServerStatusBanner from '../components/ServerStatusBanner';
import ErrorBoundary from '../components/ErrorBoundary';
import { PageLoader } from '../components/States';

export default function RootLayout() {
  return (
    <>
      <a className="skip-link" href="#main">Skip to content</a>
      <ServerStatusBanner />
      <SiteHeader />
      <main id="main" tabIndex={-1}>
        <ErrorBoundary>
          <Suspense fallback={<PageLoader />}>
            <Outlet />
          </Suspense>
        </ErrorBoundary>
      </main>
      <SiteFooter />
      <ScrollRestoration />
      <Toaster
        position="bottom-center"
        toastOptions={{
          duration: 4000,
          style: {
            borderRadius: '2px',
            background: 'var(--color-inverse)',
            color: 'var(--color-text-inverse)',
            fontSize: '0.875rem'
          }
        }}
      />
    </>
  );
}
