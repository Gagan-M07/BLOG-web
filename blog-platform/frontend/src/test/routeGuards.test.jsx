import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { AuthContext } from '../context/authContext';
import { PublicOnly, RequireAdmin, RequireAuth } from '../components/RouteGuards';

const Where = () => {
  const location = useLocation();
  return <p>at {location.pathname}</p>;
};

const renderAt = (path, auth, element) =>
  render(
    <AuthContext.Provider value={{ isLoading: false, isAuthenticated: false, isAdmin: false, ...auth }}>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route path="/secret" element={element} />
          <Route path="*" element={<Where />} />
        </Routes>
      </MemoryRouter>
    </AuthContext.Provider>
  );

describe('route guards', () => {
  it('sends signed-out visitors to sign in', () => {
    renderAt('/secret', {}, <RequireAuth><p>secret</p></RequireAuth>);
    expect(screen.getByText('at /auth/login')).toBeInTheDocument();
  });
  it('shows protected pages to signed-in users', () => {
    renderAt('/secret', { isAuthenticated: true }, <RequireAuth><p>secret</p></RequireAuth>);
    expect(screen.getByText('secret')).toBeInTheDocument();
  });
  it('keeps non-admins out of the admin area', () => {
    renderAt('/secret', { isAuthenticated: true }, <RequireAdmin><p>admin</p></RequireAdmin>);
    expect(screen.getByText('at /')).toBeInTheDocument();
  });
  it('lets admins in', () => {
    renderAt('/secret', { isAuthenticated: true, isAdmin: true }, <RequireAdmin><p>admin</p></RequireAdmin>);
    expect(screen.getByText('admin')).toBeInTheDocument();
  });
  it('redirects signed-in users away from sign-in pages', () => {
    renderAt('/secret', { isAuthenticated: true }, <PublicOnly><p>login form</p></PublicOnly>);
    expect(screen.getByText('at /profile')).toBeInTheDocument();
  });
});
