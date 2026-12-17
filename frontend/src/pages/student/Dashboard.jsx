import StudentPagePlaceholder from '../../components/student/StudentPagePlaceholder';
import { STUDENT_PAGES } from '../../config/studentNavigation';

// TODO: build the student "dashboard" page here.
export default function Dashboard() {
  return <StudentPagePlaceholder page={STUDENT_PAGES.dashboard} />;
}
