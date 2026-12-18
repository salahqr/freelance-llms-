import { publicApi } from './publicClient';

export const catalogService = {
  courses: async (params, signal) => {
    const response = await publicApi.list('/courses', params, { signal });
    return { data: response.data?.courses || [], meta: response.data?.meta || null };
  },
  course: (id, signal) => publicApi.get(`/courses/${id}`, undefined, { signal }),
};
