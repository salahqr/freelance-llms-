import { lazy, Suspense } from 'react';
import { Navigate, NavLink, Outlet, Route, Routes, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { Award, LogOut, TrendingUp } from 'lucide-react';
import { Button } from '../components/common';
import { Avatar } from '../components/common/Media';
import { PageLoader } from '../components/common/Feedback';
import { logout, selectUser } from '../store/slices/authSlice';

const Results = lazy(() => import('../pages/student/Results'));
const MyProgress = lazy(() => import('../pages/student/MyProgress'));
const Checkout = lazy(() => import('../pages/student/Checkout'));
const NotFoundPage = lazy(() => import('../pages/errors/NotFoundPage'));

function StudentShell() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const user = useSelector(selectUser);

  const handleLogout = async () => {
    await dispatch(logout());
    navigate('/login', { replace: true });
  };

  const linkStyle = ({ isActive }) => ({
    display: 'inline-flex',
    alignItems: 'center',
    gap: 8,
    padding: '8px 14px',
    borderRadius: 10,
    fontWeight: 600,
    fontSize: 14,
    textDecoration: 'none',
    color: isActive ? '#fff' : 'var(--color-text, #1e293b)',
    background: isActive ? 'var(--color-primary, #4f46e5)' : 'transparent',
  });

  return (
    <div style={{ maxWidth: 1240, margin: '0 auto', padding: '24px 20px' }}>
      <nav
        className="card row between"
        style={{ gap: 12, padding: 10, marginBottom: 20, flexWrap: 'wrap' }}
      >
        <div className="row" style={{ gap: 8, flexWrap: 'wrap' }}>
          <NavLink to="/student/results" style={linkStyle}>
            <Award size={16} /> Results & Feedback
          </NavLink>
          <NavLink to="/student/progress" style={linkStyle}>
            <TrendingUp size={16} /> My Progress
          </NavLink>
        </div>

        <div className="row" style={{ gap: 10 }}>
          {user && (
            <div className="row" style={{ gap: 8 }}>
              <Avatar src={user.avatar} name={user.name} size={32} />
              <div style={{ lineHeight: 1.2 }}>
                <div className="strong xs">{user.name}</div>
                <div className="xs muted">{user.email}</div>
              </div>
            </div>
          )}
          <Button variant="ghost" size="sm" onClick={handleLogout}>
            <LogOut size={15} /> Sign out
          </Button>
        </div>
      </nav>
      <Outlet />
    </div>
  );
}

export default function StudentRoutes() {
  return (
    <Suspense fallback={<PageLoader />}>
      <Routes>
        <Route element={<StudentShell />}>
          <Route index element={<Navigate to="progress" replace />} />
          <Route path="results" element={<Results />} />
          <Route path="progress" element={<MyProgress />} />
          <Route path="checkout/:courseId" element={<Checkout />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </Suspense>
  );
}