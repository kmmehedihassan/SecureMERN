import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router';
import { LayoutDashboard, LogOut, Menu, ShieldCheck, X } from 'lucide-react';
import { useAuth } from '../lib/auth';
import ThemeToggle from './ThemeToggle';

const navClass = ({ isActive }) =>
  `flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition ${
    isActive ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/70 dark:text-indigo-300'
      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white'}`;

function Logo({ to }) {
  return (
    <Link to={to} className="flex items-center gap-2 rounded-lg font-bold text-slate-900 dark:text-white">
      <img src="/favicon.svg" alt="" className="h-8 w-8" />
      <span>SecureMERN</span>
    </Link>
  );
}

export default function NavBar() {
  const { isAuthenticated, user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [open, setOpen] = useState(false);

  // Close the mobile menu on navigation.
  const [lastPath, setLastPath] = useState(location.pathname);
  if (lastPath !== location.pathname) {
    setLastPath(location.pathname);
    setOpen(false);
  }
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  const signOut = async () => {
    await logout();
    navigate('/login', { state: { notice: 'You have been signed out.' } });
  };

  const initial = user?.email?.[0]?.toUpperCase() || '?';

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/80 backdrop-blur-md dark:border-slate-800/80 dark:bg-slate-950/80">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-3 focus:rounded focus:bg-indigo-600 focus:px-3 focus:py-1.5 focus:text-white">
        Skip to content
      </a>
      <nav className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4" aria-label="Main">
        <Logo to={isAuthenticated ? '/dashboard' : '/'} />

        {/* Desktop */}
        <div className="hidden items-center gap-1 md:flex">
          {isAuthenticated ? (
            <>
              <NavLink to="/dashboard" className={navClass}><LayoutDashboard className="h-4 w-4" />Dashboard</NavLink>
              <NavLink to="/security" className={navClass}><ShieldCheck className="h-4 w-4" />Security</NavLink>
              <div className="mx-2 h-6 w-px bg-slate-200 dark:bg-slate-800" />
              <ThemeToggle />
              <div className="ml-2 flex items-center gap-2" title={user?.email}>
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-indigo-500 to-violet-500 text-sm font-semibold text-white" aria-hidden="true">{initial}</span>
                <span className="hidden max-w-40 truncate text-sm text-slate-600 lg:inline dark:text-slate-300">{user?.email}</span>
              </div>
              <button type="button" onClick={signOut} className="ml-1 rounded-lg p-2 text-slate-500 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/50 dark:hover:text-rose-400" title="Sign out" aria-label="Sign out">
                <LogOut className="h-4 w-4" />
              </button>
            </>
          ) : (
            <>
              <ThemeToggle />
              <NavLink to="/login" className={`${navClass({ isActive: location.pathname === '/login' })} ml-2`}>Sign in</NavLink>
              <Link to="/register" className="btn-primary ml-1">Get started</Link>
            </>
          )}
        </div>

        {/* Mobile */}
        <button
          type="button"
          className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 md:hidden dark:text-slate-300 dark:hover:bg-slate-800"
          aria-expanded={open}
          aria-controls="mobile-menu"
          aria-label={open ? 'Close menu' : 'Open menu'}
          onClick={() => setOpen((o) => !o)}
        >
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </nav>

      {open && (
        <div id="mobile-menu" className="border-t border-slate-200 bg-white px-4 pt-2 pb-4 md:hidden dark:border-slate-800 dark:bg-slate-950">
          {isAuthenticated ? (
            <div className="space-y-1">
              <p className="truncate px-3 py-2 text-sm text-slate-500">{user?.email}</p>
              <NavLink to="/dashboard" className={navClass}><LayoutDashboard className="h-4 w-4" />Dashboard</NavLink>
              <NavLink to="/security" className={navClass}><ShieldCheck className="h-4 w-4" />Security</NavLink>
              <button type="button" onClick={signOut} className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/50">
                <LogOut className="h-4 w-4" />Sign out
              </button>
            </div>
          ) : (
            <div className="space-y-1">
              <NavLink to="/login" className={navClass}>Sign in</NavLink>
              <NavLink to="/register" className={navClass}>Create account</NavLink>
            </div>
          )}
          <div className="mt-3 flex items-center justify-between border-t border-slate-200 px-3 pt-3 dark:border-slate-800">
            <span className="text-sm text-slate-500">Theme</span>
            <ThemeToggle />
          </div>
        </div>
      )}
    </header>
  );
}
