import api, { unwrap, unwrapPage } from '../api';
import { ADMIN_PREFIX, cleanParams } from './adminClient';

const path = ADMIN_PREFIX + '/enrollments';

export const enrollmentsService = {
  list: (params, signal) => unwrapPage(api.get(path, { params: cleanParams(params), signal })),
  get: (id, signal) => unwrap(api.get(path + '/' + id, { signal })),
};
