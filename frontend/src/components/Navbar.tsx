import { CalendarDays, LayoutDashboard, LogOut, Ticket } from 'lucide-react';
import { motion } from 'motion/react';
import { Link, NavLink, useNavigate } from 'react-router';
import { useAuth } from '../context/AuthContext';
import { spring } from '../utils/motion';

const linkClass = ({ isActive }: { isActive: boolean }) =>
  `relative inline-flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold transition-colors ${
    isActive ? 'text-brand-700' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
  }`;

const mobileLinkClass = ({ isActive }: { isActive: boolean }) =>
  `relative flex flex-1 flex-col items-center gap-0.5 py-2.5 text-[11px] font-semibold transition-colors ${
    isActive ? 'text-brand-700' : 'text-slate-500'
  }`;

export function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const isAdmin = user?.role === 'ADMIN';

  function handleLogout() {
    logout();
    navigate('/login', { replace: true });
  }

  const links = [
    { to: '/', label: 'Events', icon: CalendarDays, end: true },
    { to: '/bookings', label: 'My bookings', icon: Ticket, end: false },
    ...(isAdmin ? [{ to: '/admin', label: 'Manage events', icon: LayoutDashboard, end: false }] : []),
  ];

  return (
    <>
      <header className="sticky top-0 z-30 border-b border-slate-200/70 bg-white/75 backdrop-blur-xl backdrop-saturate-150">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
          <Link to="/" className="flex items-center gap-2 text-lg font-extrabold text-slate-900">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-brand-600 text-white shadow-sm shadow-brand-600/30">
              <Ticket size={18} />
            </span>
            Showtime
          </Link>

          <nav className="isolate hidden items-center gap-1 md:flex" aria-label="Main">
            {links.map(({ to, label, icon: Icon, end }) => (
              <NavLink key={to} to={to} end={end} className={linkClass}>
                {({ isActive }) => (
                  <>
                    {/* One shared pill that glides between links (layoutId). */}
                    {isActive && (
                      <motion.span layoutId="nav-pill" className="absolute inset-0 -z-10 rounded-xl bg-brand-50" transition={spring} />
                    )}
                    <Icon size={16} aria-hidden /> {label}
                  </>
                )}
              </NavLink>
            ))}
          </nav>

          <div className="flex items-center gap-3">
            <div className="hidden text-right sm:block">
              <p className="text-sm font-semibold text-slate-900">{user?.name}</p>
              <p className="text-xs text-slate-500">{user?.email}</p>
            </div>
            {isAdmin && (
              <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-bold text-amber-800">Admin</span>
            )}
            <button type="button" className="btn-ghost px-3" onClick={handleLogout} aria-label="Log out" title="Log out">
              <LogOut size={18} />
            </button>
          </div>
        </div>
      </header>

      {/* Bottom tab bar on small screens */}
      <nav
        className="fixed inset-x-0 bottom-0 z-30 flex border-t border-slate-200 bg-white/95 backdrop-blur md:hidden"
        aria-label="Mobile"
      >
        {links.map(({ to, label, icon: Icon, end }) => (
          <NavLink key={to} to={to} end={end} className={mobileLinkClass}>
            {({ isActive }) => (
              <>
                {isActive && (
                  <motion.span layoutId="mobile-nav-bar" className="absolute inset-x-6 top-0 h-0.5 rounded-full bg-brand-600" transition={spring} />
                )}
                <motion.span animate={{ scale: isActive ? 1.12 : 1 }} transition={spring}>
                  <Icon size={20} aria-hidden />
                </motion.span>
                {label}
              </>
            )}
          </NavLink>
        ))}
      </nav>
    </>
  );
}
