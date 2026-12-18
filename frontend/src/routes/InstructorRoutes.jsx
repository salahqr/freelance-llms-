import { lazy } from 'react';
import { Route, Routes } from 'react-router-dom';
import InstructorLayout from '../layouts/InstructorLayout';
import NotFoundPage from '../pages/errors/NotFoundPage';

const Dashboard = lazy(() => import('../pages/instructor/Dashboard'));
const Courses = lazy(() => import('../pages/instructor/Courses'));
const CourseForm = lazy(() => import('../pages/instructor/CourseForm'));
const CourseManage = lazy(() => import('../pages/instructor/CourseManage'));
const LessonForm = lazy(() => import('../pages/instructor/LessonForm'));
const AssessmentEditor = lazy(() => import('../pages/instructor/AssessmentEditor'));
const Assessments = lazy(() => import('../pages/instructor/Assessments'));
const Submissions = lazy(() => import('../pages/instructor/Submissions'));
const Students = lazy(() => import('../pages/instructor/Students'));
const Reviews = lazy(() => import('../pages/instructor/Reviews'));
const Profile = lazy(() => import('../pages/instructor/Profile'));

// Paths are relative to /instructor (see config/instructorNavigation.js).
export default function InstructorRoutes() {
  return (
    <Routes>
      <Route element={<InstructorLayout />}>
        <Route index element={<Dashboard />} />
        <Route path="courses" element={<Courses />} />
        <Route path="courses/new" element={<CourseForm />} />
        <Route path="courses/:id/edit" element={<CourseForm />} />
        <Route path="courses/:id" element={<CourseManage />} />
        <Route path="courses/:courseId/lessons/new" element={<LessonForm />} />
        <Route path="lessons/:lessonId/edit" element={<LessonForm />} />
        <Route path="assessments/new" element={<AssessmentEditor />} />
        <Route path="assessments/:id/edit" element={<AssessmentEditor />} />
        <Route path="assessments" element={<Assessments />} />
        <Route path="submissions" element={<Submissions />} />
        <Route path="students" element={<Students />} />
        <Route path="reviews" element={<Reviews />} />
        <Route path="profile" element={<Profile />} />

        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
