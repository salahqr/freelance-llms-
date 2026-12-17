import { instructorApi } from './instructorClient';

export const instructorStudentsService = {
  list: (params) => instructorApi.list('/students', params),
  get: (id) => instructorApi.get(`/students/${id}`),
};