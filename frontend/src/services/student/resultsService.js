import { studentApi } from './studentClient';

export const studentResultsService = {
  list: (params) => studentApi.list('/results', params),
  get: (id) => studentApi.get(`/results/${id}`),
};