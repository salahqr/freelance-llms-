import DashboardShell, { PromoLink } from '../components/common/DashboardShell';
import { INSTRUCTOR_BASE, INSTRUCTOR_LOGIN_PATH, INSTRUCTOR_NAV } from '../config/instructorNavigation';

// Instructor workspace frame. The pages render inside it (see routes/InstructorRoutes.jsx).
export default function InstructorLayout() {
  return (
    <DashboardShell
      nav={INSTRUCTOR_NAV}
      basePath={INSTRUCTOR_BASE}
      loginPath={INSTRUCTOR_LOGIN_PATH}
      promo={<PromoLink title="AI Assessment Generator" text="Turn any lesson into a quiz or assignment draft in seconds." to="/instructor/ai-generator" label="Open the generator" />}
    />
  );
}
