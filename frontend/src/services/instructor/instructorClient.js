import api, { unwrap, unwrapPage } from '../api';
import { cleanParams } from '../admin/adminClient';

export const INSTRUCTOR_PREFIX = '/instructor';

// Calls /api/instructor/* (Laravel checks the user is an approved instructor: middleware "instructor").
// Same helpers as adminApi: list() returns the whole page {success, data}, the others return data only.
export const instructorApi = {
  list: (path, params, config = {}) => unwrapPage(api.get(`${INSTRUCTOR_PREFIX}${path}`, { params: cleanParams(params), signal: config.signal })),

  get: (path, params) => unwrap(api.get(`${INSTRUCTOR_PREFIX}${path}`, { params: cleanParams(params) })),
  post: (path, body) => unwrap(api.post(`${INSTRUCTOR_PREFIX}${path}`, body)),
  put: (path, body) => unwrap(api.put(`${INSTRUCTOR_PREFIX}${path}`, body)),
  patch: (path, body) => unwrap(api.patch(`${INSTRUCTOR_PREFIX}${path}`, body)),
  remove: (path) => api.delete(`${INSTRUCTOR_PREFIX}${path}`),
};
