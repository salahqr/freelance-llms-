import { adminApi } from './adminClient';

export const instructorsService = {
  list: (params, config) => adminApi.list('/instructors', params, config),

  get: (id) => adminApi.get(`/instructors/${id}`),

  updateApproval: (id, body) => adminApi.patch(`/instructors/${id}/approval`, body),

  updateStatus: (id, body) => adminApi.patch(`/instructors/${id}/status`, body),
};
