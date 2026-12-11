import axiosInstance from './axiosInstance';

export interface EmailTemplateData {
    name: string;
    description: string;
    enabled: boolean;
    subject: string;
    body: string;
    default_subject: string;
    default_body: string;
    variables: Record<string, string>;
}

export interface EmailSettingsData {
    mail_host: string;
    mail_port: string | number;
    mail_encryption: string;
    mail_username: string;
    mail_password?: string;
    mail_from_address: string;
    mail_from_name: string;
    mail_order_created_enabled: boolean;
    mail_shipment_dispatched_enabled: boolean;
    mail_order_delivered_enabled: boolean;
    templates: {
        order_created: EmailTemplateData;
        shipment_dispatched: EmailTemplateData;
        order_delivered: EmailTemplateData;
    };
}

export const emailSettingsApi = {
    /**
     * Get email SMTP settings and template configurations.
     */
    getSettings: async () => {
        const response = await axiosInstance.get('/settings/email');
        return response.data;
    },

    /**
     * Save SMTP configuration & trigger enable toggles.
     */
    saveSettings: async (payload: {
        mail_username: string;
        mail_password?: string;
        mail_host?: string;
        mail_port?: string | number;
        mail_encryption?: string;
        mail_from_address?: string;
        mail_from_name?: string;
        mail_order_created_enabled?: boolean;
        mail_shipment_dispatched_enabled?: boolean;
        mail_order_delivered_enabled?: boolean;
    }) => {
        const response = await axiosInstance.post('/settings/email', payload);
        return response.data;
    },

    /**
     * Save customized email template (subject, body, enable status).
     */
    saveTemplate: async (payload: {
        type: 'order_created' | 'shipment_dispatched' | 'order_delivered';
        subject: string;
        body: string;
        enabled?: boolean;
    }) => {
        const response = await axiosInstance.post('/settings/email/templates', payload);
        return response.data;
    },

    /**
     * Reset a template to its default HTML styling.
     */
    resetTemplate: async (type: 'order_created' | 'shipment_dispatched' | 'order_delivered') => {
        const response = await axiosInstance.post('/settings/email/templates/reset', { type });
        return response.data;
    },

    /**
     * Send test email to verify SMTP credentials and template rendering.
     */
    testEmail: async (payload: {
        email: string;
        subject?: string;
        body?: string;
    }) => {
        const response = await axiosInstance.post('/settings/email/test', payload);
        return response.data;
    },
};
