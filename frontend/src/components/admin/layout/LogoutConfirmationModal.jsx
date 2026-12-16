import { ConfirmDialog } from '../../common/Overlay';

export default function LogoutConfirmationModal({ open, onClose, onConfirm, loading }) {
  return (
    <ConfirmDialog
      open={open}
      onClose={onClose}
      onConfirm={onConfirm}
      loading={loading}
      title="Log out of LanceHub?"
      message="You will need to sign in again to access the Admin Workspace."
      confirmLabel="Log out"
      danger
    />
  );
}
