import api from '../api';
import { ADMIN_PREFIX, cleanParams } from './adminClient';

const get = (path, params, signal) =>
  api.get(`${ADMIN_PREFIX}${path}`, { params: cleanParams(params), signal }).then((res) => res.data.data);

export const dashboardService = {
  getAdminDashboard: (params, signal) => get('/dashboard', params, signal),
  getTopCourses: (params, signal) => get('/dashboard/top-courses', params, signal),
};
