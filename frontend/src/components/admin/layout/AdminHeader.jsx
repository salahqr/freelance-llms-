import { useLocation } from 'react-router-dom';
import { Menu, PanelLeftClose, PanelLeftOpen } from 'lucide-react';
import IconButton from '../../common/IconButton';
import AdminBreadcrumbs from './AdminBreadcrumbs';
import AdminProfileDropdown from './AdminProfileDropdown';
import { findAdminPage } from '../../../config/adminNavigation';

export default function AdminHeader({ collapsed, onToggleCollapse, onOpenMobile, onLogout }) {
  const { pathname } = useLocation();
  const page = findAdminPage(pathname);
  return (
    <header className="admin-header">
      <IconButton icon={Menu} label="Open navigation" variant="secondary" className="admin-toggle-mobile" onClick={onOpenMobile} />
      <IconButton
        icon={collapsed ? PanelLeftOpen : PanelLeftClose}
        label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        variant="secondary"
        className="admin-toggle-desktop"
        onClick={onToggleCollapse}
      />
      <div className="admin-header-title flex-1">
        <AdminBreadcrumbs />
        <h1 className="admin-header-heading">{page?.label || 'Admin'}</h1>
      </div>
      <AdminProfileDropdown onLogout={onLogout} />
    </header>
  );
}
