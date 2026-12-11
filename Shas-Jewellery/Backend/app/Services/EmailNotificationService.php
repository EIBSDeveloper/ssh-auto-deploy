<?php

namespace App\Services;

use App\Models\Order;
use App\Models\Shipment;
use App\Models\Setting;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Log;

class EmailNotificationService
{
    /**
     * Dynamically configure Laravel's mailer from DB settings.
     */
    public function configureMailer(): void
    {
        $host = Setting::get('mail_host', 'smtp.gmail.com');
        $port = (int) Setting::get('mail_port', 587);
        $encryption = Setting::get('mail_encryption', 'tls');
        $username = Setting::get('mail_username', 'shasjewelery@gmail.com');
        $password = Setting::get('mail_password', 'jyyffkigjinjjsts');
        $fromAddress = Setting::get('mail_from_address', $username ?: 'shasjewelery@gmail.com');
        $fromName = Setting::get('mail_from_name', 'Shas Jewellery');

        config([
            'mail.default' => 'smtp',
            'mail.mailers.smtp.transport' => 'smtp',
            'mail.mailers.smtp.host' => $host,
            'mail.mailers.smtp.port' => $port,
            'mail.mailers.smtp.encryption' => $encryption,
            'mail.mailers.smtp.username' => $username,
            'mail.mailers.smtp.password' => $password,
            'mail.mailers.smtp.timeout' => 8,
            'mail.from.address' => $fromAddress,
            'mail.from.name' => $fromName,
        ]);

        try {
            app('mail.manager')->forgetMailers();
        } catch (\Throwable $e) {
            // ignore
        }
    }

    /**
     * Resolve the absolute local file path of the logo for email embedding.
     */
    public function getLogoPath(): ?string
    {
        $settingLogo = Setting::get('logo');
        if ($settingLogo) {
            $cleanPath = ltrim(str_replace('/storage/', '', $settingLogo), '/');
            $storageFile = storage_path('app/public/' . $cleanPath);
            if (file_exists($storageFile)) {
                return $storageFile;
            }
            if (file_exists(public_path($settingLogo))) {
                return public_path($settingLogo);
            }
            if (file_exists(public_path($cleanPath))) {
                return public_path($cleanPath);
            }
        }

        // Check backend public images
        $publicLogo = public_path('images/shas-Logo.png');
        if (file_exists($publicLogo)) {
            return $publicLogo;
        }

        $publicLogoWhite = public_path('images/shas-Logo-White-Bg.png');
        if (file_exists($publicLogoWhite)) {
            return $publicLogoWhite;
        }

        // Fallback to frontend assets
        $frontendLogo = base_path('../Frontend/src/assets/images/shas-Logo.png');
        if (file_exists($frontendLogo)) {
            return $frontendLogo;
        }

        return null;
    }

    /**
     * Resolve the web URL of the logo.
     */
    public function getLogoUrl(): string
    {
        $settingLogo = Setting::get('logo');
        if ($settingLogo) {
            if (str_starts_with($settingLogo, 'http://') || str_starts_with($settingLogo, 'https://')) {
                return $settingLogo;
            }
            return url($settingLogo);
        }

        return url('images/shas-Logo.png');
    }

    /**
     * Get default subject for a given template key.
     */
    public function getDefaultSubject(string $type): string
    {
        return match ($type) {
            'order_created' => 'Order Confirmed: {order_no} - Shas Jewellery',
            'shipment_dispatched' => 'Your Order {order_no} is on the way! Tracking: {awb_code}',
            'order_delivered' => 'Your Order {order_no} has been Delivered! Thank You - Shas Jewellery',
            default => 'Notification from Shas Jewellery',
        };
    }

    /**
     * Get default HTML body for a given template key.
     */
    public function getDefaultTemplate(string $type): string
    {
        return match ($type) {
            'order_created' => $this->getOrderCreatedDefaultTemplate(),
            'shipment_dispatched' => $this->getShipmentDispatchedDefaultTemplate(),
            'order_delivered' => $this->getOrderDeliveredDefaultTemplate(),
            default => '<p>Thank you for your order with Shas Jewellery.</p>',
        };
    }

    /**
     * Send Order Confirmation Email.
     */
    public function sendOrderCreated(Order $order): bool
    {
        $enabled = Setting::get('mail_order_created_enabled', '1');
        if ($enabled !== '1' && $enabled !== true) {
            return false;
        }

        $recipient = $order->customer_email;
        if (empty($recipient) || !filter_var($recipient, FILTER_VALIDATE_EMAIL)) {
            Log::info("Order {$order->order_no}: Customer has no valid email. Skipping email.");
            return false;
        }

        $this->configureMailer();

        $subject = Setting::get('template_order_created_subject', $this->getDefaultSubject('order_created'));
        $body = Setting::get('template_order_created_body', $this->getDefaultTemplate('order_created'));

        $variables = $this->buildOrderVariables($order);
        $finalSubject = $this->replaceVariables($subject, $variables);
        $finalBody = $this->replaceVariables($body, $variables);

        return $this->sendHtmlEmail($recipient, $finalSubject, $finalBody, "Order Created [{$order->order_no}]");
    }

