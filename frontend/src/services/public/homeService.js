import { publicApi } from './publicClient';

export const homeService = {
  get: () => publicApi.get('/home'),
};
