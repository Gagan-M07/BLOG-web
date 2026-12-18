/**
 * Client-side route guards. They only improve UX (redirecting to sign-in);
 * real authorization is always enforced by the API on every request.
 */

import { useState } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { PageLoader } from './States';

export function RequireAuth({ children }) {
  const { isAuthenticated, isLoading } = useAuth();
  const location = useLocation();
  if (isLoading) return <PageLoader label="Checking your session" />;
  if (!isAuthenticated) return <Navigate to="/auth/login" replace state={{ from: location.pathname + location.search }} />;
  return children;
}

export function RequireAdmin({ children }) {
  const { isAuthenticated, isAdmin, isLoading } = useAuth();
  const location = useLocation();
  if (isLoading) return <PageLoader label="Checking your session" />;
  if (!isAuthenticated) return <Navigate to="/auth/login" replace state={{ from: location.pathname }} />;
  if (!isAdmin) return <Navigate to="/" replace />;
  return children;
}

/**
 * Pages for signed-out visitors (sign in, register). Someone who arrives
 * already signed in is sent on; someone who signs in on the page itself is
 * redirected by that page, so the guard only checks the state at arrival.
 */
function RedirectIfSignedIn({ children }) {
  const { isAuthenticated } = useAuth();
  const location = useLocation();
  const [signedInOnArrival] = useState(isAuthenticated);
  if (signedInOnArrival) {
    const from = location.state?.from;
    const target = typeof from === 'string' && from.startsWith('/') && !from.startsWith('//') ? from : '/profile';
    return <Navigate to={target} replace />;
  }
  return children;
}

export function PublicOnly({ children }) {
  const { isLoading } = useAuth();
  if (isLoading) return <PageLoader label="Checking your session" />;
  return <RedirectIfSignedIn>{children}</RedirectIfSignedIn>;
}
