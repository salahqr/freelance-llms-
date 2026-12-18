import { lazy } from 'react';
import { Route, Routes } from 'react-router-dom';
import PublicLayout from '../layouts/PublicLayout';
import NotFoundPage from '../pages/public/NotFoundPage';

const Home = lazy(() => import('../pages/public/Home'));
const Courses = lazy(() => import('../pages/public/Courses'));
const CourseDetails = lazy(() => import('../pages/public/CourseDetails'));
const Instructors = lazy(() => import('../pages/public/Instructors'));
const InstructorProfile = lazy(() => import('../pages/public/InstructorProfile'));
const AiAssistant = lazy(() => import('../pages/public/AiAssistant'));
const About = lazy(() => import('../pages/public/About'));
const BecomeInstructor = lazy(() => import('../pages/public/BecomeInstructor'));

// Public website (no login needed). Paths: see config/publicNavigation.js.
export default function PublicRoutes() {
  return (
    <Routes>
      <Route element={<PublicLayout />}>
        <Route index element={<Home />} />
        <Route path="courses" element={<Courses />} />
        <Route path="courses/:id" element={<CourseDetails />} />
        <Route path="instructors" element={<Instructors />} />
        <Route path="instructors/:id" element={<InstructorProfile />} />
        <Route path="ai-assistant" element={<AiAssistant />} />
        <Route path="about" element={<About />} />
        <Route path="become-instructor" element={<BecomeInstructor />} />

        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
