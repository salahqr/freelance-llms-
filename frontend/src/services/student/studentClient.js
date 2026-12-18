import api, { unwrap, unwrapPage } from '../api';

const cleanParams = (params = {}) => Object.fromEntries(
  Object.entries(params).filter(([, value]) => value !== undefined && value !== null && value !== ''),
);

export const STUDENT_PREFIX = '/student';

export const studentApi = {
  list: (path, params, config = {}) => unwrapPage(api.get(`${STUDENT_PREFIX}${path}`, { params: cleanParams(params), signal: config.signal })),
  get: (path, params, signal) => unwrap(api.get(`${STUDENT_PREFIX}${path}`, { params: cleanParams(params), signal })),
  post: (path, body) => unwrap(api.post(`${STUDENT_PREFIX}${path}`, body)),
  put: (path, body) => unwrap(api.put(`${STUDENT_PREFIX}${path}`, body)),
  patch: (path, body) => unwrap(api.patch(`${STUDENT_PREFIX}${path}`, body)),
  remove: (path) => api.delete(`${STUDENT_PREFIX}${path}`).then((res) => res.data),
};