    /**
     * Send Shipment Dispatched / Shipped Email.
     */
    public function sendShipmentDispatched(Shipment $shipment): bool
    {
        $enabled = Setting::get('mail_shipment_dispatched_enabled', '1');
        if ($enabled !== '1' && $enabled !== true) {
            return false;
        }

        $recipient = $shipment->customer_email;
        if (empty($recipient) && $shipment->order) {
            $recipient = $shipment->order->customer_email;
        }

        if (empty($recipient) || !filter_var($recipient, FILTER_VALIDATE_EMAIL)) {
            Log::info("Shipment {$shipment->shipment_no}: Customer has no valid email. Skipping email.");
            return false;
        }

        $this->configureMailer();

        $subject = Setting::get('template_shipment_dispatched_subject', $this->getDefaultSubject('shipment_dispatched'));
        $body = Setting::get('template_shipment_dispatched_body', $this->getDefaultTemplate('shipment_dispatched'));

        $variables = $this->buildShipmentVariables($shipment);
        $finalSubject = $this->replaceVariables($subject, $variables);
        $finalBody = $this->replaceVariables($body, $variables);

        return $this->sendHtmlEmail($recipient, $finalSubject, $finalBody, "Shipment Dispatched [{$shipment->shipment_no}]");
    }

    /**
     * Send Order Delivered Thank You Email.
     */
    public function sendOrderDelivered(Order $order, ?Shipment $shipment = null): bool
    {
        $enabled = Setting::get('mail_order_delivered_enabled', '1');
        if ($enabled !== '1' && $enabled !== true) {
            return false;
        }

        $recipient = $order->customer_email;
        if (empty($recipient) && $shipment) {
            $recipient = $shipment->customer_email;
        }

        if (empty($recipient) || !filter_var($recipient, FILTER_VALIDATE_EMAIL)) {
            Log::info("Order {$order->order_no}: Customer has no valid email. Skipping delivery email.");
            return false;
        }

        $this->configureMailer();

        $subject = Setting::get('template_order_delivered_subject', $this->getDefaultSubject('order_delivered'));
        $body = Setting::get('template_order_delivered_body', $this->getDefaultTemplate('order_delivered'));

        $variables = $this->buildDeliveryVariables($order, $shipment);
        $finalSubject = $this->replaceVariables($subject, $variables);
        $finalBody = $this->replaceVariables($body, $variables);

        return $this->sendHtmlEmail($recipient, $finalSubject, $finalBody, "Order Delivered [{$order->order_no}]");
    }

    /**
     * Send Test Email.
     */
    public function sendTestEmail(string $recipientEmail, ?string $customSubject = null, ?string $customBody = null): array
    {
        if (empty($recipientEmail) || !filter_var($recipientEmail, FILTER_VALIDATE_EMAIL)) {
            return [
                'success' => false,
                'message' => 'Invalid email address provided.'
            ];
        }

        $this->configureMailer();

        $subject = $customSubject ?: 'Shas Jewellery: Test Email Notification';
        $body = $customBody ?: $this->getTestEmailTemplate();

        $logoPath = $this->getLogoPath();
        $logoUrl = $this->getLogoUrl();

        try {
            Mail::send([], [], function ($msg) use ($recipientEmail, $subject, $body, $logoPath, $logoUrl) {
                $msg->to($recipientEmail)->subject($subject);

                $finalHtml = $body;
                if ($logoPath && file_exists($logoPath)) {
                    $cid = $msg->embed($logoPath);
                    $finalHtml = str_replace(['{logo_url}', '{logo_src}', '{logo}'], $cid, $finalHtml);
                } else {
                    $finalHtml = str_replace(['{logo_url}', '{logo_src}', '{logo}'], $logoUrl, $finalHtml);
                }

                $msg->html($finalHtml);
            });

            return [
                'success' => true,
                'message' => "Test email successfully sent to {$recipientEmail}!"
            ];
        } catch (\Throwable $e) {
            $msg = $e->getMessage();
            Log::error("Email test failed: " . $msg);

            $diagnostic = '';
            if (str_contains($msg, 'Connection could not be established') || str_contains($msg, 'stream_socket_client') || str_contains($msg, 'timed out')) {
                $diagnostic = ' Outbound SMTP ports (587 / 465) are blocked by your current office/local network firewall. Please connect your PC to a Mobile Hotspot to test, or this will automatically work once deployed to your production/live server where SMTP ports are open.';
            }

            return [
                'success' => false,
                'message' => "SMTP Error: " . $msg . ($diagnostic ? "\n\n💡 Reason: " . $diagnostic : '')
            ];
        }
    }

