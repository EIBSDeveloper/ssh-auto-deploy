<?php

namespace App\Http\Controllers;

use App\Models\Setting;
use App\Services\EmailNotificationService;
use Illuminate\Http\Request;

class EmailSettingController extends Controller
{
    protected EmailNotificationService $emailService;

    public function __construct(EmailNotificationService $emailService)
    {
        $this->emailService = $emailService;
    }

    /**
     * Get email configuration and templates.
     */
    public function getSettings()
    {
        $username = Setting::get('mail_username', 'shasjewelery@gmail.com');
        $password = Setting::get('mail_password', 'jyyffkigjinjjsts');
        $host = Setting::get('mail_host', 'smtp.gmail.com');
        $port = Setting::get('mail_port', '587');
        $encryption = Setting::get('mail_encryption', 'tls');
        $fromAddress = Setting::get('mail_from_address', 'shasjewelery@gmail.com');
        $fromName = Setting::get('mail_from_name', 'Shas Jewellery');

        $orderCreatedEnabled = Setting::get('mail_order_created_enabled', '1') === '1';
        $shipmentDispatchedEnabled = Setting::get('mail_shipment_dispatched_enabled', '1') === '1';
        $orderDeliveredEnabled = Setting::get('mail_order_delivered_enabled', '1') === '1';

        $templates = [
            'order_created' => [
                'name' => 'Order Created & Confirmed',
                'description' => 'Sent to the customer when a new order is placed or confirmed.',
                'enabled' => $orderCreatedEnabled,
                'subject' => Setting::get('template_order_created_subject', $this->emailService->getDefaultSubject('order_created')),
                'body' => Setting::get('template_order_created_body', $this->emailService->getDefaultTemplate('order_created')),
                'default_subject' => $this->emailService->getDefaultSubject('order_created'),
                'default_body' => $this->emailService->getDefaultTemplate('order_created'),
                'variables' => [
                    '{logo_url}' => 'Brand Logo image (inline embedded)',
                    '{customer_name}' => 'Customer full name',
                    '{order_no}' => 'Order ID (e.g. #ORD-123456)',
                    '{order_date}' => 'Date of order',
                    '{items_table}' => 'Formatted table of ordered jewelry items (with SKUs, chains, add-ons)',
                    '{order_summary_rows}' => 'Full breakdown rows (Subtotal, discounts, delivery fee, grand total)',
                    '{total_amount}' => 'Order total amount in INR (₹)',
                    '{shipping_address}' => 'Customer delivery address',
                    '{channel}' => 'Sales channel (WhatsApp, Instagram, Web)',
                    '{payment_status}' => 'Payment status (Paid, Pending, etc.)',
                    '{delivery_mode}' => 'Delivery type (Standard, Express, etc.)',
                    '{store_name}' => 'Business name',
                    '{phone}' => 'Store contact number',
                    '{email}' => 'Store support email',
                ],
            ],
            'shipment_dispatched' => [
                'name' => 'Shipment Dispatched (In Transit)',
                'description' => 'Sent to the customer when the shipment moves/is dispatched with tracking link.',
                'enabled' => $shipmentDispatchedEnabled,
                'subject' => Setting::get('template_shipment_dispatched_subject', $this->emailService->getDefaultSubject('shipment_dispatched')),
                'body' => Setting::get('template_shipment_dispatched_body', $this->emailService->getDefaultTemplate('shipment_dispatched')),
                'default_subject' => $this->emailService->getDefaultSubject('shipment_dispatched'),
                'default_body' => $this->emailService->getDefaultTemplate('shipment_dispatched'),
                'variables' => [
                    '{logo_url}' => 'Brand Logo image (inline embedded)',
                    '{customer_name}' => 'Customer full name',
                    '{order_no}' => 'Order ID (e.g. #ORD-123456)',
                    '{shipment_no}' => 'Shipment reference number (e.g. SHP-101)',
                    '{courier_name}' => 'Courier partner name (India Speed Post, etc.)',
                    '{awb_code}' => 'Tracking code / AWB number',
                    '{tracking_url}' => 'Direct tracking URL link',
                    '{product_details}' => 'Items dispatched in this parcel',
                    '{estimated_delivery}' => 'Expected delivery date',
                    '{shipping_address}' => 'Customer delivery destination',
                    '{store_name}' => 'Business name',
                    '{phone}' => 'Store contact number',
                    '{email}' => 'Store support email',
                ],
            ],
            'order_delivered' => [
                'name' => 'Order Delivered (Thank You)',
                'description' => 'Sent to the customer once the shipment is delivered with care instructions and thank you note.',
                'enabled' => $orderDeliveredEnabled,
                'subject' => Setting::get('template_order_delivered_subject', $this->emailService->getDefaultSubject('order_delivered')),
                'body' => Setting::get('template_order_delivered_body', $this->emailService->getDefaultTemplate('order_delivered')),
                'default_subject' => $this->emailService->getDefaultSubject('order_delivered'),
                'default_body' => $this->emailService->getDefaultTemplate('order_delivered'),
                'variables' => [
                    '{logo_url}' => 'Brand Logo image (inline embedded)',
                    '{customer_name}' => 'Customer full name',
                    '{order_no}' => 'Order ID (e.g. #ORD-123456)',
                    '{product_details}' => 'Delivered jewelry items',
                    '{delivery_date}' => 'Delivery confirmation date',
                    '{store_name}' => 'Business name',
                    '{phone}' => 'Store contact number',
                    '{email}' => 'Store support email',
                ],
            ],
        ];

        return response()->json([
            'success' => true,
            'data' => [
                'mail_host' => $host,
                'mail_port' => $port,
                'mail_encryption' => $encryption,
                'mail_username' => $username,
                'mail_password' => $password,
                'mail_from_address' => $fromAddress,
                'mail_from_name' => $fromName,
                'mail_order_created_enabled' => $orderCreatedEnabled,
                'mail_shipment_dispatched_enabled' => $shipmentDispatchedEnabled,
                'mail_order_delivered_enabled' => $orderDeliveredEnabled,
                'templates' => $templates,
            ],
        ]);
    }

