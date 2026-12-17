import { lazy, Suspense } from 'react';
import { Navigate, NavLink, Outlet, Route, Routes } from 'react-router-dom';
import { Award, TrendingUp } from 'lucide-react';
import { PageLoader } from '../components/common/Feedback';

const Results = lazy(() => import('../pages/student/Results'));
const MyProgress = lazy(() => import('../pages/student/MyProgress'));
const Checkout = lazy(() => import('../pages/student/Checkout'));
const NotFoundPage = lazy(() => import('../pages/errors/NotFoundPage'));

function StudentShell() {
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
        className="card row"
        style={{ gap: 8, padding: 10, marginBottom: 20, flexWrap: 'wrap' }}
      >
        <NavLink to="/student/results" style={linkStyle}>
          <Award size={16} /> Results & Feedback
        </NavLink>
        <NavLink to="/student/progress" style={linkStyle}>
          <TrendingUp size={16} /> My Progress
        </NavLink>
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