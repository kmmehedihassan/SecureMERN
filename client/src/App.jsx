import { lazy, Suspense } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router';
import { AuthProvider } from './lib/auth';
import { ToastProvider } from './lib/toast';
import NavBar from './components/NavBar';
import ErrorBoundary from './components/ErrorBoundary';
import { FullPageSpinner, GuestOnly, RequireAuth } from './components/RouteGuards';

// Route-level code splitting keeps the first load small.
const Home = lazy(() => import('./pages/Home'));
const Login = lazy(() => import('./pages/Login'));
const Register = lazy(() => import('./pages/Register'));
const ForgotPassword = lazy(() => import('./pages/ForgotPassword'));
const ResetPassword = lazy(() => import('./pages/ResetPassword'));
const Dashboard = lazy(() => import('./pages/Dashboard'));
const Security = lazy(() => import('./pages/Security'));
const NotFound = lazy(() => import('./pages/NotFound'));

function Footer() {
  return (
    <footer className="border-t border-slate-200 py-8 text-center text-xs text-slate-500 dark:border-slate-800">
      <p>
        SecureMERN · TOTP two-factor authentication · rotating sessions ·{' '}
        <a className="hover:text-slate-800 hover:underline dark:hover:text-slate-300" href="https://github.com/kmmehedihassan/SecureMERN" rel="noreferrer" target="_blank">Source on GitHub</a>
      </p>
    </footer>
  );
}

export function AppRoutes() {
  return (
    <div className="flex min-h-screen flex-col">
      <NavBar />
      <div className="flex-1">
        <ErrorBoundary>
          <Suspense fallback={<FullPageSpinner />}>
            <Routes>
              <Route element={<GuestOnly />}>
                <Route path="/" element={<Home />} />
                <Route path="/login" element={<Login />} />
                <Route path="/register" element={<Register />} />
                <Route path="/forgot-password" element={<ForgotPassword />} />
              </Route>
              <Route path="/reset-password" element={<ResetPassword />} />
              <Route element={<RequireAuth />}>
                <Route path="/dashboard" element={<Dashboard />} />
                <Route path="/security" element={<Security />} />
              </Route>
              <Route path="*" element={<NotFound />} />
            </Routes>
          </Suspense>
        </ErrorBoundary>
      </div>
      <Footer />
    </div>
  );
}

export default function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <BrowserRouter>
          <AppRoutes />
        </BrowserRouter>
      </AuthProvider>
    </ToastProvider>
  );
}
