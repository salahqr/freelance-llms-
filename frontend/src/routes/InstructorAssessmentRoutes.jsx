import { lazy } from 'react';
import { Route } from 'react-router-dom';

const Assessments = lazy(() => import('../pages/instructor/Assessments'));
const AssessmentEditor = lazy(() => import('../pages/instructor/AssessmentEditor'));
const Submissions = lazy(() => import('../pages/instructor/Submissions'));
const SubmissionDetail = lazy(() => import('../pages/instructor/SubmissionDetail'));

const AssessmentRoutes = (
  <>
    <Route path="assessments" element={<Assessments />} />
    <Route path="assessments/new" element={<AssessmentEditor />} />
    <Route path="assessments/:id/edit" element={<AssessmentEditor />} />
    <Route path="submissions" element={<Submissions />} />
    <Route path="submissions/:id" element={<SubmissionDetail />} />
  </>
);

export default AssessmentRoutes;
