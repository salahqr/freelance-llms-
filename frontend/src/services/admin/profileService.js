import api from '../api';
import { ADMIN_PREFIX } from './adminClient';

export const profileService = {
  update: (body) => api.put(`${ADMIN_PREFIX}/profile`, body).then((res) => res.data),

  updatePassword: (body) => api.put(`${ADMIN_PREFIX}/profile/password`, body).then((res) => res.data),
};
