import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { ProtectedRoute, GuestRoute } from './guards';
import { PageLoader } from '../components/common/Feedback';
import { INSTRUCTOR_LOGIN_PATH } from '../config/instructorNavigation';

const AdminLogin = lazy(() => import('../pages/admin/AdminLogin'));
const AdminRoutes = lazy(() => import('./AdminRoutes'));
const InstructorRoutes = lazy(() => import('./InstructorRoutes'));
const StudentRoutes = lazy(() => import('./StudentRoutes'));
const Login = lazy(() => import('../pages/auth/Login'));
const InstructorPending = lazy(() => import('../pages/instructor/InstructorPending'));
const UnauthorizedPage = lazy(() => import('../pages/errors/UnauthorizedPage'));
const NotFoundPage = lazy(() => import('../pages/errors/NotFoundPage'));

export default function AppRoutes() {
  return (
    <Suspense fallback={<PageLoader />}>
      <Routes>
        <Route path="/" element={<Navigate to="/admin" replace />} />
        <Route path="/unauthorized" element={<UnauthorizedPage />} />

        <Route element={<GuestRoute />}>
          <Route path="/admin/login" element={<AdminLogin />} />
          <Route path="/login" element={<Login />} />
        </Route>

        <Route element={<ProtectedRoute roles={['admin']} loginPath="/admin/login" />}>
          <Route path="/admin/*" element={<AdminRoutes />} />
        </Route>

        <Route element={<ProtectedRoute roles={['teacher']} loginPath={INSTRUCTOR_LOGIN_PATH} />}>
          <Route path="/instructor/pending" element={<InstructorPending />} />
        </Route>

        <Route element={<ProtectedRoute roles={['teacher']} loginPath={INSTRUCTOR_LOGIN_PATH} requireApproved />}>
          <Route path="/instructor/*" element={<InstructorRoutes />} />
        </Route>

        <Route element={<ProtectedRoute roles={['student']} />}>
          <Route path="/student/*" element={<StudentRoutes />} />
        </Route>

        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </Suspense>
  );
}
