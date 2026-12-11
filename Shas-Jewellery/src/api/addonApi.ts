import axiosInstance from './axiosInstance';

export const addonApi = {
    /**
     * Get all addons or filter by productId
     */
    getAddons: async (productId?: number | string) => {
        const params = productId ? { product_id: productId } : {};
        const response = await axiosInstance.get('/product-addons', { params });
        return response.data;
    },

    /**
     * Store or update an addon
     */
    createAddon: async (data: { product_id?: number | string; name: string; price: number }) => {
        const response = await axiosInstance.post('/product-addons', data);
        return response.data;
    },

    /**
     * Delete an addon
     */
    deleteAddon: async (id: number | string) => {
        const response = await axiosInstance.delete(`/product-addons/${id}`);
        return response.data;
    }
};
