import { lazy } from 'react';
import { Route, Routes } from 'react-router-dom';
import StudentLayout from '../layouts/StudentLayout';
import NotFoundPage from '../pages/errors/NotFoundPage';

const Dashboard = lazy(() => import('../pages/student/Dashboard'));
const MyCourses = lazy(() => import('../pages/student/MyCourses'));
const Assessments = lazy(() => import('../pages/student/Assessments'));
const Results = lazy(() => import('../pages/student/Results'));
const MyProgress = lazy(() => import('../pages/student/MyProgress'));
const Checkout = lazy(() => import('../pages/student/Checkout'));
const AiAssistant = lazy(() => import('../pages/student/AiAssistant'));
const Purchases = lazy(() => import('../pages/student/Purchases'));
const Profile = lazy(() => import('../pages/student/Profile'));

// Paths are relative to /student (see config/studentNavigation.js).
export default function StudentRoutes() {
  return (
    <Routes>
      <Route element={<StudentLayout />}>
        <Route index element={<Dashboard />} />
        <Route path="courses" element={<MyCourses />} />
        <Route path="assessments" element={<Assessments />} />
        <Route path="results" element={<Results />} />
        <Route path="progress" element={<MyProgress />} />
        <Route path="checkout/:courseId" element={<Checkout />} />
        <Route path="ai-assistant" element={<AiAssistant />} />
        <Route path="purchases" element={<Purchases />} />
        <Route path="profile" element={<Profile />} />

        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}