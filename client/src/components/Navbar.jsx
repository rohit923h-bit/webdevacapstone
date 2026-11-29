import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';

export default function Navbar() {
  const { user, isAuthenticated, logout } = useAuth();
  const { unreadCount, connected } = useSocket();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const navLinkClass = ({ isActive }) =>
    `rounded-lg px-3 py-2 text-sm font-medium transition ${
      isActive
        ? 'bg-brand-50 text-brand-700'
        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
    }`;

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6">
        <div className="flex items-center gap-6">
          <Link to="/" className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-600 font-bold text-white shadow-sm">
              H
            </div>
            <div>
              <span className="text-lg font-bold tracking-tight text-slate-900">
                HireHub
              </span>
              <span className="ml-1.5 hidden rounded bg-brand-50 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-brand-700 sm:inline-block">
                Job Portal
              </span>
            </div>
          </Link>

          <nav className="hidden items-center gap-1 md:flex">
            <NavLink to="/" end className={navLinkClass}>
              Browse Jobs
            </NavLink>

            {user?.role === 'candidate' && (
              <>
                <NavLink to="/applications" className={navLinkClass}>
                  My Applications
                </NavLink>
                <NavLink to="/profile" className={navLinkClass}>
                  Profile & Resume
                </NavLink>
              </>
            )}

            {(user?.role === 'recruiter' || user?.role === 'admin') && (
              <>
                <NavLink to="/recruiter/dashboard" className={navLinkClass}>
                  Recruiter Dashboard
                </NavLink>
                <NavLink to="/recruiter/jobs/new" className={navLinkClass}>
                  Post a Job
                </NavLink>
              </>
            )}

            {user?.role === 'admin' && (
              <NavLink to="/admin" className={navLinkClass}>
                Admin Console
              </NavLink>
            )}
          </nav>
        </div>

        <div className="flex items-center gap-3">
          {isAuthenticated ? (
            <>
              <Link
                to="/notifications"
                className="relative flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
                title={connected ? 'Live notifications connected' : 'Notifications'}
              >
                <span
                  className={`h-2 w-2 rounded-full ${
                    connected ? 'bg-emerald-500' : 'bg-slate-300'
                  }`}
                />
                <span>Alerts</span>
                {unreadCount > 0 && (
                  <span className="inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-brand-600 px-1.5 text-xs font-bold text-white">
                    {unreadCount}
                  </span>
                )}
              </Link>

              <div className="hidden text-right sm:block">
                <p className="text-sm font-semibold text-slate-900">{user.name}</p>
                <p className="text-xs capitalize text-slate-500">{user.role}</p>
              </div>

              <button
                type="button"
                onClick={handleLogout}
                className="rounded-lg border border-slate-200 px-3 py-1.5 text-sm font-medium text-slate-700 transition hover:bg-slate-100"
              >
                Logout
              </button>
            </>
          ) : (
            <div className="flex items-center gap-2">
              <Link
                to="/login"
                className="rounded-lg px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-100"
              >
                Log in
              </Link>
              <Link
                to="/register"
                className="rounded-lg bg-brand-600 px-3.5 py-1.5 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-700"
              >
                Sign up
              </Link>
            </div>
          )}
        </div>
      </div>

      {/* Mobile quick nav */}
      {isAuthenticated && (
        <div className="flex gap-2 overflow-x-auto border-t border-slate-100 px-4 py-2 md:hidden">
          <NavLink to="/" end className={navLinkClass}>
            Jobs
          </NavLink>
          {user?.role === 'candidate' && (
            <>
              <NavLink to="/applications" className={navLinkClass}>
                Applications
              </NavLink>
              <NavLink to="/profile" className={navLinkClass}>
                Profile
              </NavLink>
            </>
          )}
          {(user?.role === 'recruiter' || user?.role === 'admin') && (
            <>
              <NavLink to="/recruiter/dashboard" className={navLinkClass}>
                Dashboard
              </NavLink>
              <NavLink to="/recruiter/jobs/new" className={navLinkClass}>
                Post Job
              </NavLink>
            </>
          )}
          {user?.role === 'admin' && (
            <NavLink to="/admin" className={navLinkClass}>
              Admin
            </NavLink>
          )}
        </div>
      )}
    </header>
  );
}
