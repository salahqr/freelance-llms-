import api, { unwrap, unwrapPage } from '../api';

const cleanParams = (params = {}) => Object.fromEntries(Object.entries(params).filter(([, value]) => value !== '' && value !== null && value !== undefined));

export const INSTRUCTOR_PREFIX = '/instructor';

// Same helpers as studentClient: every call goes through the shared Axios instance
// (Sanctum cookie + XSRF header) and returns the "data" part of {success, data}.
export const instructorApi = {
  list: (path, params, config = {}) => unwrapPage(api.get(`${INSTRUCTOR_PREFIX}${path}`, { params: cleanParams(params), signal: config.signal })),
  get: (path, params, signal) => unwrap(api.get(`${INSTRUCTOR_PREFIX}${path}`, { params: cleanParams(params), signal })),
  post: (path, body) => unwrap(api.post(`${INSTRUCTOR_PREFIX}${path}`, body)),
  put: (path, body) => unwrap(api.put(`${INSTRUCTOR_PREFIX}${path}`, body)),
  patch: (path, body) => unwrap(api.patch(`${INSTRUCTOR_PREFIX}${path}`, body)),
  remove: (path) => api.delete(`${INSTRUCTOR_PREFIX}${path}`).then((res) => res.data),
};

// Lists come back as {<items>: [...], meta}; the pages and <Pagination> use {data, meta}.
export const toPage = (key) => (d) => ({ ...d, data: d[key], meta: d.meta });
