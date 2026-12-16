import { ShieldAlert } from 'lucide-react';
import Button from '../../components/common/Button';
import { useAuth, useDocumentTitle } from '../../hooks';
import { homePathFor } from '../../utils/format';

export default function UnauthorizedPage() {
  const { user } = useAuth();
  useDocumentTitle('Access denied');
  return (
    <main className="section">
      <div className="container state">
        <div className="state-icon error"><ShieldAlert size={26} /></div>
        <h1 style={{ fontSize: '1.6rem' }}>Access denied</h1>
        <p>{user?.is_active === false ? 'Your account is deactivated. Please contact support.' : 'Your account does not have permission to open this page.'}</p>
        <Button to={user ? homePathFor(user) : '/admin/login'}>{user ? 'Go to my dashboard' : 'Log in'}</Button>
      </div>
    </main>
  );
}
