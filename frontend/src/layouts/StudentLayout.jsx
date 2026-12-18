import { BookOpen } from 'lucide-react';
import DashboardShell from '../components/common/DashboardShell';

const nav = [{ to: '/student/courses', label: 'My Courses', icon: BookOpen }];

export default function StudentLayout() {
  return <DashboardShell nav={nav} basePath="/student" loginPath="/login" showProfile={false} />;
}
