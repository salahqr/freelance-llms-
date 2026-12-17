import api, { unwrap, ensureCsrfCookie } from './api';

export const authService = {
  async login(credentials) {
    await ensureCsrfCookie();
    return unwrap(api.post('/auth/login', credentials));
  },

  async register(payload) {
    await ensureCsrfCookie();
    return unwrap(api.post('/auth/register', payload));
  },

  async forgotPassword(email) {
    await ensureCsrfCookie();
    const { data } = await api.post('/auth/forgot-password', { email });
    return data;
  },

  async resetPassword(payload) {
    await ensureCsrfCookie();
    const { data } = await api.post('/auth/reset-password', payload);
    return data;
  },

  me: () => unwrap(api.get('/auth/me')),

  logout: () => api.post('/auth/logout'),
};