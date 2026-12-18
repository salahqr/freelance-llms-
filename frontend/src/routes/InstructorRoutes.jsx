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
const Courses = lazy(() => import('../pages/instructor/Courses'));
const CourseForm = lazy(() => import('../pages/instructor/CourseForm'));
const CourseManage = lazy(() => import('../pages/instructor/CourseManage'));
const LessonForm = lazy(() => import('../pages/instructor/LessonForm'));
const Reviews = lazy(() => import('../pages/instructor/Reviews'));

export default function InstructorRoutes() {
  return (
    <Suspense fallback={<PageLoader />}>
      <Routes>
        <Route element={<InstructorLayout />}>
          <Route index element={<Dashboard />} />
          <Route path="courses" element={<Courses />} />
          <Route path="courses/new" element={<CourseForm />} />
          <Route path="courses/:id/edit" element={<CourseForm />} />
          <Route path="courses/:id" element={<CourseManage />} />
          <Route path="courses/:courseId/lessons/new" element={<LessonForm />} />
          <Route path="lessons/:lessonId/edit" element={<LessonForm />} />
          {assessmentRoutes}
          <Route path="ai-generator" element={<AiGenerator />} />
          <Route path="students" element={<MyStudents />} />
          <Route path="students/:id" element={<StudentDetails />} />
          <Route path="reviews" element={<Reviews />} />
          <Route path="profile" element={<Profile />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </Suspense>
  );
}
