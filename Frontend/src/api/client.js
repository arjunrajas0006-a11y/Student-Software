import axios from 'axios';

const baseURL = (import.meta.env.VITE_API_BASE_URL || '/api/v1').replace(/\/$/, '');
const mediaRoot = baseURL.replace(/\/api\/v1$/i, '');
export const TOKEN_KEY = 'student_software_token';

export const api = axios.create({ baseURL, timeout: 30000, headers: { Accept: 'application/json' } });

api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && !/\/auth\/log(in|out)$/.test(error.config?.url || '')) {
      window.dispatchEvent(new Event('app:session-expired'));
    }
    return Promise.reject(error);
  },
);

export const unwrap = (response) => response?.data?.data;

export function getErrorMessage(error) {
  if (error?.response?.data?.message) return error.response.data.message;
  if (error?.response) return 'The server is not available. Please try again.';
  if (error?.isAxiosError) return 'No connection to the server. Check your internet and try again.';
  return error?.message || 'Something went wrong. Please try again.';
}

export async function uploadImage(file, folder) {
  const form = new FormData();
  form.append('file', file);
  form.append('folder', folder);
  return unwrap(await api.post('/uploads', form)).file_path;
}

export const mediaUrl = (path) => (!path || /^https:\/\//.test(path) ? path || '' : `${mediaRoot}/uploads/${path}`);
