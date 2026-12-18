import { instructorApi } from './instructorClient';

// Google Gemini, called by Laravel (the key never reaches the browser).
export const instructorAiService = {
  // Lesson picker for the generator: {courses: [{id, title, lessons: [{id, title, position, is_published}]}]}.
  sources: () => instructorApi.get('/assessments/generate/lessons').then((d) => d.courses),
  // The lesson content that will be analysed.
  lesson: (id) => instructorApi.get(`/assessments/generate/lessons/${id}`),
  // Unsaved drafts {quiz, assignment, source}; the instructor edits them before saving.
  generateAssessment: (payload) => instructorApi.post('/assessments/generate', payload),
  // Saves a reviewed draft through the assessments API (POST /api/instructor/assessments, assessment management).
  saveDraft: (payload) => instructorApi.post('/assessments', payload),
  // Saves a suggestion only (ai_suggested_grade, ai_feedback); the final grade is set by manual grading.
  suggestGrade: (submissionId) => instructorApi.post(`/submissions/${submissionId}/ai-grade`),
};
