import { studentApi } from './studentClient';

export const dashboardService = {
  getDashboard: (signal) => studentApi.get('/dashboard', {}, signal),
};
