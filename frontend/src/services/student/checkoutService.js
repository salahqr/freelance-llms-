import { studentApi } from './studentClient';

export const studentCheckoutService = {
  checkout: ({ course_id, payment_method, currency = 'JOD' }) =>
    studentApi.post('/checkout', { course_id, payment_method, currency }),
};