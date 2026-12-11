import axiosInstance from './axiosInstance';

export interface ShipmentItem {
    name?: string;
    product?: string;
    product_name?: string;
    qty?: number;
    units?: number;
    price?: number;
    rate?: number;
    color?: string;
    options?: string;
}

export interface TrackingActivity {
    date: string;
    status: string;
    activity: string;
    location?: string;
}

export interface ShipmentData {
    id: number;
    shipment_no: string;
    order_id?: number;
    order_no: string;
    customer_name: string;
    customer_phone?: string;
    customer_email?: string;
    shipping_address?: string;
    city?: string;
    state?: string;
    pincode?: string;
    courier_name?: string;
    courier_id?: string;
    awb_code?: string;
    shiprocket_order_id?: string;
    shiprocket_shipment_id?: string;
    tracking_url?: string;
    label_url?: string;
    manifest_url?: string;
    status: 'BOOKED' | 'PENDING' | 'AWAITING PICKUP' | 'IN TRANSIT' | 'OUT FOR DELIVERY' | 'DELIVERED' | 'RETURNED' | 'CANCELLED';
    tracking_data?: TrackingActivity[];
    estimated_delivery?: string;
    items?: ShipmentItem[];
    total_amount?: number;
    payment_method?: string;
    weight?: number;
    length?: number;
    breadth?: number;
    height?: number;
    shipped_at?: string;
    delivered_at?: string;
    created_at?: string;
    updated_at?: string;
}

export const shipmentApi = {
    /**
     * Get all shipments with optional filters and real-time stats
     */
    getAllShipments: async (params?: { status?: string; search?: string }) => {
        const response = await axiosInstance.get('/shipments', { params });
        return response.data;
    },

    /**
     * Get single shipment details by ID or shipment number
     */
    getShipmentById: async (id: string | number) => {
        const response = await axiosInstance.get(`/shipments/${id}`);
        return response.data;
    },

    /**
     * Dispatch an order to Shiprocket and generate shipment record
     */
    createShipmentFromOrder: async (data: {
        order_id: string | number;
        courier_name?: string;
        article_type?: string;
        shape_of_article?: string;
        awb_code?: string;
        weight?: number;
        length?: number;
        breadth?: number;
        height?: number;
        city?: string;
        state?: string;
        pincode?: string;
        destination_office_id?: string;
        destination_office_name?: string;
        pickup_or_dropoff?: 'dropoff' | 'pickup';
        pickup_details?: any;
        cod?: boolean;
        cod_amount?: number;
        insurance?: boolean;
        insurance_amount?: number;
        ack?: boolean;
        reg?: boolean;
        otp?: boolean;
        label_size?: 'A6' | 'A7';
        tariff_breakdown?: any;
        notes?: string;
    }) => {
        const response = await axiosInstance.post('/shipments/create-from-order', data);
        if (typeof window !== 'undefined') {
            window.dispatchEvent(new Event('ordersUpdated'));
            window.dispatchEvent(new Event('shipmentsUpdated'));
        }
        return response.data;
    },

    /**
     * Bulk dispatch multiple orders to Shiprocket
     */
    bulkCreateShipments: async (data: {
        order_ids: (string | number)[];
        courier_name?: string;
    }) => {
        const response = await axiosInstance.post('/shipments/bulk-create', data);
        if (typeof window !== 'undefined') {
            window.dispatchEvent(new Event('ordersUpdated'));
            window.dispatchEvent(new Event('shipmentsUpdated'));
        }
        return response.data;
    },

    /**
     * Live track shipment via India Post API
     */
    trackShipment: async (id: string | number) => {
        const response = await axiosInstance.get(`/shipments/${id}/track`);
        return response.data;
    },

    /**
     * Public tracking lookup for customer self-service page
     */
    getPublicTracking: async (trackingId: string) => {
        const response = await axiosInstance.get(`/public-track/${encodeURIComponent(trackingId)}`);
        return response.data;
    },

    /**
     * Sync all active in-transit shipments with India Post in one click
     */
    syncAllShipments: async () => {
        const response = await axiosInstance.post('/shipments/sync-all');
        if (typeof window !== 'undefined') {
            window.dispatchEvent(new Event('shipmentsUpdated'));
            window.dispatchEvent(new Event('ordersUpdated'));
        }
        return response.data;
    },

    /**
     * Manually update shipment delivery stage with optional location and activity details
     */
    updateShipmentStatus: async (
        id: string | number,
        status: string,
        extra?: { location?: string; activity?: string }
    ) => {
        const response = await axiosInstance.put(`/shipments/${id}/status`, { status, ...extra });
        if (typeof window !== 'undefined') {
            window.dispatchEvent(new Event('shipmentsUpdated'));
        }
        return response.data;
    },

    /**
     * Get India Post API & Sandbox configuration
     */
    getIndiaPostSettings: async () => {
        const response = await axiosInstance.get('/settings/indiapost');
        return response.data;
    },

    /**
     * Save India Post credentials and configuration
     */
    saveIndiaPostSettings: async (data: {
        customer_id: string;
        username?: string;
        password?: string;
        contract_no?: string;
        facility_id?: string;
        booking_office_pin: string;
        pickup_office_id: string;
        barcode_prefix: string;
        bp_label_service_type?: string;
    }) => {
        const response = await axiosInstance.post('/settings/indiapost', data);
        return response.data;
    },

    /**
     * Test connection to India Post Sandbox
     */
    testIndiaPostConnection: async (data?: { customer_id?: string; username?: string; password?: string }) => {
        const response = await axiosInstance.post('/settings/indiapost/test', data || {});
        return response.data;
    },

    /**
     * Backwards-compatible aliases
     */
    getShiprocketSettings: async () => {
        const response = await axiosInstance.get('/settings/indiapost');
        return response.data;
    },

    saveShiprocketSettings: async (data: any) => {
        const payload = {
            customer_id: data.customer_id || data.email,
            password: data.password,
            facility_id: data.facility_id || data.pickup_location,
        };
        const response = await axiosInstance.post('/settings/indiapost', payload);
        return response.data;
    },

    testShiprocketConnection: async (data?: any) => {
        const payload = data ? {
            customer_id: data.customer_id || data.email,
            password: data.password,
        } : {};
        const response = await axiosInstance.post('/settings/indiapost/test', payload);
        return response.data;
    },
};
