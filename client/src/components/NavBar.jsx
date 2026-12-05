import { Link, NavLink, useNavigate } from 'react-router';
import { useAuth } from '../lib/auth';

const navClass = ({ isActive }) =>
  `rounded-md px-3 py-1.5 text-sm font-medium transition ${
    isActive ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300'
      : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'}`;

export default function NavBar() {
  const { isAuthenticated, user, logout } = useAuth();
  const navigate = useNavigate();

  return (
    <header className="sticky top-0 z-10 border-b border-slate-200 bg-white/80 backdrop-blur dark:border-slate-800 dark:bg-slate-950/80">
      <nav className="mx-auto flex h-16 max-w-5xl items-center justify-between gap-4 px-4">
        <Link to={isAuthenticated ? '/dashboard' : '/login'} className="flex items-center gap-2 font-bold text-slate-900 dark:text-white">
          <img src="/favicon.svg" alt="" className="h-7 w-7" />
          <span className="hidden sm:inline">SecureMERN</span>
        </Link>
        <div className="flex items-center gap-1">
          {isAuthenticated ? (
            <>
              <NavLink to="/dashboard" className={navClass}>Dashboard</NavLink>
              <NavLink to="/security" className={navClass}>Security</NavLink>
              <span className="mx-2 hidden max-w-48 truncate text-sm text-slate-500 md:inline" title={user?.email}>{user?.email}</span>
              <button
                type="button"
                className="rounded-md px-3 py-1.5 text-sm font-medium text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950"
                onClick={async () => { await logout(); navigate('/login'); }}
              >
                Sign out
              </button>
            </>
          ) : (
            <>
              <NavLink to="/login" className={navClass}>Sign in</NavLink>
              <NavLink to="/register" className={navClass}>Create account</NavLink>
            </>
          )}
        </div>
      </nav>
    </header>
  );
}
