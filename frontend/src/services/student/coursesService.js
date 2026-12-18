import { studentApi } from './studentClient';

export const coursesService = {
  // My courses
  getEnrollments: (params) => studentApi.get('/enrollments', params).then((d) => d.enrollments),
  enrollFree: (courseId) => studentApi.post('/enrollments', { course_id: courseId }),

  // Course player
  getLearning: (courseId) => studentApi.get(`/courses/${courseId}/learn`),
  saveWatchTime: (lessonId, watchedSeconds) => studentApi.patch(`/lessons/${lessonId}/progress`, { watched_seconds: watchedSeconds }),
  completeLesson: (lessonId) => studentApi.post(`/lessons/${lessonId}/complete`),
};
