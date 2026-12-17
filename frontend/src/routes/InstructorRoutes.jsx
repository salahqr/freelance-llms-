import { lazy, Suspense } from 'react';
import { Navigate, NavLink, Outlet, Route, Routes } from 'react-router-dom';
import { Users, BarChart3 } from 'lucide-react';
import { PageLoader } from '../components/common/Feedback';

const MyStudents = lazy(() => import('../pages/instructor/MyStudents'));
const StudentDetails = lazy(() => import('../pages/instructor/StudentDetails'));
const Analytics = lazy(() => import('../pages/instructor/Analytics'));
const NotFoundPage = lazy(() => import('../pages/errors/NotFoundPage'));

function InstructorShell() {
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
        <NavLink to="/instructor/students" style={linkStyle}>
          <Users size={16} /> My Students
        </NavLink>
        <NavLink to="/instructor/analytics" style={linkStyle}>
          <BarChart3 size={16} /> Analytics & Earnings
        </NavLink>
      </nav>
      <Outlet />
    </div>
  );
}

export default function InstructorRoutes() {
  return (
    <Suspense fallback={<PageLoader />}>
      <Routes>
        <Route element={<InstructorShell />}>
          <Route index element={<Navigate to="students" replace />} />
          <Route path="students" element={<MyStudents />} />
          <Route path="students/:id" element={<StudentDetails />} />
          <Route path="analytics" element={<Analytics />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </Suspense>
  );
}