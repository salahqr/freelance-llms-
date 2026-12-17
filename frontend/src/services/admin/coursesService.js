import api, { unwrap, unwrapPage } from '../api';
import { ADMIN_PREFIX, cleanParams, adminApi } from './adminClient';

const path = ADMIN_PREFIX + '/courses';

export const coursesService = {
  list: (params, signal) => unwrapPage(api.get(path, { params: cleanParams(params), signal })),
  get: (id, signal) => unwrap(api.get(path + '/' + id, { signal })),
  unpublish: (id) => adminApi.patch('/courses/' + id + '/unpublish'),
};
