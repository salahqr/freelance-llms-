import api, { unwrap, unwrapPage } from '../api';
import { cleanParams } from '../admin/adminClient';

// Calls the public endpoints (/api/courses, /api/instructors, ...). No login needed.
// Same helpers as adminApi: list() returns the whole page {success, data}, get() returns data only.
export const publicApi = {
  list: (path, params, config = {}) => unwrapPage(api.get(path, { params: cleanParams(params), signal: config.signal })),

  get: (path, params, config = {}) => unwrap(api.get(path, { params: cleanParams(params), signal: config.signal })),
  post: (path, body) => unwrap(api.post(path, body)),
};
