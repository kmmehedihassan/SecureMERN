import { BrowserRouter, Link, Navigate, Route, Routes } from 'react-router';
import { AuthProvider } from './lib/auth';
import NavBar from './components/NavBar';
import { GuestOnly, RequireAuth } from './components/RouteGuards';
import Login from './pages/Login';
import Register from './pages/Register';
import ForgotPassword from './pages/ForgotPassword';
import ResetPassword from './pages/ResetPassword';
import Dashboard from './pages/Dashboard';
import Security from './pages/Security';

function NotFound() {
  return (
    <main className="mx-auto max-w-md px-4 py-24 text-center">
      <p className="text-5xl font-bold text-indigo-600">404</p>
      <p className="mt-2 text-slate-500">That page doesn&apos;t exist.</p>
      <Link to="/" className="link mt-6 inline-block">Go home</Link>
    </main>
  );
}

export function AppRoutes() {
  return (
    <>
      <NavBar />
      <Routes>
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route element={<GuestOnly />}>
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
      <footer className="py-8 text-center text-xs text-slate-400">
        SecureMERN · TOTP 2FA · rotating sessions · <a className="hover:underline" href="https://github.com/kmmehedihassan/SecureMERN">source</a>
      </footer>
    </>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <AppRoutes />
      </BrowserRouter>
    </AuthProvider>
  );
}
