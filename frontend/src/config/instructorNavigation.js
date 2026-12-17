import {
  LayoutDashboard, BookOpen, ClipboardList, Wand2, Inbox, Users, Star, Settings,
} from 'lucide-react';

export const INSTRUCTOR_BASE = '/instructor';

// Where a signed-out instructor is sent. The shared login page will be added with the public pages.
export const INSTRUCTOR_LOGIN_PATH = '/login';

export const INSTRUCTOR_PAGES = {
  dashboard: { label: 'Dashboard', path: '/instructor', icon: LayoutDashboard, end: true, description: 'Your teaching at a glance: courses, students, earnings, scores and recent activity.' },
  courses: { label: 'My Courses', path: '/instructor/courses', icon: BookOpen, description: 'Create, edit and publish your courses and their lessons.' },
  assessments: { label: 'Assessments', path: '/instructor/assessments', icon: ClipboardList, description: 'Quizzes and assignments for your lessons, including AI-generated drafts.' },
  aiGenerator: { label: 'AI Generator', path: '/instructor/ai-generator', icon: Wand2, description: 'Generate quiz and assignment drafts from a lesson with Google Gemini, then review and edit them.' },
  submissions: { label: 'Submissions', path: '/instructor/submissions', icon: Inbox, description: 'Review student work, use AI-assisted suggestions and approve final grades.' },
  students: { label: 'My Students', path: '/instructor/students', icon: Users, description: 'Students enrolled in your courses and their progress.' },
  reviews: { label: 'Reviews', path: '/instructor/reviews', icon: Star, description: 'What students say about your courses and teaching (read only).' },
  profile: { label: 'Profile & Settings', path: '/instructor/profile', icon: Settings, description: 'Your name, bio, photo and password.' },
};

// Sidebar items, in order.
export const INSTRUCTOR_NAV = Object.values(INSTRUCTOR_PAGES).map((p) => ({ to: p.path, label: p.label, icon: p.icon, end: p.end }));
