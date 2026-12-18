import { lazy, Suspense } from 'react';
import { Route, Routes } from 'react-router-dom';
import InstructorLayout from '../layouts/InstructorLayout';
import { PageLoader } from '../components/common/Feedback';
import assessmentRoutes from './InstructorAssessmentRoutes';

const Dashboard = lazy(() => import('../pages/instructor/Dashboard'));
const AiGenerator = lazy(() => import('../pages/instructor/AiGenerator'));
const MyStudents = lazy(() => import('../pages/instructor/MyStudents'));
const StudentDetails = lazy(() => import('../pages/instructor/StudentDetails'));
const NotFoundPage = lazy(() => import('../pages/errors/NotFoundPage'));
const Profile = lazy(() => import('../pages/instructor/Profile'));

export default function InstructorRoutes() {
  return (
    <Suspense fallback={<PageLoader />}>
      <Routes>
        <Route element={<InstructorLayout />}>
          <Route index element={<Dashboard />} />
          <Route path="courses" element={<ComingSoon page={INSTRUCTOR_PAGES.courses} />} />
          <Route path="assessments" element={<ComingSoon page={INSTRUCTOR_PAGES.assessments} />} />
          <Route path="ai-generator" element={<AiGenerator />} />
          <Route path="submissions" element={<ComingSoon page={INSTRUCTOR_PAGES.submissions} />} />
          <Route path="students" element={<MyStudents />} />
          <Route path="students/:id" element={<StudentDetails />} />
          <Route path="reviews" element={<ComingSoon page={INSTRUCTOR_PAGES.reviews} />} />
          <Route path="profile" element={<ComingSoon page={INSTRUCTOR_PAGES.profile} />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </Suspense>
  );
}
