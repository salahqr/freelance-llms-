import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || '/api',
  headers: { Accept: 'application/json', 'X-Requested-With': 'XMLHttpRequest' },
  withCredentials: true,
  withXSRFToken: true,
  xsrfCookieName: 'XSRF-TOKEN',
  xsrfHeaderName: 'X-XSRF-TOKEN',
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (axios.isCancel(error)) return Promise.reject({ status: 0, canceled: true, message: 'Request canceled.', errors: {} });
    const status = error.response?.status || 0;
    const normalized = {
      status,
      message: error.response?.data?.message || (status ? 'Something went wrong. Please try again.' : 'Network error. Check your connection.'),
      errors: error.response?.data?.errors || {},
    };
    if (status === 401) window.dispatchEvent(new CustomEvent('lancehub:unauthorized'));
    return Promise.reject(normalized);
  },
);

export const ensureCsrfCookie = () => axios.get('/sanctum/csrf-cookie', { withCredentials: true });

export const unwrap = (promise) => promise.then((res) => res.data.data);
export const unwrapPage = (promise) => promise.then((res) => res.data);

export const fieldErrors = (error) =>
  Object.fromEntries(Object.entries(error?.errors || {}).map(([field, messages]) => [field, messages[0]]));

export default api;
