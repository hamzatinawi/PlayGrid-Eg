import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('playgrid_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      const hadToken = Boolean(localStorage.getItem('playgrid_token'));
      if (hadToken) {
        localStorage.removeItem('playgrid_token');
        localStorage.removeItem('playgrid_user');
        window.dispatchEvent(new CustomEvent('playgrid:auth-expired'));
      }
    }
    return Promise.reject(error);
  }
);

export default api;
