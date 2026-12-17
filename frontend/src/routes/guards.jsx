import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../hooks';
import { getHomePathForUser } from '../store/slices/authSlice';
import { PageLoader } from '../components/common/Feedback';

export function ProtectedRoute({ roles, requireApproved = false, loginPath = '/login' }) {
  const { user, initialized } = useAuth();
  const location = useLocation();
  if (!initialized) return <PageLoader />;
  if (!user) return <Navigate to={loginPath} replace state={{ from: location.pathname + location.search }} />;
  if (user.is_active === false) return <Navigate to="/unauthorized" replace />;
  if (roles && !roles.includes(user.role)) return <Navigate to="/unauthorized" replace />;
  if (requireApproved && user.role === 'teacher' && user.approval_status !== 'approved') {
    return <Navigate to="/instructor/pending" replace />;
  }
  return <Outlet />;
}

export function GuestRoute() {
  const { user, initialized } = useAuth();
  const location = useLocation();
  if (!initialized) return <PageLoader />;
  return user ? <Navigate to={location.state?.from || getHomePathForUser(user)} replace /> : <Outlet />;
}