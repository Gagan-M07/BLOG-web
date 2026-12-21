/**
 * Route table. Every page is lazy-loaded so visitors only download the code
 * for the page they open (route-level code splitting).
 */

import { lazy } from 'react';
import { createBrowserRouter, Navigate } from 'react-router-dom';
import RootLayout from './layouts/RootLayout';
import { RequireAdmin, RequireAuth, PublicOnly } from './components/RouteGuards';

const Home = lazy(() => import('./pages/Home'));
const Post = lazy(() => import('./pages/Post'));
const Search = lazy(() => import('./pages/Search'));
const Destinations = lazy(() => import('./pages/Destinations'));
const Author = lazy(() => import('./pages/Author'));
const Editor = lazy(() => import('./pages/Editor'));
const Profile = lazy(() => import('./pages/Profile'));
const Dashboard = lazy(() => import('./pages/Dashboard'));
const Admin = lazy(() => import('./pages/Admin'));
const Login = lazy(() => import('./pages/auth/Login'));
const Register = lazy(() => import('./pages/auth/Register'));
const ForgotPassword = lazy(() => import('./pages/auth/ForgotPassword'));
const ResetPassword = lazy(() => import('./pages/auth/ResetPassword'));
const About = lazy(() => import('./pages/About'));
const Contact = lazy(() => import('./pages/Contact'));
const ConfirmSubscription = lazy(() => import('./pages/ConfirmSubscription'));
const VerifyEmail = lazy(() => import('./pages/VerifyEmail'));
const Unsubscribe = lazy(() => import('./pages/Unsubscribe'));
const Legal = lazy(() => import('./pages/Legal'));
const NotFound = lazy(() => import('./pages/NotFound'));

export const routes = [
  {
    element: <RootLayout />,
    children: [
      { path: '/', element: <Home /> },
      { path: '/home', element: <Navigate to="/" replace /> },
      { path: '/post/:slug', element: <Post /> },
      { path: '/search', element: <Search /> },
      { path: '/destinations', element: <Destinations /> },
      { path: '/author/:authorId', element: <Author /> },
      { path: '/write', element: <RequireAuth><Editor /></RequireAuth> },
      { path: '/create', element: <Navigate to="/write" replace /> },
      { path: '/edit/:slug', element: <RequireAuth><Editor /></RequireAuth> },
      { path: '/profile', element: <RequireAuth><Profile /></RequireAuth> },
      { path: '/dashboard', element: <RequireAuth><Dashboard /></RequireAuth> },
      { path: '/admin', element: <RequireAdmin><Admin /></RequireAdmin> },
      { path: '/auth/login', element: <PublicOnly><Login /></PublicOnly> },
      { path: '/auth/register', element: <PublicOnly><Register /></PublicOnly> },
      { path: '/auth/forgot-password', element: <PublicOnly><ForgotPassword /></PublicOnly> },
      { path: '/auth/reset-password', element: <ResetPassword /> },
      { path: '/auth/reset-password/:token', element: <ResetPassword /> },
      { path: '/about', element: <About /> },
      { path: '/contact', element: <Contact /> },
      { path: '/newsletter/confirm', element: <ConfirmSubscription /> },
      { path: '/auth/verify-email', element: <VerifyEmail /> },
      { path: '/newsletter/unsubscribe', element: <Unsubscribe /> },
      { path: '/privacy', element: <Legal page="privacy" /> },
      { path: '/terms', element: <Legal page="terms" /> },
      { path: '/guidelines', element: <Legal page="guidelines" /> },
      { path: '*', element: <NotFound /> }
    ]
  }
];

export const router = createBrowserRouter(routes);
