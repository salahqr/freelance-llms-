import { instructorApi } from './instructorClient';

export const instructorAnalyticsService = {
  get: (params) => instructorApi.get('/analytics', params),
};