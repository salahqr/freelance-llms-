import { publicApi } from './publicClient';

export const directory = {
  instructors: (params) => publicApi.list('/instructors', params),
  instructor: (id) => publicApi.get('/instructors/' + id),
};
