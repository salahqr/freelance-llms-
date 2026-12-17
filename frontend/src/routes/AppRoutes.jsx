import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { ProtectedRoute, GuestRoute } from './guards';
import { PageLoader } from '../components/common/Feedback';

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
const UnauthorizedPage = lazy(() => import('../pages/errors/UnauthorizedPage'));
const NotFoundPage = lazy(() => import('../pages/errors/NotFoundPage'));

export default function AppRoutes() {
  return (
    <Suspense fallback={<PageLoader />}>
      <Routes>
        <Route path="/" element={<Navigate to="/login" replace />} />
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

        <Route element={<ProtectedRoute roles={['teacher']} loginPath="/login" />}>
          <Route path="/instructor/pending" element={<InstructorPending />} />
        </Route>

        <Route element={<ProtectedRoute roles={['teacher']} requireApproved loginPath="/login" />}>
          <Route path="/instructor/*" element={<InstructorRoutes />} />
        </Route>

        <Route element={<ProtectedRoute roles={['student']} loginPath="/login" />}>
          <Route path="/checkout/:courseId" element={<Checkout />} />
          <Route path="/payment/result" element={<PaymentResult />} />
          <Route path="/student/*" element={<StudentRoutes />} />
        </Route>

        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </Suspense>
  );
}