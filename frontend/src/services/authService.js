import api, { unwrap, ensureCsrfCookie } from './api';

export const authService = {
  async login(credentials) {
    await ensureCsrfCookie();
    return unwrap(api.post('/auth/login', credentials));
  },

  me: () => unwrap(api.get('/auth/me')),

  logout: () => api.post('/auth/logout'),
};
