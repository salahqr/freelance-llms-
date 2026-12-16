import { adminApi } from './adminClient';

export const coursesService = {
  list: (params) => adminApi.list('/courses', params),

  get: (id) => adminApi.get(`/courses/${id}`),
};
