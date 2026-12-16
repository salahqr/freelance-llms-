import { adminApi } from './adminClient';

export const studentsService = {
  list: (params) => adminApi.list('/students', params),

  get: (id) => adminApi.get(`/students/${id}`),

  updateStatus: (id, body) => adminApi.patch(`/students/${id}/status`, body),
};
