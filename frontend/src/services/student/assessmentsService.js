import { studentApi } from './studentClient';

export const assessmentsService = {
  getAssessments: (params) => studentApi.get('/assessments', params),
  getAssessment: (id) => studentApi.get('/assessments/' + id),
  start: (id) => studentApi.post('/assessments/' + id + '/start'),
  submit: (id, body) => studentApi.post('/assessments/' + id + '/submit', body),
};
