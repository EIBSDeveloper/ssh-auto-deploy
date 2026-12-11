import axiosInstance from './axiosInstance';

export interface OrderStatusData {
    id?: string;
    name: string;
    description: string;
    textColor: string;
    bgColor: string;
    status?: boolean;
}

export const orderStatusApi = {
    /**
     * Get all order statuses
     */
    getAll: async () => {
        const response = await axiosInstance.get('/order-statuses');
        return response.data;
    },

    /**
     * Create a new order status
     */
    create: async (data: OrderStatusData) => {
        const response = await axiosInstance.post('/order-statuses', data);
        return response.data;
    },

    /**
     * Update an order status
     */
    update: async (id: string, data: Partial<OrderStatusData>) => {
        const response = await axiosInstance.put(`/order-statuses/${id}`, data);
        return response.data;
    },

    /**
     * Delete an order status
     */
    delete: async (id: string) => {
        const response = await axiosInstance.delete(`/order-statuses/${id}`);
        return response.data;
    },
};
