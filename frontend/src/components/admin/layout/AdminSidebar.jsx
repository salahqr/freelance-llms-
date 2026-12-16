import { NavLink } from 'react-router-dom';
import { LogOut, PanelLeftClose, PanelLeftOpen } from 'lucide-react';
import Logo from '../../common/Logo';
import { ADMIN_NAV_SECTIONS, ADMIN_PAGES } from '../../../config/adminNavigation';

export function AdminNavList({ collapsed = false, onNavigate, onLogout }) {
  return (
    <nav className="admin-nav" aria-label="Admin navigation">
      {ADMIN_NAV_SECTIONS.map((section) => (
        <div key={section.label} className="admin-nav-section">
          <div className="admin-nav-label">{collapsed ? <span className="admin-nav-dot" aria-hidden="true" /> : section.label}</div>
          {section.items.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              onClick={onNavigate}
              className={({ isActive }) => `admin-nav-link ${isActive ? 'active' : ''}`}
              title={collapsed ? item.label : undefined}
              aria-label={collapsed ? item.label : undefined}
            >
              <item.icon size={19} aria-hidden="true" />
              <span className="admin-nav-text">{item.label}</span>
            </NavLink>
          ))}
        </div>
      ))}
      <div className="admin-nav-section admin-nav-bottom">
        <button type="button" className="admin-nav-link logout" onClick={onLogout} title={collapsed ? 'Logout' : undefined} aria-label={collapsed ? 'Logout' : undefined}>
          <LogOut size={19} aria-hidden="true" />
          <span className="admin-nav-text">Logout</span>
        </button>
      </div>
    </nav>
  );
}

export default function AdminSidebar({ collapsed, onToggleCollapse, onLogout }) {
  return (
    <aside className={`admin-sidebar ${collapsed ? 'collapsed' : ''}`} aria-label="Admin sidebar">
      <div className="admin-brand">
        <Logo to={ADMIN_PAGES.dashboard.path} compact={collapsed} />
        {!collapsed && <span className="admin-workspace">Admin Workspace</span>}
      </div>
      <AdminNavList collapsed={collapsed} onLogout={onLogout} />
      <button
        type="button"
        className="admin-collapse-btn"
        onClick={onToggleCollapse}
        aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        aria-expanded={!collapsed}
      >
        {collapsed ? <PanelLeftOpen size={18} /> : <PanelLeftClose size={18} />}
        {!collapsed && <span>Collapse</span>}
      </button>
    </aside>
  );
}
