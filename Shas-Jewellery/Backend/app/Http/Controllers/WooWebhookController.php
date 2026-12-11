<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use App\Models\Order;
use App\Models\Product;
use Illuminate\Support\Facades\Log;

class WooWebhookController extends Controller
{
    public function handleOrder(Request $request)
    {
        // WooCommerce sends the order payload directly in the request body
        $wooOrder = $request->all();

        // Check if it is a WooCommerce ping request (connection test)
        if ($request->header('X-WC-Webhook-Topic') === 'action.ping' || isset($wooOrder['webhook_id'])) {
            Log::info("WooCommerce Webhook Ping received. Webhook ID: " . ($wooOrder['webhook_id'] ?? $request->header('X-WC-Webhook-ID', 'unknown')));
            return response()->json(['message' => 'Ping successful'], 200);
        }

        if (!isset($wooOrder['id'])) {
            return response()->json(['message' => 'Invalid payload'], 400);
        }

        Log::info("WooCommerce Webhook Order ID: {$wooOrder['id']} Status: {$wooOrder['status']}");

        $statusMap = [
            'pending' => 'Pending',
            'processing' => 'Processing',
            'on-hold' => 'Processing',
            'completed' => 'Delivered',
            'cancelled' => 'Cancelled',
            'refunded' => 'Cancelled',
            'failed' => 'Cancelled',
            'trash' => 'Cancelled',
        ];

        $newStatus = $statusMap[$wooOrder['status']] ?? 'Pending';
        
        // Map payment status from WooCommerce webhook
        $paymentStatus = 'Pending';
        if (!empty($wooOrder['date_paid']) || in_array($wooOrder['status'], ['processing', 'completed'])) {
            $paymentStatus = 'Paid';
        } elseif (in_array($wooOrder['status'], ['cancelled', 'failed'])) {
            $paymentStatus = 'Unpaid';
        } elseif ($wooOrder['status'] === 'refunded') {
            $paymentStatus = 'Refunded';
        }

        $customerName = trim(($wooOrder['billing']['first_name'] ?? '') . ' ' . ($wooOrder['billing']['last_name'] ?? ''));
        if (!$customerName) {
            $customerName = 'Guest';
        }
        $customerPhone = $wooOrder['billing']['phone'] ?? ($wooOrder['shipping']['phone'] ?? null);

        foreach ($wooOrder['line_items'] ?? [] as $item) {
            $wooProductId = $item['variation_id'] ?: $item['product_id'];
            $product = Product::where('woo_id', $wooProductId)->first();

            // Find existing order item in DB
            $existingOrder = Order::where('woo_order_id', $wooOrder['id'])
                ->where('product_woo_id', $wooProductId)
                ->first();

            $oldStatus = $existingOrder ? $existingOrder->status : null;
            
            // Determine stock changes needed for "web_qty"
            $stockChange = 0;

            if (!$existingOrder) {
                // New order: if it's a valid active order, reduce stock
                if (in_array($newStatus, ['Pending', 'Processing', 'Delivered'])) {
                    $stockChange = -($item['quantity']);
                }
            } else {
                // Status change
                $wasActive = in_array($oldStatus, ['Pending', 'Processing', 'Delivered']);
                $isNowActive = in_array($newStatus, ['Pending', 'Processing', 'Delivered']);

                if ($wasActive && !$isNowActive) {
                    // Order cancelled/refunded -> RESTORE stock
                    $stockChange = $existingOrder->qty;
                } elseif (!$wasActive && $isNowActive) {
                    // Order was cancelled, now reactivated -> REDUCE stock
                    $stockChange = -($existingOrder->qty);
                } elseif ($wasActive && $isNowActive && $existingOrder->qty != $item['quantity']) {
                    // Quantity changed while active
                    $stockChange = $existingOrder->qty - $item['quantity'];
                }
            }

            // Apply stock change to the web channel only
            if ($product && $stockChange !== 0) {
                $product->web_qty = max(0, $product->web_qty + $stockChange);
                $product->save();
                Log::info("Adjusted web_qty for product {$product->id} by {$stockChange}");
            }

            // Update or create the order log
            Order::updateOrCreate(
                [
                    'woo_order_id' => $wooOrder['id'],
                    'product_woo_id' => $wooProductId
                ],
                [
                    'product_id' => $product ? $product->id : null,
                    'order_no' => '#' . $wooOrder['number'],
                    'product_name' => $item['name'],
                    'customer_name' => $customerName,
                    'customer_phone' => $customerPhone,
                    'channel' => 'web',
                    'qty' => $item['quantity'],
                    'amount' => $item['total'],
                    'payment_status' => $paymentStatus,
                    'status' => $newStatus,
                    'date' => date('Y-m-d H:i:s', strtotime($wooOrder['date_created']))
                ]
            );
        }

        return response()->json(['message' => 'Order synced successfully']);
    }
}