    /**
     * Internal email sender with automatic inline CID logo embedding.
     */
    protected function sendHtmlEmail(string $recipient, string $subject, string $htmlBody, string $context = ''): bool
    {
        try {
            $logoPath = $this->getLogoPath();
            $logoUrl = $this->getLogoUrl();

            Mail::send([], [], function ($msg) use ($recipient, $subject, $htmlBody, $logoPath, $logoUrl) {
                $msg->to($recipient)->subject($subject);

                $finalHtml = $htmlBody;
                if ($logoPath && file_exists($logoPath)) {
                    $cid = $msg->embed($logoPath);
                    $finalHtml = str_replace(['{logo_url}', '{logo_src}', '{logo}'], $cid, $finalHtml);
                } else {
                    $finalHtml = str_replace(['{logo_url}', '{logo_src}', '{logo}'], $logoUrl, $finalHtml);
                }

                $msg->html($finalHtml);
            });

            Log::info("Email sent successfully: {$context} to {$recipient}");
            return true;
        } catch (\Throwable $e) {
            Log::error("Failed to send email ({$context}) to {$recipient}: " . $e->getMessage());
            return false;
        }
    }

    /**
     * Build variables for Order Created email with complete product details and breakdown.
     */
    protected function buildOrderVariables(Order $order): array
    {
        $itemsHtml = '';
        $itemsList = is_array($order->items) ? $order->items : [];
        $subtotal = 0;

        if (!empty($itemsList)) {
            foreach ($itemsList as $it) {
                $pName = $it['product_name'] ?? $it['product'] ?? $it['name'] ?? 'Jewellery Item';
                $qty = (int) ($it['qty'] ?? 1);
                $unitPrice = isset($it['price']) ? (float) $it['price'] : 0;
                $lineTotal = isset($it['total']) ? (float) $it['total'] : ($unitPrice * $qty);
                $subtotal += $lineTotal;

                $extraDetails = [];
                if (!empty($it['sku'])) {
                    $extraDetails[] = '<span style="display:inline-block;background:#F5ECE6;color:#7A4325;font-size:10px;font-weight:700;padding:2px 6px;border-radius:3px;letter-spacing:0.5px;">SKU: ' . e($it['sku']) . '</span>';
                }
                if (!empty($it['chain_type'])) {
                    $chainPrice = !empty($it['chain_price']) ? ' (+₹' . number_format($it['chain_price'], 2) . ')' : '';
                    $extraDetails[] = '<div style="font-size:11px;color:#8F5938;margin-top:3px;">✦ <strong>Chain:</strong> ' . e($it['chain_type']) . $chainPrice . '</div>';
                }
                if (!empty($it['addons']) && is_array($it['addons'])) {
                    $addonNames = [];
                    foreach ($it['addons'] as $ad) {
                        $adName = is_array($ad) ? ($ad['name'] ?? '') : (string)$ad;
                        $adPrice = is_array($ad) && !empty($ad['price']) ? ' (+₹' . number_format($ad['price'], 2) . ')' : '';
                        if ($adName) {
                            $addonNames[] = e($adName) . $adPrice;
                        }
                    }
                    if (!empty($addonNames)) {
                        $extraDetails[] = '<div style="font-size:11px;color:#8F5938;margin-top:2px;">✦ <strong>Add-ons:</strong> ' . implode(', ', $addonNames) . '</div>';
                    }
                }

                $metaHtml = !empty($extraDetails) ? '<div style="margin-top:4px;">' . implode('', $extraDetails) . '</div>' : '';
                $unitPriceFormatted = $unitPrice > 0 ? '₹' . number_format($unitPrice, 2) : '-';
                $lineTotalFormatted = $lineTotal > 0 ? '₹' . number_format($lineTotal, 2) : $unitPriceFormatted;

                $itemsHtml .= <<<ROW
                <tr>
                  <td style="padding:12px 14px;border-bottom:1px solid #F1E5DF;vertical-align:top;">
                    <div style="font-weight:700;color:#3A1400;font-size:13px;line-height:1.4;">{$pName}</div>
                    {$metaHtml}
                    <div style="font-size:11px;color:#946347;margin-top:3px;">Unit Price: {$unitPriceFormatted}</div>
                  </td>
                  <td style="padding:12px;text-align:center;border-bottom:1px solid #F1E5DF;font-weight:700;color:#461901;vertical-align:middle;font-size:13px;">
                    {$qty}
                  </td>
                  <td style="padding:12px 14px;text-align:right;border-bottom:1px solid #F1E5DF;font-weight:700;color:#703513;vertical-align:middle;font-size:13px;">
                    {$lineTotalFormatted}
                  </td>
                </tr>
ROW;
            }
        } else {
            // Check product_name column or product relation
            $pName = $order->product_name;
            if (empty($pName) && $order->product_id) {
                $prod = $order->product ?: \App\Models\Product::find($order->product_id);
                $pName = $prod?->name;
            }
            if (empty($pName)) {
                $pName = 'Handcrafted Jewellery Collection';
            }

            $qty = max(1, (int) $order->qty);
            $totalAmount = (float) $order->amount;
            $unitPrice = $qty > 0 && $totalAmount > 0 ? ($totalAmount / $qty) : $totalAmount;
            $subtotal = $totalAmount;

            $skuHtml = '';
            if ($order->product && !empty($order->product->sku)) {
                $skuHtml = '<div style="margin-top:3px;"><span style="display:inline-block;background:#F5ECE6;color:#7A4325;font-size:10px;font-weight:700;padding:2px 6px;border-radius:3px;">SKU: ' . e($order->product->sku) . '</span></div>';
            }

            $priceText = $totalAmount > 0 ? '₹' . number_format($totalAmount, 2) : '—';
            $unitPriceText = ($totalAmount > 0 && $qty > 1) ? '<div style="font-size:11px;color:#946347;margin-top:3px;">Unit Price: ₹' . number_format($unitPrice, 2) . '</div>' : '';

            $itemsHtml = <<<ROW
            <tr>
              <td style="padding:12px 14px;border-bottom:1px solid #F1E5DF;vertical-align:top;">
                <div style="font-weight:700;color:#3A1400;font-size:13px;line-height:1.4;">{$pName}</div>
                {$skuHtml}
                {$unitPriceText}
              </td>
              <td style="padding:12px;text-align:center;border-bottom:1px solid #F1E5DF;font-weight:700;color:#461901;vertical-align:middle;font-size:13px;">
                {$qty}
              </td>
              <td style="padding:12px 14px;text-align:right;border-bottom:1px solid #F1E5DF;font-weight:700;color:#703513;vertical-align:middle;font-size:13px;">
                {$priceText}
              </td>
            </tr>
ROW;
        }

        $shippingFee = (float) ($order->shipping_fee ?? 0);
        $discount = (float) ($order->discount ?? 0);
        $grandTotal = (float) ($order->amount ?? 0);

        if ($subtotal <= 0) {
            $subtotal = max(0, $grandTotal + $discount - $shippingFee);
        }

        $summaryRowsHtml = '';

        if ($discount > 0 || $shippingFee > 0) {
            $subtotalFormatted = '₹' . number_format($subtotal, 2);
            $summaryRowsHtml .= <<<ROW
            <tr style="color:#5C3A2E;font-size:12px;">
              <td colspan="2" style="padding:8px 14px;text-align:right;">Subtotal:</td>
              <td style="padding:8px 14px;text-align:right;font-weight:600;">{$subtotalFormatted}</td>
            </tr>
ROW;
        }

        if ($discount > 0) {
            $discountFormatted = '-₹' . number_format($discount, 2);
            $summaryRowsHtml .= <<<ROW
            <tr style="color:#2F855A;font-size:12px;">
              <td colspan="2" style="padding:6px 14px;text-align:right;">
                <span style="background:#E6F4EA;color:#137333;font-size:10px;font-weight:700;padding:2px 6px;border-radius:4px;margin-right:6px;">PROMO</span>
                Discount Applied:
              </td>
              <td style="padding:6px 14px;text-align:right;font-weight:700;color:#137333;">{$discountFormatted}</td>
            </tr>
ROW;
        }

        $deliveryModeLabel = ucfirst($order->delivery_mode ?: 'Standard');
        if ($shippingFee > 0) {
            $shippingFormatted = '₹' . number_format($shippingFee, 2);
            $summaryRowsHtml .= <<<ROW
            <tr style="color:#5C3A2E;font-size:12px;">
              <td colspan="2" style="padding:6px 14px;text-align:right;">Delivery ({$deliveryModeLabel}):</td>
              <td style="padding:6px 14px;text-align:right;font-weight:600;">{$shippingFormatted}</td>
            </tr>
ROW;
        } else {
            $summaryRowsHtml .= <<<ROW
            <tr style="color:#5C3A2E;font-size:12px;">
              <td colspan="2" style="padding:6px 14px;text-align:right;">Delivery ({$deliveryModeLabel}):</td>
              <td style="padding:6px 14px;text-align:right;font-weight:700;color:#2F855A;">FREE</td>
            </tr>
ROW;
        }

        $grandTotalFormatted = '₹' . number_format($grandTotal, 2);
        $summaryRowsHtml .= <<<ROW
        <tr style="background-color:#FBF4EE;font-weight:700;color:#461901;font-size:14px;border-top:1px solid #EAD8CE;">
          <td colspan="2" style="padding:12px 14px;text-align:right;">Total Amount:</td>
          <td style="padding:12px 14px;text-align:right;color:#8B3E1F;font-size:15px;font-weight:800;">{$grandTotalFormatted}</td>
        </tr>
ROW;

        $paymentStatusBadge = match (strtolower($order->payment_status ?: 'pending')) {
            'paid' => '<span style="background:#E6F4EA;color:#137333;font-size:11px;font-weight:700;padding:3px 8px;border-radius:4px;">Paid</span>',
            'unpaid', 'pending' => '<span style="background:#FEF3D6;color:#8F5938;font-size:11px;font-weight:700;padding:3px 8px;border-radius:4px;">Payment Pending</span>',
            'refunded' => '<span style="background:#FCE8E6;color:#C5221F;font-size:11px;font-weight:700;padding:3px 8px;border-radius:4px;">Refunded</span>',
            default => '<span style="background:#F1E5DF;color:#553B30;font-size:11px;font-weight:700;padding:3px 8px;border-radius:4px;">' . e(ucfirst($order->payment_status)) . '</span>',
        };

        return [
            '{customer_name}' => $order->customer_name ?: 'Valued Patron',
            '{order_no}' => $order->order_no,
            '{order_date}' => $order->created_at ? $order->created_at->format('d M, Y') : now()->format('d M, Y'),
            '{items_table}' => $itemsHtml,
            '{order_summary_rows}' => $summaryRowsHtml,
            '{subtotal_amount}' => '₹' . number_format($subtotal, 2),
            '{discount_amount}' => '₹' . number_format($discount, 2),
            '{shipping_fee}' => $shippingFee > 0 ? '₹' . number_format($shippingFee, 2) : 'FREE',
            '{total_amount}' => $grandTotalFormatted,
            '{shipping_address}' => nl2br(e($order->shipping_address ?: 'Address on file')),
            '{channel}' => ucfirst($order->channel ?: 'Online'),
            '{payment_status}' => ucfirst($order->payment_status ?: 'Pending'),
            '{payment_status_badge}' => $paymentStatusBadge,
            '{delivery_mode}' => ucwords(str_replace('_', ' ', $order->delivery_mode ?: 'Standard')),
            '{logo_url}' => $this->getLogoUrl(),
            '{store_name}' => Setting::get('businessName', 'Shas Jewellery'),
            '{phone}' => Setting::get('phone', '+91 98410 12345'),
            '{email}' => Setting::get('email', 'shasjewelery@gmail.com'),
        ];
    }

