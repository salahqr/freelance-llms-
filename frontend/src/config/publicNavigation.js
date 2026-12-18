export const PUBLIC_PAGES = {
  home: { label: 'Home', path: '/', end: true, description: 'Landing page: what LanceHub teaches, featured courses and how it works.' },
  courses: { label: 'Courses', path: '/courses', description: 'Browse, search and filter all published courses.' },
  instructors: { label: 'Instructors', path: '/instructors', description: 'Meet the approved instructors and their courses.' },
  aiAssistant: { label: 'AI Assistant', path: '/ai-assistant', description: 'What the AI Freelance Advisor can help with.' },
  about: { label: 'About Us', path: '/about', description: 'Our mission, how the platform works and frequently asked questions.' },
  becomeInstructor: { label: 'Become an Instructor', path: '/become-instructor', description: 'Why and how to teach on LanceHub.' },

  // Detail pages (not in the top menu)
  courseDetails: { label: 'Course details', path: '/courses/:id', description: 'One course: description, lessons, instructor and reviews.' },
  instructorProfile: { label: 'Instructor profile', path: '/instructors/:id', description: 'One instructor: bio, courses and reviews.' },
};

// Top menu links, in order.
export const PUBLIC_NAV = [
  PUBLIC_PAGES.home, PUBLIC_PAGES.courses, PUBLIC_PAGES.instructors, PUBLIC_PAGES.aiAssistant, PUBLIC_PAGES.about, PUBLIC_PAGES.becomeInstructor,
].map((p) => ({ to: p.path, label: p.label, end: p.end }));
