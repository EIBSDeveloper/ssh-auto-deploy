import axiosInstance from './axiosInstance';

export const productApi = {
    /**
     * Get all products
     */
    getAllProducts: async () => {
        const response = await axiosInstance.get('/products');
        return response.data;
    },

    /**
     * Update product stock specifically for different channels
     */
    updateStock: async (id: number | string, data: { ig_qty?: number, wa_qty?: number, crm_qty?: number, is_active?: boolean }) => {
        const response = await axiosInstance.put(`/products/${id}/stock`, data);
        return response.data;
    },
};
