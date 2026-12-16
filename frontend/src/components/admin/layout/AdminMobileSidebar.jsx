import { useEffect, useRef } from 'react';
import { X } from 'lucide-react';
import Logo from '../../common/Logo';
import { AdminNavList } from './AdminSidebar';
import { ADMIN_PAGES } from '../../../config/adminNavigation';

export default function AdminMobileSidebar({ open, onClose, onLogout }) {
  const panelRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    panelRef.current?.focus();
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = ''; };
  }, [open, onClose]);

  return (
    <div className={`admin-drawer ${open ? 'open' : ''}`} aria-hidden={!open}>
      <div className="admin-drawer-backdrop" onClick={onClose} />
      <aside className="admin-drawer-panel" role="dialog" aria-modal="true" aria-label="Admin navigation" tabIndex={-1} ref={panelRef}>
        <div className="admin-brand">
          <Logo to={ADMIN_PAGES.dashboard.path} />
          <button type="button" className="btn btn-ghost btn-icon btn-sm" onClick={onClose} aria-label="Close navigation"><X size={18} /></button>
        </div>
        <span className="admin-workspace">Admin Workspace</span>
        <AdminNavList onNavigate={onClose} onLogout={() => { onClose(); onLogout(); }} />
      </aside>
    </div>
  );
}
