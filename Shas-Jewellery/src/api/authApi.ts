import axiosInstance from './axiosInstance';

export const authApi = {
    /**
     * Authenticate a user with username and password
     */
    login: async (credentials: { username: string; password: string }) => {
        const response = await axiosInstance.post('/login', credentials);
        return response.data;
    },

    /**
     * Log out the current user
     */
    logout: async () => {
        const response = await axiosInstance.post('/logout');
        return response.data;
    },
    
    /**
     * Get the authenticated user's profile
     */
    getProfile: async () => {
        const response = await axiosInstance.get('/user');
        return response.data;
    },
    
    /**
     * Update the authenticated user's profile
     */
    updateProfile: async (formData: FormData) => {
        const response = await axiosInstance.post('/user/profile', formData, {
            headers: {
                'Content-Type': undefined,
            }
        });
        return response.data;
    }
};
