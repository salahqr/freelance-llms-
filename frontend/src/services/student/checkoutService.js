import { studentApi } from './studentClient';

export const studentCheckoutService = {
  getCourse: (courseId) => studentApi.get(`/checkout/course/${courseId}`),

  createSession: ({ course_id, currency }) =>
    studentApi.post('/checkout/session', { course_id, ...(currency ? { currency } : {}) }),

  verifySession: (sessionId) =>
    studentApi.post('/checkout/verify', { session_id: sessionId }),
};