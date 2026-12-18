import { instructorApi } from './instructorClient';

export const courseService = {
  mine: () => instructorApi.get('/assessment-options'),
  manage: async (id) => (await courseService.mine()).find((course) => course.id === Number(id)),
};

export const assessmentService = {
  list: (params) => instructorApi.list('/assessments', params),
  get: (id) => instructorApi.get('/assessments/' + id),
  create: (draft) => instructorApi.post('/assessments', draft),
  update: (id, draft) => instructorApi.put('/assessments/' + id, draft),
  setPublished: (id, published) => instructorApi.patch('/assessments/' + id + '/visibility', { is_published: published }),
  remove: (id) => instructorApi.remove('/assessments/' + id),
};

export const submissionService = {
  list: (params) => instructorApi.list('/submissions', params),
  get: (id) => instructorApi.get('/submissions/' + id),
  grade: (id, body) => instructorApi.patch('/submissions/' + id + '/grade', body),
};
