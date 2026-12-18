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

export const assessmentService = {
  list: (params) => instructorApi.get('/assessments', params).then(toPage('assessments')),
  get: (id) => instructorApi.get(`/assessments/${id}`),
  create: (payload) => instructorApi.post('/assessments', payload),
  update: (id, payload) => instructorApi.put(`/assessments/${id}`, payload),
  setPublished: (id, isPublished) => instructorApi.patch(`/assessments/${id}/publish`, { is_published: isPublished }),
  remove: (id) => instructorApi.remove(`/assessments/${id}`),
};

export const submissionService = {
  list: (params) => instructorApi.get('/submissions', params).then(toPage('submissions')),
  get: (id) => instructorApi.get(`/submissions/${id}`),
  // The instructor's final decision: {status: 'graded'|'returned', grade, feedback, ai_feedback}.
  grade: (id, payload) => instructorApi.patch(`/submissions/${id}/grade`, payload),
};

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
