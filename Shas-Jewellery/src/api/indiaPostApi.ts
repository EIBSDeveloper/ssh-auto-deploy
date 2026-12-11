import axiosInstance from './axiosInstance';

export type ServiceType =
    | 'SP_INLAND_DOC'
    | 'SP_INLAND_PARCEL'
    | 'BUSINESS_PARCEL'
    | '24_SPEEDPOST_DOC'
    | '48_SPEEDPOST_DOC'
    | '24_SPP_PARSPL';

export type ArticleShape = 'DOC' | 'NROL' | 'ROLL';

export type InternalBookingStatus =
    | 'DRAFT'
    | 'SUBMITTING'
    | 'API_ACCEPTED'
    | 'VALIDATION_FAILED'
    | 'LABEL_GENERATED'
    | 'AWAITING_POSTAL_CONFIRMATION'
    | 'POSTALLY_CONFIRMED'
    | 'IN_TRANSIT'
    | 'OUT_FOR_DELIVERY'
    | 'DELIVERED'
    | 'RETURNED'
    | 'EXCEPTION';

export interface PincodeOffice {
    pincode: number | string;
    office_name: string;
    office_id: string;
    office_type_code: string;
    state_name: string;
    city_name: string;
    taluk_name?: string;
    village_name?: string;
    delivery_office_flag: boolean;
    is_eligible_delivery_office: boolean;
    is_rolled_out?: boolean;
}

export interface TariffBreakdown {
    success: boolean;
    service_type: string;
    actual_weight: number;
    volumetric_weight: number;
    chargeable_weight: number;
    base_tariff: number;
    cgst: number;
    sgst: number;
    igst: number;
    total_tax: number;
    vas_charges: number;
    cod_charges: number;
    insurance_charges: number;
    final_amount: number;
    currency: string;
    delivery_type?: string;
    distance_km?: number;
    raw?: any;
}

export interface TrackingEvent {
    date: string;
    time: string;
    office: string;
    officeid?: string;
    event: string;
    remarks?: string;
    rts?: boolean;
}

export interface IndiaPostBooking {
    id: number;
    booking_ref_no: string;
    order_id?: number;
    order_no?: string;
    shipment_id?: number;
    customer_id: string;
    contract_id: string;
    barcode_no: string;
    article_type: ServiceType;
    shape_of_article: ArticleShape;
    weight: number;
    length: number;
    breadth: number;
    height: number;
    volumetric_weight?: number;
    chargeable_weight?: number;
    pickup_or_dropoff: 'dropoff' | 'pickup';
    pickup_dropoff_office_id?: string;
    pickup_details?: {
        schedule_date?: string;
        schedule_slot?: string;
        address_line1?: string;
        address_line2?: string;
        city?: string;
        state?: string;
        pincode?: string;
        mobile_no?: string;
        addressee_name?: string;
        company_name?: string;
    };
    sender_name: string;
    sender_company?: string;
    sender_mobile_no: string;
    sender_alt_contact?: string;
    sender_emailid?: string;
    sender_add_line_1: string;
    sender_add_line_2?: string;
    sender_add_line_3?: string;
    sender_city: string;
    sender_state: string;
    sender_pincode: string;
    receiver_name: string;
    receiver_company?: string;
    receiver_mobile_no: string;
    receiver_alt_contact?: string;
    receiver_emailid?: string;
    receiver_add_line_1: string;
    receiver_add_line_2?: string;
    receiver_add_line_3?: string;
    receiver_city: string;
    receiver_state: string;
    receiver_pincode: string;
    destination_office_id?: string;
    destination_office_name?: string;
    cod: boolean;
    cod_amount: number;
    insurance: boolean;
    insurance_amount: number;
    ack: boolean;
    reg: boolean;
    otp: boolean;
    delivery_instruction?: string;
    bulk_reference?: string;
    base_tariff: number;
    cgst: number;
    sgst: number;
    igst: number;
    total_tax: number;
    vas_charges: number;
    cod_charges: number;
    insurance_charges: number;
    final_amount: number;
    currency: string;
    tariff_breakdown?: TariffBreakdown;
    status: InternalBookingStatus;
    postal_status?: string;
    status_note?: string;
    batch_id?: string;
    correlation_id?: string;
    mail_booking_dom_id?: string;
    offset_number?: string;
    block_number?: number;
    api_response?: any;
    validation_errors?: string[];
    label_url?: string;
    label_size?: 'A6' | 'A7';
    label_generated_at?: string;
    tracking_data?: TrackingEvent[];
    tracking_summary?: string;
    last_synced_at?: string;
    next_sync_retry_at?: string;
    sync_retry_count: number;
    created_at: string;
    updated_at: string;
}

