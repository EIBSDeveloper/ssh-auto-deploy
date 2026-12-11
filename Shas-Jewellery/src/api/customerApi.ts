import axiosInstance from './axiosInstance';

export const customerApi = {
    getAllCustomers: async () => {
        try {
            const response = await axiosInstance.get('/customers');
            return response.data;
        } catch (error) {
            console.error('Error fetching customers:', error);
            throw error;
        }
    }
};
