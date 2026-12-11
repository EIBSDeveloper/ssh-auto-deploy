import axiosInstance from './axiosInstance';

export const settingsApi = {
    /**
     * Get all general settings
     */
    getSettings: async () => {
        const response = await axiosInstance.get('/settings');
        return response.data;
    },

    /**
     * Update general settings
     */
    updateSettings: async (formData: FormData) => {
        const response = await axiosInstance.post('/settings', formData, {
            headers: {
                'Content-Type': undefined,
            },
        });
        return response.data;
    },

    /**
     * Sync products from WooCommerce
     */
    syncWooProducts: async () => {
        const response = await axiosInstance.post('/woo/sync-products');
        return response.data;
    },

    /**
     * Sync orders from WooCommerce
     */
    syncWooOrders: async () => {
        const response = await axiosInstance.post('/woo/sync-orders');
        return response.data;
    },
};
