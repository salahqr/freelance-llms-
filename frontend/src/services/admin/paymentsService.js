import { adminApi } from './adminClient';

export const paymentsService = {
  list: (params) => adminApi.list('/payments', params),

  get: (id) => adminApi.get(`/payments/${id}`),
};
