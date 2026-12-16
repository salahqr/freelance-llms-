import { adminApi } from './adminClient';

export const enrollmentsService = {
  list: (params) => adminApi.list('/enrollments', params),

  get: (id) => adminApi.get(`/enrollments/${id}`),
};
