import { instructorApi } from './instructorClient';

// GET /api/instructor/dashboard: stats, trends, course and assessment performance, recent activity and reviews.
export const instructorDashboardService = {
  get: () => instructorApi.get('/dashboard'),
};