    /**
     * Build variables for Shipment Dispatched email.
     */
    protected function buildShipmentVariables(Shipment $shipment): array
    {
        $itemsDesc = '';
        if (is_array($shipment->items) && count($shipment->items) > 0) {
            $names = [];
            foreach ($shipment->items as $it) {
                $pName = $it['product'] ?? $it['product_name'] ?? $it['name'] ?? 'Item';
                $qty = $it['qty'] ?? 1;
                $names[] = "{$pName} (x{$qty})";
            }
            $itemsDesc = implode(', ', $names);
        } else {
            $itemsDesc = 'Your ordered jewelry items';
        }

        $frontendUrl = Setting::get('frontend_url');
        if (empty($frontendUrl)) {
            $appUrl = config('app.url', 'https://shasdev.client.elysiumproduct.com');
            if (str_contains($appUrl, ':8000') || str_contains($appUrl, '127.0.0.1') || str_contains($appUrl, 'localhost')) {
                $frontendUrl = 'http://localhost:5173';
            } else {
                $frontendUrl = 'https://shasdev.client.elysiumproduct.com';
            }
        }
        $frontendUrl = rtrim($frontendUrl, '/');
        $trackingCode = !empty($shipment->awb_code) ? $shipment->awb_code : ltrim($shipment->order_no, '#');
        $trackingUrl = "{$frontendUrl}/track/{$trackingCode}";

        return [
            '{customer_name}' => $shipment->customer_name ?: 'Valued Patron',
            '{order_no}' => $shipment->order_no,
            '{shipment_no}' => $shipment->shipment_no,
            '{courier_name}' => $shipment->courier_name ?: 'India Speed Post',
            '{awb_code}' => $shipment->awb_code ?: 'Assigned',
            '{tracking_url}' => $trackingUrl,
            '{product_details}' => $itemsDesc,
            '{estimated_delivery}' => $shipment->estimated_delivery ?: '3-5 Business Days',
            '{shipping_address}' => nl2br(e($shipment->shipping_address ?: 'Address on file')),
            '{logo_url}' => $this->getLogoUrl(),
            '{store_name}' => Setting::get('businessName', 'Shas Jewellery'),
            '{phone}' => Setting::get('phone', '+91 98410 12345'),
            '{email}' => Setting::get('email', 'shasjewelery@gmail.com'),
        ];
    }

