import axios from "axios";
import config from '../config';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
  headers: {
    Accept: "application/json",
  },
});

// Attach token and handle FormData
api.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  // ✅ If data is FormData, remove Content-Type and let Axios set it
  if (config.data instanceof FormData) {
    delete config.headers['Content-Type'];
  } else {
    // ✅ For JSON requests, set Content-Type
    config.headers['Content-Type'] = 'application/json';
  }

  return config;
});

// Response interceptor
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      const currentPath = window.location.pathname;
      if (currentPath !== '/login' && currentPath !== '/') {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        localStorage.removeItem('settings');
        localStorage.removeItem('permissions');
        window.location.replace('/login');
      } else {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        localStorage.removeItem('settings');
        localStorage.removeItem('permissions');
      }
    }
    return Promise.reject(error);
  }
);

export default api;
