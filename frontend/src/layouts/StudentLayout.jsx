import DashboardShell from '../components/common/DashboardShell';
import { STUDENT_BASE, STUDENT_LOGIN_PATH, STUDENT_NAV } from '../config/studentNavigation';

export default function StudentLayout() {
  return <DashboardShell nav={STUDENT_NAV} basePath={STUDENT_BASE} loginPath={STUDENT_LOGIN_PATH} />;
}
