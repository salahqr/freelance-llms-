import { useCallback, useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import AdminSidebar from '../components/admin/layout/AdminSidebar';
import AdminMobileSidebar from '../components/admin/layout/AdminMobileSidebar';
import AdminHeader from '../components/admin/layout/AdminHeader';
import AdminContent from '../components/admin/layout/AdminContent';
import LogoutConfirmationModal from '../components/admin/layout/LogoutConfirmationModal';
import { logout } from '../store/slices/authSlice';
import { useToast } from '../hooks';
import '../css/admin/admin.css';

const COLLAPSE_KEY = 'lancehub_admin_sidebar_collapsed';

export default function AdminLayout() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const toast = useToast();
  const { pathname } = useLocation();

  const [collapsed, setCollapsed] = useState(() => localStorage.getItem(COLLAPSE_KEY) === '1');

  const [mobileOpenOn, setMobileOpenOn] = useState(null);
  const mobileOpen = mobileOpenOn === pathname;
  const [confirmLogout, setConfirmLogout] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  useEffect(() => { localStorage.setItem(COLLAPSE_KEY, collapsed ? '1' : '0'); }, [collapsed]);

  const closeMobile = useCallback(() => setMobileOpenOn(null), []);
  const askLogout = useCallback(() => setConfirmLogout(true), []);

  const doLogout = async () => {
    setLoggingOut(true);
    await dispatch(logout());
    setLoggingOut(false);
    setConfirmLogout(false);
    toast.info('You have been logged out.');
    navigate('/admin/login', { replace: true });
  };

  return (
    <div className={`admin-shell ${collapsed ? 'is-collapsed' : ''}`}>
      <a href="#admin-main" className="skip-link">Skip to content</a>
      <AdminSidebar collapsed={collapsed} onToggleCollapse={() => setCollapsed((c) => !c)} onLogout={askLogout} />
      <AdminMobileSidebar open={mobileOpen} onClose={closeMobile} onLogout={askLogout} />
      <div className="admin-main">
        <AdminHeader
          collapsed={collapsed}
          onToggleCollapse={() => setCollapsed((c) => !c)}
          onOpenMobile={() => setMobileOpenOn(pathname)}
          onLogout={askLogout}
        />
        <AdminContent />
      </div>
      <LogoutConfirmationModal open={confirmLogout} onClose={() => setConfirmLogout(false)} onConfirm={doLogout} loading={loggingOut} />
    </div>
  );
}
