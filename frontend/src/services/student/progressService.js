import { studentApi } from './studentClient';

export const studentProgressService = {
  get: (params) => studentApi.get('/progress', params),
};