    /**
     * Build variables for Order Delivered email.
     */
    protected function buildDeliveryVariables(Order $order, ?Shipment $shipment = null): array
    {
        $itemsDesc = '';
        $items = $shipment?->items ?: $order->items;
        if (is_array($items) && count($items) > 0) {
            $names = [];
            foreach ($items as $it) {
                $pName = $it['product'] ?? $it['product_name'] ?? 'Item';
                $names[] = $pName;
            }
            $itemsDesc = implode(', ', $names);
        } else {
            $itemsDesc = 'Your jewellery package';
        }

        return [
            '{customer_name}' => $order->customer_name ?: ($shipment?->customer_name ?: 'Valued Patron'),
            '{order_no}' => $order->order_no,
            '{product_details}' => $itemsDesc,
            '{delivery_date}' => now()->format('d M, Y'),
            '{logo_url}' => $this->getLogoUrl(),
            '{store_name}' => Setting::get('businessName', 'Shas Jewellery'),
            '{phone}' => Setting::get('phone', '+91 98410 12345'),
            '{email}' => Setting::get('email', 'shasjewelery@gmail.com'),
        ];
    }

    /**
     * Helper to replace variable tokens.
     */
    protected function replaceVariables(string $content, array $variables): string
    {
        return str_replace(array_keys($variables), array_values($variables), $content);
    }

