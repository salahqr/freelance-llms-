import { adminApi } from './adminClient';

export const reviewsService = {
  list: (params) => adminApi.list('/reviews', params),

  remove: (type, id) => adminApi.remove(`/reviews/${type}/${id}`),
};
