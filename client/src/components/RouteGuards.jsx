import { Navigate, Outlet, useLocation } from 'react-router';
import { useAuth } from '../lib/auth';
import { Spinner } from './ui';

export function FullPageSpinner() {
  return (
    <div className="flex min-h-[60vh] items-center justify-center text-indigo-500" role="status" aria-label="Loading">
      <Spinner className="h-7 w-7" />
    </div>
  );
}

export function RequireAuth() {
  const { status } = useAuth();
  const location = useLocation();
  if (status === 'loading') return <FullPageSpinner />;
  if (status !== 'authenticated') return <Navigate to="/login" replace state={{ from: location.pathname + location.hash }} />;
  return <Outlet />;
}

export function GuestOnly() {
  const { status } = useAuth();
  const location = useLocation();
  if (status === 'loading') return <FullPageSpinner />;
  if (status === 'authenticated') return <Navigate to={location.state?.from || '/dashboard'} replace />;
  return <Outlet />;
}