    /**
     * Default Template: Order Created / Confirmation
     */
    protected function getOrderCreatedDefaultTemplate(): string
    {
        return <<<HTML
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>Order Confirmed</title>
</head>
<body style="margin:0;padding:0;background-color:#FBF7F4;font-family:'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#2D1810;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#FBF7F4;padding:30px 15px;">
    <tr>
      <td align="center">
        <table width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background:#ffffff;border-radius:16px;overflow:hidden;box-shadow:0 8px 30px rgba(70,25,1,0.06);border:1px solid #F1E5DF;">
          <!-- Header with Logo -->
          <tr>
            <td style="background:linear-gradient(135deg, #3A1400 0%, #5C2204 50%, #8B3E1F 100%);padding:28px 24px;text-align:center;">
              <table align="center" cellpadding="0" cellspacing="0" style="margin:0 auto;border-collapse:collapse;">
                <tr>
                  <td style="background:#ffffff;border-radius:12px;padding:12px 28px;box-shadow:0 6px 20px rgba(0,0,0,0.18);text-align:center;">
                    <img src="{logo_url}" alt="Shas Jewellery" style="max-height:56px;height:56px;max-width:230px;width:auto;display:block;margin:0 auto;border:0;" />
                  </td>
                </tr>
              </table>
              <p style="margin:12px 0 0;color:#F6D8B8;font-size:11px;letter-spacing:2.5px;text-transform:uppercase;font-weight:600;">Exclusive Handcrafted Elegance</p>
            </td>
          </tr>

          <!-- Banner & Greeting -->
          <tr>
            <td style="padding:30px 30px 20px;">
              <div style="background-color:#FBF4EE;border-left:4px solid #C89B5E;padding:16px 20px;border-radius:6px;margin-bottom:24px;">
                <p style="margin:0;font-size:14px;color:#703513;font-weight:700;">✨ Order Confirmed: {order_no}</p>
                <p style="margin:4px 0 0;font-size:12px;color:#8F5938;">Placed on {order_date} via {channel} • Payment: {payment_status}</p>
              </div>

              <h2 style="margin:0 0 12px;font-size:18px;color:#461901;">Dear {customer_name},</h2>
              <p style="margin:0 0 16px;font-size:14px;line-height:1.6;color:#553B30;">
                Thank you for choosing <strong>{store_name}</strong>! We are delighted to confirm that your order has been received and is being prepared with artisan craftsmanship and utmost care.
              </p>
            </td>
          </tr>

          <!-- Order Items Table with Complete Details -->
          <tr>
            <td style="padding:0 30px 20px;">
              <table width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;border:1px solid #F1E5DF;border-radius:10px;overflow:hidden;">
                <thead>
                  <tr style="background-color:#F8EFE9;color:#5D2910;font-size:11px;text-transform:uppercase;letter-spacing:0.8px;">
                    <th style="padding:12px 14px;text-align:left;font-weight:700;">Item Details</th>
                    <th style="padding:12px;text-align:center;font-weight:700;width:50px;">Qty</th>
                    <th style="padding:12px 14px;text-align:right;font-weight:700;width:95px;">Total</th>
                  </tr>
                </thead>
                <tbody style="font-size:13px;color:#4A2C21;background:#ffffff;">
                  {items_table}
                </tbody>
                <tfoot>
                  {order_summary_rows}
                </tfoot>
              </table>
            </td>
          </tr>

          <!-- Delivery Address -->
          <tr>
            <td style="padding:0 30px 28px;">
              <div style="background-color:#FAFAFA;border:1px solid #ECECEC;border-radius:8px;padding:16px;">
                <p style="margin:0 0 6px;font-size:11px;font-weight:700;color:#785444;text-transform:uppercase;letter-spacing:1px;">Shipping Destination</p>
                <p style="margin:0;font-size:13px;line-height:1.5;color:#4A2C21;">{shipping_address}</p>
              </div>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="background-color:#F7EFE9;padding:24px 30px;border-top:1px solid #EDE0D7;text-align:center;">
              <p style="margin:0 0 8px;font-size:13px;color:#6A3B22;font-weight:600;">Need assistance with your jewellery?</p>
              <p style="margin:0 0 16px;font-size:12px;color:#8D5A40;">Call us at {phone} or email {email}</p>
              <p style="margin:0;font-size:11px;color:#A98776;">© {store_name}. All rights reserved.</p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>
HTML;
    }

