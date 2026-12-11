import axiosInstance from './axiosInstance';

export interface PaymentStatusData {
    id?: string;
    name: string;
    description: string;
    textColor: string;
    bgColor: string;
    status?: boolean;
}

export const paymentStatusApi = {
    /**
     * Get all payment statuses
     */
    getAll: async () => {
        const response = await axiosInstance.get('/payment-statuses');
        return response.data;
    },

    /**
     * Create a new payment status
     */
    create: async (data: PaymentStatusData) => {
        const response = await axiosInstance.post('/payment-statuses', data);
        return response.data;
    },

    /**
     * Update a payment status
     */
    update: async (id: string, data: Partial<PaymentStatusData>) => {
        const response = await axiosInstance.put(`/payment-statuses/${id}`, data);
        return response.data;
    },

    /**
     * Delete a payment status
     */
    delete: async (id: string) => {
        const response = await axiosInstance.delete(`/payment-statuses/${id}`);
        return response.data;
    },
};