export const indiaPostApi = {
    getDashboard: async () => {
        const res = await axiosInstance.get('/indiapost/dashboard');
        return res.data;
    },

    getSenderProfile: async () => {
        const res = await axiosInstance.get('/indiapost/sender-profile');
        return res.data;
    },

    searchPincode: async (pincode: string) => {
        const res = await axiosInstance.get('/indiapost/pincode', { params: { pincode } });
        return res.data;
    },

    calculateTariff: async (payload: {
        article_type: ServiceType;
        weight: number;
        length: number;
        breadth: number;
        height: number;
        source_pincode: string;
        destination_pincode: string;
        source_office_id?: string;
        destination_office_id?: string;
        insurance_value?: number;
        cod_value?: number;
        ack?: boolean;
        reg?: boolean;
        otp?: boolean;
        pod?: boolean;
    }) => {
        const res = await axiosInstance.post('/indiapost/tariff', payload);
        return res.data;
    },

    validateBarcode: async (barcode_no: string) => {
        const res = await axiosInstance.post('/indiapost/validate-barcode', { barcode_no });
        return res.data;
    },

    suggestBarcode: async () => {
        const res = await axiosInstance.get('/indiapost/suggest-barcode');
        return res.data;
    },

    listBarcodes: async () => {
        const res = await axiosInstance.get('/indiapost/barcodes');
        return res.data;
    },

    importBarcodes: async (barcodes: string | string[], series_label?: string) => {
        const res = await axiosInstance.post('/indiapost/barcodes/import', { barcodes, series_label });
        return res.data;
    },

    deleteBarcode: async (id: number) => {
        const res = await axiosInstance.delete(`/indiapost/barcodes/${id}`);
        return res.data;
    },

    getBookings: async (params?: {
        page?: number;
        per_page?: number;
        status?: string;
        article_type?: string;
        search?: string;
    }) => {
        const res = await axiosInstance.get('/indiapost/bookings', { params });
        return res.data;
    },

    getBookingById: async (id: number | string) => {
        const res = await axiosInstance.get(`/indiapost/bookings/${id}`);
        return res.data;
    },

    submitBooking: async (payload: any) => {
        const res = await axiosInstance.post('/indiapost/bookings', payload);
        return res.data;
    },

    retryBooking: async (id: number, payload?: any) => {
        const res = await axiosInstance.post(`/indiapost/bookings/${id}/retry`, payload || {});
        return res.data;
    },

    submitBulkBookings: async (articles: any[], useFileEndpoint = false) => {
        const res = await axiosInstance.post('/indiapost/bookings/bulk', {
            articles,
            use_file_endpoint: useFileEndpoint,
        });
        return res.data;
    },

    generateLabel: async (id: number, size: 'A6' | 'A7' = 'A6') => {
        const res = await axiosInstance.post(`/indiapost/bookings/${id}/generate-label`, { size });
        return res.data;
    },

    fetchLabelBlobUrl: async (id: number): Promise<string> => {
        const res = await axiosInstance.get(`/indiapost/bookings/${id}/label`, {
            responseType: 'blob',
        });
        const blob = new Blob([res.data], { type: 'application/pdf' });
        return URL.createObjectURL(blob);
    },

    syncTracking: async (id: number) => {
        const res = await axiosInstance.post(`/indiapost/bookings/${id}/sync-tracking`);
        return res.data;
    },

    syncAll: async (force = false) => {
        const res = await axiosInstance.post('/indiapost/bookings/sync-all', { force });
        return res.data;
    },
};