    /**
     * Default Template: Shipment Dispatched / Shipped
     */
    protected function getShipmentDispatchedDefaultTemplate(): string
    {
        return <<<HTML
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>Your Order is Shipped</title>
</head>
<body style="margin:0;padding:0;background-color:#FBF7F4;font-family:'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#2D1810;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#FBF7F4;padding:30px 15px;">
    <tr>
      <td align="center">
        <table width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background:#ffffff;border-radius:16px;overflow:hidden;box-shadow:0 8px 30px rgba(70,25,1,0.06);border:1px solid #F1E5DF;">
          <!-- Header with Logo -->
          <tr>
            <td style="background:linear-gradient(135deg, #1C335A 0%, #2A4365 100%);padding:28px 24px;text-align:center;">
              <table align="center" cellpadding="0" cellspacing="0" style="margin:0 auto;border-collapse:collapse;">
                <tr>
                  <td style="background:#ffffff;border-radius:12px;padding:12px 28px;box-shadow:0 6px 20px rgba(0,0,0,0.18);text-align:center;">
                    <img src="{logo_url}" alt="Shas Jewellery" style="max-height:56px;height:56px;max-width:230px;width:auto;display:block;margin:0 auto;border:0;" />
                  </td>
                </tr>
              </table>
              <p style="margin:12px 0 0;color:#BEE3F8;font-size:11px;letter-spacing:2.5px;text-transform:uppercase;font-weight:600;">Dispatch & Delivery Update</p>
            </td>
          </tr>

          <!-- Banner & Status -->
          <tr>
            <td style="padding:32px 30px 20px;">
              <div style="background-color:#EBF8FF;border-left:4px solid #3182CE;padding:16px 20px;border-radius:6px;margin-bottom:24px;">
                <p style="margin:0;font-size:14px;color:#2B6CB0;font-weight:700;">🚚 Your Package Has Been Dispatched!</p>
                <p style="margin:4px 0 0;font-size:12px;color:#4A5568;">Shipment #{shipment_no} for Order {order_no}</p>
              </div>

              <h2 style="margin:0 0 12px;font-size:18px;color:#1A202C;">Hello {customer_name},</h2>
              <p style="margin:0 0 16px;font-size:14px;line-height:1.6;color:#4A5568;">
                Great news! Your handcrafted jewellery has been securely packed and handed over to our courier partner <strong>{courier_name}</strong>. It is now on its way to you!
              </p>

              <!-- Products Included -->
              <div style="background-color:#F7FAFC;border:1px solid #EDF2F7;border-radius:8px;padding:14px 18px;margin-bottom:20px;">
                <p style="margin:0 0 4px;font-size:11px;font-weight:700;color:#718096;text-transform:uppercase;letter-spacing:0.8px;">Items in this Shipment</p>
                <p style="margin:0;font-size:13px;font-weight:600;color:#2D3748;">{product_details}</p>
              </div>
            </td>
          </tr>

          <!-- Tracking Card -->
          <tr>
            <td style="padding:0 30px 28px;">
              <div style="background:linear-gradient(135deg, #F8FAFC 0%, #F1F5F9 100%);border:1px solid #CBD5E1;border-radius:12px;padding:22px;text-align:center;">
                <p style="margin:0 0 6px;font-size:12px;color:#64748B;text-transform:uppercase;letter-spacing:1px;font-weight:700;">Courier & AWB Tracking Code</p>
                <p style="margin:0 0 4px;font-size:18px;font-weight:800;color:#1E293B;letter-spacing:1px;font-family:monospace;">{awb_code}</p>
                <p style="margin:0 0 16px;font-size:12px;color:#475569;">Courier Partner: <strong>{courier_name}</strong> • Estimated Delivery: <strong>{estimated_delivery}</strong></p>

                <a href="{tracking_url}" target="_blank" style="display:inline-block;background:#3182CE;color:#ffffff;text-decoration:none;padding:12px 28px;border-radius:8px;font-size:13px;font-weight:700;letter-spacing:0.5px;box-shadow:0 4px 12px rgba(49,130,206,0.25);">
                  Track Shipment Live →
                </a>
              </div>
            </td>
          </tr>

          <!-- Delivery Address -->
          <tr>
            <td style="padding:0 30px 24px;">
              <div style="background-color:#FAFAFA;border:1px solid #ECECEC;border-radius:8px;padding:14px 18px;">
                <p style="margin:0 0 4px;font-size:11px;font-weight:700;color:#785444;text-transform:uppercase;">Delivery Destination</p>
                <p style="margin:0;font-size:12px;color:#4A2C21;line-height:1.5;">{shipping_address}</p>
              </div>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="background-color:#F8FAFC;padding:24px 30px;border-top:1px solid #E2E8F0;text-align:center;">
              <p style="margin:0 0 8px;font-size:13px;color:#334155;font-weight:600;">Questions regarding your parcel?</p>
              <p style="margin:0 0 16px;font-size:12px;color:#64748B;">Contact our support team at {phone} or {email}</p>
              <p style="margin:0;font-size:11px;color:#94A3B8;">© {store_name}. All rights reserved.</p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>
HTML;
    }

