import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronDown, UserRound, LogOut, ShieldCheck } from 'lucide-react';
import { Modal } from '../../common/Overlay';
import Button from '../../common/Button';
import { Avatar } from '../../common/Media';
import { useAuth } from '../../../hooks';
import { roleLabel } from '../../../utils/format';
import { ADMIN_PAGES } from '../../../config/adminNavigation';

export default function AdminProfileDropdown({ onLogout }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" className="admin-user-chip" aria-haspopup="dialog" aria-expanded={open} onClick={() => setOpen(true)}>
        <Avatar src={user?.avatar} name={user?.name} size={34} />
        <span className="admin-user-text">
          <strong>{user?.name}</strong>
          <small>{roleLabel(user?.role)}</small>
        </span>
        <ChevronDown size={15} aria-hidden="true" />
      </button>
      <Modal open={open} onClose={() => setOpen(false)} title="Admin account">
        <div className="admin-account-menu">
          <div className="admin-account-identity">
            <Avatar src={user?.avatar} name={user?.name} size={52} />
            <div><strong>{user?.name}</strong><span>{user?.email}</span><small><ShieldCheck size={13} /> Administrator</small></div>
          </div>
          <button type="button" className="admin-account-action" onClick={() => { setOpen(false); navigate(ADMIN_PAGES.profile.path); }}>
            <span className="admin-account-action-icon"><UserRound size={18} /></span>
            <span><strong>My profile</strong><small>Manage your account details</small></span>
            <ChevronDown className="admin-account-action-arrow" size={16} />
          </button>
          <Button variant="danger" icon={LogOut} block onClick={() => { setOpen(false); onLogout?.(); }}>Log out</Button>
        </div>
      </Modal>
    </>
  );
}
