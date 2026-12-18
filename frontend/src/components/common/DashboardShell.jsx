// Shared dashboard frame: sidebar navigation + header + page area (<Outlet />).
// Used by the Instructor layout (and later the Student layout). Styles: css/layouts.css (.dash-shell, .sidebar, .dash-header).
import { Suspense, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate, Link } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { Menu, LogOut, User, ChevronDown } from 'lucide-react';
import Logo from './Logo';
import { Avatar } from './Media';
import { Dropdown } from './Overlay';
import { PageLoader } from './Feedback';
import ThemeToggle from './ThemeToggle';
import { logout } from '../../store/slices/authSlice';
import { useAuth, useToast } from '../../hooks';
import { roleLabel } from '../../utils/format';

/**
 * @param nav        [{ to, label, icon, end }] sidebar links
 * @param basePath   e.g. "/instructor" (logo link and profile link)
 * @param loginPath  where to go after logout
 * @param promo      optional box at the bottom of the sidebar (see PromoLink)
 * @param headerAction optional element shown in the header
 */
export default function DashboardShell({ nav, basePath, loginPath = '/login', promo, headerAction, showProfile = true }) {
  const { user } = useAuth();
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const toast = useToast();
  const { pathname } = useLocation();

  // Mobile sidebar: remembers the page it was opened on, so it closes by itself after navigating (same as AdminLayout).
  const [openOn, setOpenOn] = useState(null);
  const open = openOn === pathname;
  const setOpen = (value) => setOpenOn(value ? pathname : null);

  const doLogout = async () => {
    await dispatch(logout());
    toast.info('You have been logged out.');
    navigate(loginPath, { replace: true });
  };

  return (
    <div className="dash-shell">
      <div className={`sidebar-backdrop ${open ? 'open' : ''}`} onClick={() => setOpen(false)} />
      <aside className={`sidebar ${open ? 'open' : ''}`} aria-label="Dashboard navigation">
        <Logo to={basePath} />
        <nav className="side-nav">
          <div className="side-label">Menu</div>
          {nav.map((item) => (
            <NavLink key={item.to} to={item.to} end={item.end} className={({ isActive }) => `side-link ${isActive ? 'active' : ''}`}>
              <item.icon size={19} />{item.label}
            </NavLink>
          ))}
          <div className="side-label">Account</div>
          <button type="button" className="side-link" onClick={doLogout}><LogOut size={19} />Logout</button>
        </nav>
        {promo && <div className="side-promo">{promo}</div>}
      </aside>

      <div className="dash-main">
        <header className="dash-header">
          <button type="button" className="btn btn-secondary btn-icon menu-btn" onClick={() => setOpen(true)} aria-label="Open navigation"><Menu size={18} /></button>
          <div className="flex-1 hide-sm"><span className="muted small">Welcome back,</span> <strong>{user?.name?.split(' ')[0]}</strong></div>
          {headerAction}
          <ThemeToggle />
          <Dropdown
            label="Account menu"
            trigger={<button type="button" className="user-chip"><Avatar src={user?.avatar} name={user?.name} size={30} /><span className="hide-sm">{roleLabel(user?.role)}</span><ChevronDown size={15} /></button>}
            items={[
              ...(showProfile ? [{ label: 'Profile & Settings', icon: User, onClick: () => navigate(`${basePath}/profile`) }, { separator: true }] : []),
              { label: 'Logout', icon: LogOut, danger: true, onClick: doLogout },
            ]}
          />
        </header>
        <main className="dash-content" id="main"><Suspense fallback={<PageLoader />}><Outlet /></Suspense></main>
      </div>
    </div>
  );
}

// Small call-to-action box for the bottom of the sidebar.
export const PromoLink = ({ title, text, to, label }) => (
  <>
    <h4>{title}</h4>
    <p className="xs muted mb-2">{text}</p>
    <Link to={to} className="btn btn-primary btn-sm btn-block">{label}</Link>
  </>
);
