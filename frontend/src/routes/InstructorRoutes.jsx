import assessmentRoutes from './InstructorAssessmentRoutes';
import { lazy, Suspense } from 'react';
import { Route, Routes } from 'react-router-dom';
import InstructorLayout from '../layouts/InstructorLayout';
import { INSTRUCTOR_PAGES } from '../config/instructorNavigation';
import { Card } from '../components/common';
import { PageLoader } from '../components/common/Feedback';

const Dashboard = lazy(() => import('../pages/instructor/Dashboard'));
const AiGenerator = lazy(() => import('../pages/instructor/AiGenerator'));
const MyStudents = lazy(() => import('../pages/instructor/MyStudents'));
const StudentDetails = lazy(() => import('../pages/instructor/StudentDetails'));
const NotFoundPage = lazy(() => import('../pages/errors/NotFoundPage'));
const Profile = lazy(() => import('../pages/instructor/Profile'));

function ComingSoon({ page }) {
  return (
    <Card style={{ padding: 28 }}>
      <h1 style={{ margin: '0 0 6px', fontSize: 22 }}>{page.label}</h1>
      <p className="small muted" style={{ margin: 0 }}>{page.description}</p>
    </Card>
  );
}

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
