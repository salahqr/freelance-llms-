import { adminApi } from './adminClient';

export const instructorsService = {
  list: (params) => adminApi.list('/instructors', params),

  get: (id) => adminApi.get(`/instructors/${id}`),

  updateApproval: (id, body) => adminApi.patch(`/instructors/${id}/approval`, body),
};
