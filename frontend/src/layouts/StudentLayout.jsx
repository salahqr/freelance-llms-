import DashboardShell, { PromoLink } from '../components/common/DashboardShell';
import { STUDENT_BASE, STUDENT_LOGIN_PATH, STUDENT_NAV } from '../config/studentNavigation';

// Student dashboard frame (same DashboardShell as the instructor). The pages render inside it (see routes/StudentRoutes.jsx).
export default function StudentLayout() {
  return (
    <DashboardShell
      nav={STUDENT_NAV}
      basePath={STUDENT_BASE}
      loginPath={STUDENT_LOGIN_PATH}
      promo={<PromoLink title="Stuck with a client?" text="Ask the AI Freelance Advisor for practical guidance." to="/student/ai-assistant" label="Ask the Advisor" />}
    />
  );
}
