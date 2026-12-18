import { lazy } from 'react';
import { Route } from 'react-router-dom';

const Assessments = lazy(() => import('../pages/student/Assessments'));
const TakeQuiz = lazy(() => import('../pages/student/TakeQuiz'));
const Assignment = lazy(() => import('../pages/student/Assignment'));

const AssessmentRoutes = (
  <>
    <Route path="assessments" element={<Assessments />} />
    <Route path="assessments/:id/quiz" element={<TakeQuiz />} />
    <Route path="assessments/:id/assignment" element={<Assignment />} />
  </>
);

export default AssessmentRoutes;
