import api, { unwrap, unwrapPage } from '../api';

export const ADMIN_PREFIX = '/admin';

export const cleanParams = (params = {}) =>
  Object.fromEntries(Object.entries(params).filter(([, v]) => v !== '' && v !== null && v !== undefined));

export const adminApi = {
  list: (path, params, config = {}) => unwrapPage(api.get(`${ADMIN_PREFIX}${path}`, { params: cleanParams(params), signal: config.signal })),

  get: (path, params) => unwrap(api.get(`${ADMIN_PREFIX}${path}`, { params: cleanParams(params) })),
  post: (path, body) => unwrap(api.post(`${ADMIN_PREFIX}${path}`, body)),
  put: (path, body) => unwrap(api.put(`${ADMIN_PREFIX}${path}`, body)),
  patch: (path, body) => unwrap(api.patch(`${ADMIN_PREFIX}${path}`, body)),
  remove: (path) => api.delete(`${ADMIN_PREFIX}${path}`),
};
