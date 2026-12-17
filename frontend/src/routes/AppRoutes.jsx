import { lazy, Suspense } from 'react';
import { Route, Routes } from 'react-router-dom';
import { ProtectedRoute, GuestRoute } from './guards';
import { PageLoader } from '../components/common/Feedback';
import { INSTRUCTOR_LOGIN_PATH } from '../config/instructorNavigation';
import { STUDENT_LOGIN_PATH } from '../config/studentNavigation';

const Login = lazy(() => import('../pages/auth/Login'));
const Register = lazy(() => import('../pages/auth/Register'));
const ForgotPassword = lazy(() => import('../pages/auth/ForgotPassword'));
const ResetPassword = lazy(() => import('../pages/auth/ResetPassword'));
const InstructorPending = lazy(() => import('../pages/auth/InstructorPending'));

const Checkout = lazy(() => import('../pages/student/Checkout'));
const PaymentResult = lazy(() => import('../pages/student/PaymentResult'));

const AdminLogin = lazy(() => import('../pages/admin/AdminLogin'));
const AdminRoutes = lazy(() => import('./AdminRoutes'));
const InstructorRoutes = lazy(() => import('./InstructorRoutes'));
const StudentRoutes = lazy(() => import('./StudentRoutes'));
const PublicRoutes = lazy(() => import('./PublicRoutes'));
const UnauthorizedPage = lazy(() => import('../pages/errors/UnauthorizedPage'));

export default function AppRoutes() {
  return (
    <Suspense fallback={<PageLoader />}>
      <Routes>
        <Route path="/unauthorized" element={<UnauthorizedPage />} />

        <Route element={<GuestRoute />}>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/reset-password" element={<ResetPassword />} />
          <Route path="/admin/login" element={<AdminLogin />} />
        </Route>

        <Route element={<ProtectedRoute roles={['admin']} loginPath="/admin/login" />}>
          <Route path="/admin/*" element={<AdminRoutes />} />
        </Route>

        <Route element={<ProtectedRoute roles={['teacher']} loginPath={INSTRUCTOR_LOGIN_PATH} />}>
          <Route path="/instructor/pending" element={<InstructorPending />} />
        </Route>

        <Route element={<ProtectedRoute roles={['teacher']} requireApproved loginPath={INSTRUCTOR_LOGIN_PATH} />}>
          <Route path="/instructor/*" element={<InstructorRoutes />} />
        </Route>

        <Route element={<ProtectedRoute roles={['student']} loginPath={STUDENT_LOGIN_PATH} />}>
          <Route path="/checkout/:courseId" element={<Checkout />} />
          <Route path="/payment/result" element={<PaymentResult />} />
          <Route path="/student/*" element={<StudentRoutes />} />
        </Route>

        {/* Public website: "/", /courses, /instructors... (also shows Not Found for unknown paths) */}
        <Route path="/*" element={<PublicRoutes />} />
      </Routes>
    </Suspense>
  );
}