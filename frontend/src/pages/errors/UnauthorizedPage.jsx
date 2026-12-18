import { ShieldX } from 'lucide-react';
import { Button } from '../../components/common';
import { useAuth, useDocumentTitle } from '../../hooks';
import { homePathFor, roleLabel } from '../../utils/format';

export default function UnauthorizedPage() {
  const { user } = useAuth();
  useDocumentTitle('Access denied');
  const inactive = user?.is_active === false;
  let message = 'Please sign in with an account that has access.';
  if (inactive) {
    message = 'Your account is deactivated. Please contact support.';
  } else if (user) {
    message = `You are signed in as ${roleLabel(user.role)}. Your account does not have access to this area.`;
  }

  return (
    <main className="status-page" aria-labelledby="access-denied-title">
      <div className="stack" style={{ alignItems: 'center' }}>
        <div className="state-icon error" aria-hidden="true"><ShieldX size={28} /></div>
        <h1 id="access-denied-title" className="mb-0">You don&apos;t have access to this page</h1>
        <p className="muted mb-0">{message}</p>
        <div className="row wrap" style={{ justifyContent: 'center' }}>
          {!inactive && (
            <Button to={user ? homePathFor(user) : '/login'}>
              {user ? 'Go to my dashboard' : 'Login'}
            </Button>
          )}
          <Button to="/" variant={inactive ? 'primary' : 'secondary'}>Home</Button>
        </div>
      </div>
    </main>
  );
}
