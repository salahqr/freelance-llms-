import {
  LayoutDashboard, GraduationCap, Presentation, BookOpen, ClipboardList, CreditCard, Star, UserRound,
} from 'lucide-react';

export const ADMIN_BASE = '/admin';

export const ADMIN_PAGES = {
  dashboard: { label: 'Dashboard', path: '/admin/dashboard', icon: LayoutDashboard, description: 'Platform overview: key numbers and recent activity.' },
  students: { label: 'Students', path: '/admin/students', icon: GraduationCap, description: 'Browse student accounts, their enrollments and account status.' },
  instructors: { label: 'Instructors', path: '/admin/instructors', icon: Presentation, description: 'Review instructor applications and manage approved instructors.' },
  courses: { label: 'Courses', path: '/admin/courses', icon: BookOpen, description: 'Monitor all courses, their status and performance.' },
  enrollments: { label: 'Enrollments', path: '/admin/enrollments', icon: ClipboardList, description: 'Track who is enrolled in which course and their progress.' },
  payments: { label: 'Payments', path: '/admin/payments', icon: CreditCard, description: 'View course payments, their status and refunds.' },
  reviews: { label: 'Reviews', path: '/admin/reviews', icon: Star, description: 'Moderate course and instructor reviews.' },
  profile: { label: 'Profile', path: '/admin/profile', icon: UserRound, description: 'Your name, email address and password.' },
};

export const ADMIN_NAV_SECTIONS = [
  { label: 'Overview', items: [ADMIN_PAGES.dashboard] },
  {
    label: 'Management',
    items: [ADMIN_PAGES.students, ADMIN_PAGES.instructors, ADMIN_PAGES.courses, ADMIN_PAGES.enrollments, ADMIN_PAGES.payments, ADMIN_PAGES.reviews],
  },
  { label: 'Account', items: [ADMIN_PAGES.profile] },
];

export function findAdminPage(pathname) {
  return Object.values(ADMIN_PAGES).find((p) => pathname === p.path || pathname.startsWith(`${p.path}/`)) || null;
}