    /**
     * Save SMTP credentials and trigger toggle settings.
     */
    public function saveSettings(Request $request)
    {
        $validated = $request->validate([
            'mail_username' => 'required|email',
            'mail_password' => 'required|string',
            'mail_host' => 'nullable|string',
            'mail_port' => 'nullable|numeric',
            'mail_encryption' => 'nullable|string',
            'mail_from_address' => 'nullable|email',
            'mail_from_name' => 'nullable|string',
            'mail_order_created_enabled' => 'nullable|boolean',
            'mail_shipment_dispatched_enabled' => 'nullable|boolean',
            'mail_order_delivered_enabled' => 'nullable|boolean',
        ]);

        Setting::set('mail_username', $validated['mail_username']);
        Setting::set('mail_password', $validated['mail_password']);
        Setting::set('mail_host', $validated['mail_host'] ?? 'smtp.gmail.com');
        Setting::set('mail_port', (string) ($validated['mail_port'] ?? '587'));
        Setting::set('mail_encryption', $validated['mail_encryption'] ?? 'tls');
        Setting::set('mail_from_address', $validated['mail_from_address'] ?? $validated['mail_username']);
        Setting::set('mail_from_name', $validated['mail_from_name'] ?? 'Shas Jewellery');

        if (isset($validated['mail_order_created_enabled'])) {
            Setting::set('mail_order_created_enabled', $validated['mail_order_created_enabled'] ? '1' : '0');
        }
        if (isset($validated['mail_shipment_dispatched_enabled'])) {
            Setting::set('mail_shipment_dispatched_enabled', $validated['mail_shipment_dispatched_enabled'] ? '1' : '0');
        }
        if (isset($validated['mail_order_delivered_enabled'])) {
            Setting::set('mail_order_delivered_enabled', $validated['mail_order_delivered_enabled'] ? '1' : '0');
        }

        // Reconfigure active mailer
        $this->emailService->configureMailer();

        return response()->json([
            'success' => true,
            'message' => 'Email and SMTP settings saved successfully in database!',
        ]);
    }

    /**
     * Save customized email templates.
     */
    public function saveTemplates(Request $request)
    {
        $validated = $request->validate([
            'type' => 'required|string|in:order_created,shipment_dispatched,order_delivered',
            'subject' => 'required|string|max:255',
            'body' => 'required|string',
            'enabled' => 'nullable|boolean',
        ]);

        $type = $validated['type'];
        Setting::set("template_{$type}_subject", $validated['subject']);
        Setting::set("template_{$type}_body", $validated['body']);

        if (isset($validated['enabled'])) {
            Setting::set("mail_{$type}_enabled", $validated['enabled'] ? '1' : '0');
        }

        return response()->json([
            'success' => true,
            'message' => 'Email template updated successfully!',
        ]);
    }

    /**
     * Reset a template to its default HTML design.
     */
    public function resetTemplate(Request $request)
    {
        $validated = $request->validate([
            'type' => 'required|string|in:order_created,shipment_dispatched,order_delivered',
        ]);

        $type = $validated['type'];
        $defaultSubject = $this->emailService->getDefaultSubject($type);
        $defaultBody = $this->emailService->getDefaultTemplate($type);

        Setting::set("template_{$type}_subject", $defaultSubject);
        Setting::set("template_{$type}_body", $defaultBody);

        return response()->json([
            'success' => true,
            'message' => 'Template reset to default styling successfully!',
            'data' => [
                'subject' => $defaultSubject,
                'body' => $defaultBody,
            ],
        ]);
    }

    /**
     * Send test email to verify credentials.
     */
    public function testEmail(Request $request)
    {
        $validated = $request->validate([
            'email' => 'required|email',
            'subject' => 'nullable|string',
            'body' => 'nullable|string',
        ]);

        $result = $this->emailService->sendTestEmail(
            $validated['email'],
            $validated['subject'] ?? null,
            $validated['body'] ?? null
        );

        return response()->json($result, $result['success'] ? 200 : 400);
    }
}
