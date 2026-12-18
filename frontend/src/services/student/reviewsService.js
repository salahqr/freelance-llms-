import { studentApi } from './studentClient';

export const reviewsService = {
  saveCourseReview: (courseId, payload) => studentApi.put(`/courses/${courseId}/review`, payload),
  saveInstructorReview: (teacherId, payload) => studentApi.put(`/instructors/${teacherId}/review`, payload),
};
