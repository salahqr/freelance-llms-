import { useNavigate } from 'react-router-dom';
import { ChevronDown, UserRound, LogOut } from 'lucide-react';
import { Dropdown } from '../../common/Overlay';
import { Avatar } from '../../common/Media';
import { useAuth } from '../../../hooks';
import { roleLabel } from '../../../utils/format';
import { ADMIN_PAGES } from '../../../config/adminNavigation';

export default function AdminProfileDropdown({ onLogout }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  return (
    <Dropdown
      label="Account menu"
      trigger={(
        <button type="button" className="admin-user-chip">
          <Avatar src={user?.avatar} name={user?.name} size={34} />
          <span className="admin-user-text">
            <strong>{user?.name}</strong>
            <small>{roleLabel(user?.role)}</small>
          </span>
          <ChevronDown size={15} aria-hidden="true" />
        </button>
      )}
      items={[
        { label: 'My profile', icon: UserRound, onClick: () => navigate(ADMIN_PAGES.profile.path) },
        { separator: true },
        { label: 'Logout', icon: LogOut, danger: true, onClick: onLogout },
      ]}
    />
  );
}
