import axios from 'axios';

const resolveBackendUrl = (): string => {
    if (import.meta.env.VITE_BACKEND_URL) {
        return import.meta.env.VITE_BACKEND_URL;
    }
    if (import.meta.env.VITE_USE_PROXY === 'true' && import.meta.env.DEV) {
        return '';
    }
    const host =
        typeof window !== 'undefined' && window.location.hostname
            ? window.location.hostname === 'localhost'
                ? '127.0.0.1'
                : window.location.hostname
            : '127.0.0.1';
    return `http://${host}:8001`;
};

// export const BACKEND_URL = resolveBackendUrl();
export const BACKEND_URL = 'https://shasdev.client.elysiumproduct.com';

const axiosInstance = axios.create({
    baseURL: `${BACKEND_URL}/api`,
    timeout: 30000,
    headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
    },
});

// Request interceptor to add the auth token to every request
axiosInstance.interceptors.request.use(
    (config) => {
        const token = localStorage.getItem('token');
        if (token) {
            config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
    },
    (error) => {
        return Promise.reject(error);
    },
);

// Response interceptor to handle global errors
axiosInstance.interceptors.response.use(
    (response) => {
        return response;
    },
    (error) => {
        // Handle 401 Unauthorized globally
        if (error.response && error.response.status === 401) {
            localStorage.removeItem('token');
            localStorage.removeItem('user');

            // Avoid redirecting to login page if we are already on a public/auth-free page
            const publicPaths = ['/', '/customer_register', '/confirm_order', '/invoice_preview', '/packing_slip'];
            const isPublicPath = publicPaths.some(path =>
                window.location.pathname === path ||
                (path !== '/' && window.location.pathname.startsWith(path))
            );

            if (!isPublicPath) {
                window.location.href = '/'; // Redirect to login
            }
        }
        return Promise.reject(error);
    },
);

export default axiosInstance;
