import axios from 'axios';

// Get base URL dynamically or from env, assuming it's set up in axios defaults somewhere else
// For now we assume axios interceptors or base URL are already set in the project.
// If not, we will just use the standard endpoints assuming proxy or absolute URL setup.

const BASE_URL = 'http://127.0.0.1:8000/api';

const api = axios.create({
    baseURL: BASE_URL,
    withCredentials: true,
    headers: {
        'Accept': 'application/json',
        'Content-Type': 'application/json',
    }
});

// Setup auth token interceptor assuming token is stored in localStorage
api.interceptors.request.use((config) => {
    const token = localStorage.getItem('token');
    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
});

export const userRoleApi = {
    // Users
    getUsers: async (search?: string) => {
        const response = await api.get('/users', { params: { search } });
        return response.data.data;
    },
    createUser: async (userData: any) => {
        const response = await api.post('/users', userData);
        return response.data.data;
    },
    updateUser: async (id: number, userData: any) => {
        const response = await api.put(`/users/${id}`, userData);
        return response.data.data;
    },
    updateUserStatus: async (id: number, active: boolean) => {
        const response = await api.put(`/users/${id}/status`, { active });
        return response.data.data;
    },
    deleteUser: async (id: number) => {
        const response = await api.delete(`/users/${id}`);
        return response.data;
    },

    // Roles
    getRoles: async () => {
        const response = await api.get('/roles');
        return response.data.data;
    },
    createRole: async (roleData: any) => {
        const response = await api.post('/roles', roleData);
        return response.data.data;
    },
    updateRole: async (id: number, roleData: any) => {
        const response = await api.put(`/roles/${id}`, roleData);
        return response.data.data;
    },
};
