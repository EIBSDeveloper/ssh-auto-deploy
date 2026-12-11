import axiosInstance from './axiosInstance';

export const orderApi = {
    /**
     * Create a new order
     */
    createOrder: async (data: any) => {
        const response = await axiosInstance.post('/orders', data);
        if (typeof window !== 'undefined') {
            window.dispatchEvent(new Event('ordersUpdated'));
        }
        return response.data;
    },
    
    /**
     * Get pending order count only (lightweight for sidebar badge)
     */
    getPendingCount: async () => {
        const response = await axiosInstance.get('/orders/pending-count');
        return response.data;
    },

    /**
     * Lightweight change-detection check before refetching full order list
     */
    syncCheck: async () => {
        const response = await axiosInstance.get('/orders/sync-check');
        return response.data;
    },

    /**
     * Get all orders
     */
    getAllOrders: async () => {
        const response = await axiosInstance.get('/orders');
        return response.data;
    },

    /**
     * Get an order by its ID
     */
    getOrderById: async (id: string | number) => {
        const response = await axiosInstance.get(`/orders/${id}`);
        return response.data;
    },
    /**
     * Get an order by its order number
     */
    getOrderByNo: async (orderNo: string) => {
        const response = await axiosInstance.get(`/orders/by-no/${encodeURIComponent(orderNo)}`);
        return response.data;
    },

    /**
     * Update an order (confirm/status change)
     */
    updateOrder: async (id: string, data: any) => {
        const response = await axiosInstance.put(`/orders/${id}`, data);
        if (typeof window !== 'undefined') {
            window.dispatchEvent(new Event('ordersUpdated'));
        }
        return response.data;
    },

    /**
     * Delete an order (Hard delete)
     */
    deleteOrder: async (id: string | number) => {
        const response = await axiosInstance.delete(`/orders/${id}`);
        if (typeof window !== 'undefined') {
            window.dispatchEvent(new Event('ordersUpdated'));
        }
        return response.data;
    }
};
