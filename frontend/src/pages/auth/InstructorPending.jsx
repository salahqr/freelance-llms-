import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { Clock, LogOut, RefreshCw, XCircle } from 'lucide-react';
import { Button, Card, StatusBadge } from '../../components/common';
import { fetchMe, getHomePathForUser, logout, selectUser } from '../../store/slices/authSlice';

export default function InstructorPending() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const user = useSelector(selectUser);
  const [checking, setChecking] = useState(false);

  if (!user) return <Navigate to="/login" replace />;
  if (user.role !== 'teacher') return <Navigate to={getHomePathForUser(user)} replace />;
  if (user.approval_status === 'approved') return <Navigate to="/instructor" replace />;

  const isRejected = user.approval_status === 'rejected';

  const handleRefresh = async () => {
    setChecking(true);
    try {
      const updated = await dispatch(fetchMe()).unwrap();
      if (updated?.approval_status === 'approved') {
        navigate('/instructor', { replace: true });
      }
    } finally {
      setChecking(false);
    }
  };

  const handleLogout = async () => {
    await dispatch(logout());
    navigate('/login', { replace: true });
  };

  return (
    <div style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', padding: 20, background: 'var(--color-bg, #f8fafc)' }}>
      <Card style={{ width: 'min(500px, 100%)', padding: 28, textAlign: 'center', display: 'grid', gap: 14, justifyItems: 'center' }}>
        {isRejected ? (
          <XCircle size={46} color="var(--color-danger, #dc2626)" />
        ) : (
          <Clock size={46} color="var(--color-warning, #f59e0b)" />
        )}

        <StatusBadge
          status={isRejected ? 'rejected' : 'pending'}
          label={isRejected ? 'Application Rejected' : 'Pending Admin Approval'}
        />

        <h1 style={{ margin: 0, fontSize: 22 }}>
          {isRejected ? 'Instructor application was not approved' : 'Your instructor account is under review'}
        </h1>

        <p className="small muted" style={{ margin: 0, maxWidth: 400 }}>
          {isRejected
            ? 'Unfortunately, your instructor application was rejected by the administration team. Please contact support if you believe this was a mistake.'
            : `Thanks for applying, ${user.name}. Our admin team is reviewing your profile${user.specialization ? ` (${user.specialization})` : ''}. Once approved, you'll have full access to the Instructor Panel.`}
        </p>

        <div className="row" style={{ gap: 10, marginTop: 8, flexWrap: 'wrap', justifyContent: 'center' }}>
          {!isRejected && (
            <Button onClick={handleRefresh} disabled={checking}>
              <RefreshCw size={15} /> {checking ? 'Checking...' : 'Check approval status'}
            </Button>
          )}
          <Button variant="ghost" onClick={handleLogout}>
            <LogOut size={15} /> Sign out
          </Button>
        </div>
      </Card>
    </div>
  );
}