    /**
     * Default Template: Order Delivered (Thank You)
     */
    protected function getOrderDeliveredDefaultTemplate(): string
    {
        return <<<HTML
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>Your Order is Delivered</title>
</head>
<body style="margin:0;padding:0;background-color:#FBF7F4;font-family:'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#2D1810;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#FBF7F4;padding:30px 15px;">
    <tr>
      <td align="center">
        <table width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background:#ffffff;border-radius:16px;overflow:hidden;box-shadow:0 8px 30px rgba(70,25,1,0.06);border:1px solid #F1E5DF;">
          <!-- Header with Logo -->
          <tr>
            <td style="background:linear-gradient(135deg, #1C4D2E 0%, #2F855A 100%);padding:28px 24px;text-align:center;">
              <table align="center" cellpadding="0" cellspacing="0" style="margin:0 auto;border-collapse:collapse;">
                <tr>
                  <td style="background:#ffffff;border-radius:12px;padding:12px 28px;box-shadow:0 6px 20px rgba(0,0,0,0.18);text-align:center;">
                    <img src="{logo_url}" alt="Shas Jewellery" style="max-height:56px;height:56px;max-width:230px;width:auto;display:block;margin:0 auto;border:0;" />
                  </td>
                </tr>
              </table>
              <p style="margin:12px 0 0;color:#C6F6D5;font-size:11px;letter-spacing:2.5px;text-transform:uppercase;font-weight:600;">Delivered with Love</p>
            </td>
          </tr>

          <!-- Banner & Message -->
          <tr>
            <td style="padding:32px 30px 20px;">
              <div style="background-color:#F0FFF4;border-left:4px solid #38A169;padding:16px 20px;border-radius:6px;margin-bottom:24px;">
                <p style="margin:0;font-size:14px;color:#276749;font-weight:700;">🎉 Package Delivered Successfully!</p>
                <p style="margin:4px 0 0;font-size:12px;color:#48BB78;">Delivered on {delivery_date} • Order {order_no}</p>
              </div>

              <h2 style="margin:0 0 12px;font-size:18px;color:#1A202C;">Dear {customer_name},</h2>
              <p style="margin:0 0 16px;font-size:14px;line-height:1.6;color:#4A5568;">
                Your parcel containing <strong>{product_details}</strong> has been marked as delivered! We hope your new handcrafted jewellery adds timeless sparkle and grace to your special moments.
              </p>

              <!-- Care instructions box -->
              <div style="background-color:#FFFBF0;border:1px solid #FEEBC8;border-radius:10px;padding:18px 20px;margin:20px 0;">
                <p style="margin:0 0 8px;font-size:12px;font-weight:700;color:#975A16;text-transform:uppercase;letter-spacing:1px;">✨ Jewellery Care Tips</p>
                <ul style="margin:0;padding-left:18px;font-size:12px;color:#7B341E;line-height:1.6;">
                  <li>Store in an airtight pouch or moisture-free box.</li>
                  <li>Keep away from direct perfume, hairsprays, and harsh chemicals.</li>
                  <li>Gently wipe with a soft cloth after wearing.</li>
                </ul>
              </div>

              <p style="margin:0 0 8px;font-size:14px;line-height:1.6;color:#4A5568;">
                We would love to see how stunning you look! Tag us in your pictures or share your thoughts with us.
              </p>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="background-color:#F7EFE9;padding:24px 30px;border-top:1px solid #EDE0D7;text-align:center;">
              <p style="margin:0 0 8px;font-size:14px;color:#502410;font-weight:700;">Thank You for being a part of {store_name}!</p>
              <p style="margin:0 0 16px;font-size:12px;color:#8F5938;">For inquiries or custom orders, reach us at {phone} or {email}</p>
              <p style="margin:0;font-size:11px;color:#A98776;">© {store_name}. All rights reserved.</p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>
HTML;
    }

    /**
     * Default Template for test email with logo.
     */
    protected function getTestEmailTemplate(): string
    {
        return <<<HTML
<!DOCTYPE html>
<html>
<head><meta charset="utf-8"><title>Test Email</title></head>
<body style="font-family:'Segoe UI',sans-serif;background:#FBF7F4;padding:30px;">
  <div style="max-width:500px;margin:0 auto;background:#fff;border-radius:14px;padding:28px;border:1px solid #EAD8CE;text-align:center;box-shadow:0 4px 20px rgba(70,25,1,0.06);">
    <table align="center" cellpadding="0" cellspacing="0" style="margin:0 auto 16px;border-collapse:collapse;">
      <tr>
        <td style="background:#ffffff;border-radius:10px;padding:10px 24px;border:1px solid #F1E5DF;text-align:center;">
          <img src="{logo_url}" alt="Shas Jewellery" style="max-height:48px;height:48px;width:auto;display:block;margin:0 auto;" />
        </td>
      </tr>
    </table>
    <h2 style="color:#8B3E1F;margin:0 0 10px;font-size:20px;">Shas Jewellery Email Test</h2>
    <p style="color:#553B30;font-size:14px;line-height:1.5;">Your Gmail SMTP credentials are configured and working properly!</p>
    <div style="margin:20px 0;padding:12px;background:#F0FFF4;border:1px solid #C6F6D5;color:#22543D;border-radius:8px;font-weight:bold;font-size:13px;">
      ✓ SMTP Connection & Logo Embedding Verified
    </div>
    <p style="color:#8D5A40;font-size:11px;margin:0;">Timestamp: <strong>{$this->formatNow()}</strong></p>
  </div>
</body>
</html>
HTML;
    }

    protected function formatNow(): string
    {
        return now()->format('Y-m-d H:i:s T');
    }
}
