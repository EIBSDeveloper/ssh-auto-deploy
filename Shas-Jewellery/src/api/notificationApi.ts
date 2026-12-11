import axiosInstance from './axiosInstance';

export const notificationApi = {
    /**
     * Get all notifications
     */
    getAllNotifications: async () => {
        const response = await axiosInstance.get('/notifications');
        return response.data;
    },
    
    /**
     * Mark all notifications as read
     */
    markAllAsRead: async () => {
        const response = await axiosInstance.put('/notifications/mark-read');
        return response.data;
    },

    /**
     * Clear all notifications
     */
    clearAll: async () => {
        const response = await axiosInstance.delete('/notifications/clear');
        return response.data;
    }
};
