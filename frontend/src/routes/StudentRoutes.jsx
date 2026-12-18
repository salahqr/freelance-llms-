import { lazy } from 'react';
import { Route, Routes } from 'react-router-dom';
import StudentLayout from '../layouts/StudentLayout';
import NotFoundPage from '../pages/errors/NotFoundPage';
import assessmentRoutes from './StudentAssessmentRoutes';

const Dashboard = lazy(() => import('../pages/student/Dashboard'));
const MyCourses = lazy(() => import('../pages/student/MyCourses'));
const CourseLearning = lazy(() => import('../pages/student/CourseLearning'));
const Results = lazy(() => import('../pages/student/Results'));
const Progress = lazy(() => import('../pages/student/MyProgress'));
const AiAssistant = lazy(() => import('../pages/student/AiAssistant'));
const Purchases = lazy(() => import('../pages/student/Purchases'));
const Profile = lazy(() => import('../pages/student/Profile'));

export default function StudentRoutes() {
  return (
    <Routes>
      <Route element={<StudentLayout />}>
        <Route index element={<Dashboard />} />
        <Route path="courses" element={<MyCourses />} />
        <Route path="courses/:courseId/learn" element={<CourseLearning />} />
        {assessmentRoutes}
        <Route path="results" element={<Results />} />
        <Route path="progress" element={<Progress />} />
        <Route path="ai-assistant" element={<AiAssistant />} />
        <Route path="purchases" element={<Purchases />} />
        <Route path="profile" element={<Profile />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
