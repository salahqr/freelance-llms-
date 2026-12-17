import api, { unwrap, unwrapPage } from '../api';

export const STUDENT_PREFIX = '/student';

export const cleanParams = (params = {}) =>
  Object.fromEntries(Object.entries(params).filter(([, v]) => v !== '' && v !== null && v !== undefined));

export const studentApi = {
  list: (path, params, config = {}) =>
    unwrapPage(api.get(`${STUDENT_PREFIX}${path}`, { params: cleanParams(params), signal: config.signal })),

  get: (path, params) => unwrap(api.get(`${STUDENT_PREFIX}${path}`, { params: cleanParams(params) })),
  post: (path, body) => unwrap(api.post(`${STUDENT_PREFIX}${path}`, body)),
  put: (path, body) => unwrap(api.put(`${STUDENT_PREFIX}${path}`, body)),
  patch: (path, body) => unwrap(api.patch(`${STUDENT_PREFIX}${path}`, body)),
  remove: (path) => api.delete(`${STUDENT_PREFIX}${path}`),
};