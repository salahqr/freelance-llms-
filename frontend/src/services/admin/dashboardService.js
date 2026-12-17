import { adminApi } from './adminClient';

export const dashboardService = {
  overview: (params) => adminApi.get('/dashboard', params),
};
