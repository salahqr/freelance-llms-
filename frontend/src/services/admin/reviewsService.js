import api from '../api';
import { ADMIN_PREFIX, cleanParams } from './adminClient';

export const reviewsService = {
  getReviews: (type, params, signal) =>
    api.get(`${ADMIN_PREFIX}/reviews/${type}`, { params: cleanParams(params), signal }).then((res) => res.data.data),

  getReviewDetails: (type, id) =>
    api.get(`${ADMIN_PREFIX}/reviews/${type}/${id}`).then((res) => res.data.data),

  deleteReview: (type, id) =>
    api.delete(`${ADMIN_PREFIX}/reviews/${type}/${id}`).then((res) => res.data),
};
