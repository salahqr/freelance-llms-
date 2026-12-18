import { lazy } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import StudentLayout from '../layouts/StudentLayout';
import NotFoundPage from '../pages/errors/NotFoundPage';

const MyCourses = lazy(() => import('../pages/student/MyCourses'));
const CourseLearning = lazy(() => import('../pages/student/CourseLearning'));

export default function StudentRoutes() {
  return (
    <Routes>
      <Route element={<StudentLayout />}>
        <Route index element={<Navigate to="courses" replace />} />
        <Route path="courses" element={<MyCourses />} />
        <Route path="courses/:courseId/learn" element={<CourseLearning />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
