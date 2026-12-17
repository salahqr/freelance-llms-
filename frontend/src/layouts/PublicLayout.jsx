import { Suspense, useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate, Link } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { Menu, X, LayoutDashboard, LogOut, User, ChevronDown } from 'lucide-react';
import { Logo, Button, Avatar, Dropdown, PageLoader } from '../components/common';
import { logout } from '../store/slices/authSlice';
import { useAuth, useToast } from '../hooks';
import { homePathFor, roleLabel } from '../utils/format';
import { PUBLIC_NAV } from '../config/publicNavigation';

// Public website frame: top bar, mobile menu and footer. Styles: css/layouts.css (.public-shell, .navbar, .footer).
export default function PublicLayout() {
  const { user } = useAuth();
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const toast = useToast();
  const { pathname } = useLocation();
  const [scrolled, setScrolled] = useState(() => window.scrollY > 8); // adds a shadow to the top bar

  // Mobile menu: remembers the page it was opened on, so it closes by itself after navigating.
  const [menuOpenOn, setMenuOpenOn] = useState(null);
  const menuOpen = menuOpenOn === pathname;

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]); // new page starts at the top

  const doLogout = async () => { await dispatch(logout()); toast.info('You have been logged out.'); navigate('/'); };
  const dashboard = homePathFor(user);

  return (
    <div className="public-shell">
      <a href="#main" className="sr-only">Skip to content</a>
      <header className={`navbar ${scrolled ? 'scrolled' : ''}`}>
        <div className="container">
          <Logo />
          <nav className="nav-links" aria-label="Main">
            {PUBLIC_NAV.map((l) => <NavLink key={l.to} to={l.to} end={l.end} className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>{l.label}</NavLink>)}
          </nav>
          <div className="nav-actions">
            {user ? (
              <Dropdown label="Account menu"
                trigger={<button type="button" className="user-chip"><Avatar src={user.avatar} name={user.name} size={30} /><span className="hide-sm">{user.name.split(' ')[0]}</span><ChevronDown size={15} /></button>}
                items={[
                  { label: `${roleLabel(user.role)} dashboard`, icon: LayoutDashboard, onClick: () => navigate(dashboard) },
                  user.role === 'teacher' && user.approval_status !== 'approved' ? null : { label: 'Profile & Settings', icon: User, onClick: () => navigate(`${dashboard}/profile`) },
                  { separator: true },
                  { label: 'Logout', icon: LogOut, danger: true, onClick: doLogout },
                ]} />
            ) : (
              <>
                <Button variant="ghost" to="/login" className="hide-mobile">Login</Button>
                <Button to="/register" className="hide-mobile">Get Started</Button>
              </>
            )}
          </div>
          <button type="button" className="btn btn-secondary btn-icon nav-toggle" onClick={() => setMenuOpenOn(menuOpen ? null : pathname)} aria-label={menuOpen ? 'Close menu' : 'Open menu'} aria-expanded={menuOpen}>
            {menuOpen ? <X size={18} /> : <Menu size={18} />}
          </button>
        </div>
      </header>
      {menuOpen && (
        <div className="mobile-menu">
          {PUBLIC_NAV.map((l) => <NavLink key={l.to} to={l.to} end={l.end} className="nav-link">{l.label}</NavLink>)}
          <div className="stack mt-6">
            {user ? <Button to={dashboard} block>Go to dashboard</Button> : <><Button to="/register" block>Get Started</Button><Button to="/login" variant="secondary" block>Login</Button></>}
          </div>
        </div>
      )}
      <main className="public-main" id="main"><Suspense fallback={<PageLoader />}><Outlet /></Suspense></main>
      <footer className="footer">
        <div className="container">
          <div className="footer-grid">
            <div>
              <Logo />
              <p className="small mt-4" style={{ maxWidth: 320 }}>Learn. Build. Freelance. LanceHub teaches the professional skills behind successful independent careers.</p>
            </div>
            <div><h4>Learn</h4><Link to="/courses">Courses</Link><Link to="/instructors">Instructors</Link><Link to="/ai-assistant">AI Assistant</Link></div>
            <div><h4>Teach</h4><Link to="/become-instructor">Become an Instructor</Link><Link to="/register?role=teacher">Apply now</Link><Link to="/login">Instructor login</Link></div>
            <div><h4>Company</h4><Link to="/about">About Us</Link><Link to="/about#faq">FAQ</Link><Link to="/register">Get Started</Link></div>
          </div>
          <div className="footer-bottom">
            <span>© {new Date().getFullYear()} LanceHub. Student project — Stripe test mode payments.</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
