import {
  LayoutDashboard, BookOpen, ClipboardList, Award, Sparkles, Receipt, Settings,
} from 'lucide-react';

export const STUDENT_BASE = '/student';

// Where a signed-out student is sent. The shared login page will be added with the public pages.
export const STUDENT_LOGIN_PATH = '/login';

export const STUDENT_PAGES = {
  dashboard: { label: 'Dashboard', path: '/student', icon: LayoutDashboard, end: true, description: 'Your learning at a glance: progress, next lessons, upcoming assessments and latest scores.' },
  courses: { label: 'My Courses', path: '/student/courses', icon: BookOpen, description: 'Courses you are enrolled in and where you stopped.' },
  assessments: { label: 'Assessments', path: '/student/assessments', icon: ClipboardList, description: 'Quizzes and assignments from your courses.' },
  results: { label: 'Results & Feedback', path: '/student/results', icon: Award, description: 'Grades and feedback approved by your instructors.' },
  aiAssistant: { label: 'AI Assistant', path: '/student/ai-assistant', icon: Sparkles, description: 'Ask the AI Freelance Advisor about clients, pricing and proposals.' },
  purchases: { label: 'Purchase History', path: '/student/purchases', icon: Receipt, description: 'Your course payments and their status.' },
  profile: { label: 'Profile & Settings', path: '/student/profile', icon: Settings, description: 'Your name, bio, photo and password.' },
};

// Sidebar items, in order.
export const STUDENT_NAV = Object.values(STUDENT_PAGES).map((p) => ({ to: p.path, label: p.label, icon: p.icon, end: p.end }));
