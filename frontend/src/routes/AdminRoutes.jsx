import { lazy } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import AdminLayout from '../layouts/AdminLayout';
import NotFoundPage from '../pages/errors/NotFoundPage';

const Dashboard = lazy(() => import('../pages/admin/Dashboard'));
const Students = lazy(() => import('../pages/admin/Students'));
const Instructors = lazy(() => import('../pages/admin/Instructors'));
const InstructorReview = lazy(() => import('../pages/admin/InstructorReview'));
const Courses = lazy(() => import('../pages/admin/Courses'));
const Enrollments = lazy(() => import('../pages/admin/Enrollments'));
const Payments = lazy(() => import('../pages/admin/Payments'));
const Reviews = lazy(() => import('../pages/admin/reviews/Reviews'));
const Profile = lazy(() => import('../pages/admin/Profile'));

export default function AdminRoutes() {
  return (
    <Routes>
      <Route element={<AdminLayout />}>
        <Route index element={<Navigate to="dashboard" replace />} />
        <Route path="dashboard" element={<Dashboard />} />
        <Route path="students" element={<Students />} />
        <Route path="instructors" element={<Instructors />} />
        <Route path="instructors/:id" element={<InstructorReview />} />
        <Route path="courses" element={<Courses />} />
        <Route path="enrollments" element={<Enrollments />} />
        <Route path="payments" element={<Payments />} />
        <Route path="reviews" element={<Reviews />} />
        <Route path="profile" element={<Profile />} />

        {/* <Route path="*" element={<Navigate to="dashboard" replace />} /> */}
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
