import axiosInstance from './axiosInstance';

export const userApi = {
    /**
     * Get all users
     */
    getAllUsers: async () => {
        const response = await axiosInstance.get('/users');
        return response.data;
    },

    /**
     * Get user by ID
     */
    getUserById: async (id: number | string) => {
        const response = await axiosInstance.get(`/users/${id}`);
        return response.data;
    },
};
