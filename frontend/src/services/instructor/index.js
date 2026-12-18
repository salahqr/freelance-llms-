// Instructor workspace: /api/instructor/* (routes/instructor.php).
// Every endpoint checks on the server that the record belongs to the signed-in instructor.
import { instructorApi, toPage } from './instructorClient';

export const courseService = {
  mine: (params) => instructorApi.get('/courses', params).then((d) => d.courses),
  manage: (id) => instructorApi.get(`/courses/${id}`),
  create: (payload) => instructorApi.post('/courses', payload),
  update: (id, payload) => instructorApi.put(`/courses/${id}`, payload),
  setPublished: (id, isPublished) => instructorApi.patch(`/courses/${id}/publish`, { is_published: isPublished }),
  remove: (id) => instructorApi.remove(`/courses/${id}`),
};

export const lessonService = {
  list: (courseId) => instructorApi.get(`/courses/${courseId}/lessons`).then((d) => d.lessons),
  get: (id) => instructorApi.get(`/lessons/${id}`),
  create: (courseId, payload) => instructorApi.post(`/courses/${courseId}/lessons`, payload),
  update: (id, payload) => instructorApi.put(`/lessons/${id}`, payload),
  setPublished: (id, isPublished) => instructorApi.patch(`/lessons/${id}/publish`, { is_published: isPublished }),
  remove: (id) => instructorApi.remove(`/lessons/${id}`),
  reorder: (courseId, order) => instructorApi.patch(`/courses/${courseId}/lessons/reorder`, { order }),
};

export { assessmentService, submissionService } from './assessmentService';

export const instructorService = {
  students: (params) => instructorApi.get('/students', params).then(toPage('students')),
  student: (id) => instructorApi.get(`/students/${id}`),
  analytics: (params) => instructorApi.get('/analytics', params),
};

export const dashboardService = {
  instructor: () => instructorApi.get('/dashboard'),
};

export const reviewService = {
  // {data: reviews[], meta, summary}
  instructorReviews: (params) => instructorApi.get('/reviews', params).then(toPage('reviews')),
};

// Google Gemini, called by Laravel (the key never reaches the browser).
export const aiService = {
  // Unsaved drafts {quiz, assignment, source}; the instructor edits and saves them.
  generateAssessment: (payload) => instructorApi.post('/assessments/generate', payload),
  // Saves a suggestion only (ai_suggested_grade, ai_feedback); the final grade is set by grade().
  suggestGrade: (submissionId) => instructorApi.post(`/submissions/${submissionId}/ai-grade`),
};
