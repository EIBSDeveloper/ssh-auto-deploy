<?php

namespace App\Http\Controllers;

use App\Models\Order;
use App\Models\Notification;
use App\Services\EmailNotificationService;
use Illuminate\Http\Request;

class OrderController extends Controller
{
    protected EmailNotificationService $emailService;

    public function __construct(EmailNotificationService $emailService)
    {
        $this->emailService = $emailService;
    }
    /**
     * Store a newly created order from the registration portal or quick form.
     */
    public function store(Request $request)
    {
        $validated = $request->validate([
            'channel' => 'required|string|in:whatsapp,instagram,web',
            'product_id' => 'nullable|integer',
            'product_woo_id' => 'nullable|integer',
            'product_name' => 'nullable|string',
            'customer_name' => 'required|string|max:255',
            'customer_phone' => 'nullable|string|max:50',
            'customer_email' => 'nullable|email|max:255',
            'shipping_address' => 'nullable|string',
            'delivery_mode' => 'nullable|string',
            'shipping_fee' => 'nullable|numeric',
            'discount' => 'nullable|numeric',
            'qty' => 'nullable|integer|min:0',
            'amount' => 'nullable|numeric',
            'items' => 'nullable|array',
        ]);

        // Generate a random order number
        $orderNo = '#ORD-' . strtoupper(substr(uniqid(), -6));

        $order = Order::create([
            'woo_order_id' => null, // Manual order, no woo ID
            'product_id' => $validated['product_id'] ?? null,
            'product_woo_id' => $validated['product_woo_id'] ?? null,
            'order_no' => $orderNo,
            'customer_name' => $validated['customer_name'],
            'customer_phone' => $validated['customer_phone'] ?? null,
            'customer_email' => $validated['customer_email'] ?? null,
            'shipping_address' => $validated['shipping_address'] ?? null,
            'delivery_mode' => $validated['delivery_mode'] ?? 'normal',
            'shipping_fee' => $validated['shipping_fee'] ?? 0,
            'discount' => $validated['discount'] ?? 0,
            'channel' => $validated['channel'],
            'qty' => $validated['qty'] ?? 0,
            'amount' => $validated['amount'] ?? 0,
            'items' => $validated['items'] ?? null,
            'status' => 'Pending',
            'date' => now(),
        ]);

        Notification::create([
            'message' => '<strong class="text-sm mr-1">New Order</strong> from <strong>' . $order->customer_name . '</strong>',
            'profile' => 'user-profile.jpeg',
            'order_id' => $order->id,
            'is_read' => false,
        ]);

        // Send Order Confirmation Email to customer only if order has products and amount > 0
        $hasProducts = (!empty($order->items) && count($order->items) > 0) || !empty($order->product_id) || !empty($order->product_name) || (float)$order->amount > 0;
        if ($hasProducts) {
            $this->emailService->sendOrderCreated($order);
        }

        return response()->json([
            'success' => true,
            'message' => 'Order created successfully',
            'data' => $order
        ], 201);
    }

    /**
     * Lightweight endpoint for sidebar pending orders badge (transfers < 100 bytes).
     */
    public function pendingCount()
    {
        return response()->json([
            'success' => true,
            'count' => Order::where('status', 'Pending')->count(),
        ]);
    }

    /**
     * Lightweight change-detection probe for orders polling.
     */
    public function syncCheck()
    {
        $row = \Illuminate\Support\Facades\DB::table('orders')
            ->selectRaw('COUNT(*) as cnt, COALESCE(MAX(id), 0) as max_id, COALESCE(MAX(updated_at), "") as max_updated')
            ->first();

        return response()->json([
            'success' => true,
            'count' => (int) ($row->cnt ?? 0),
            'last_order_id' => (int) ($row->max_id ?? 0),
            'last_updated' => (string) ($row->max_updated ?? ''),
        ]);
    }

    /**
     * Get all orders with slim product and shipment projections + ETag caching.
     */
    public function index(Request $request)
    {
        $user = $request->user();
        $isSuperAdmin = $user && ($user->email === 'admin@shas.com' || $user->roles->contains('name', 'Super Admin') || $user->roles->contains('name', 'Admin'));
        if ($user && !$isSuperAdmin) {
            $hasView = false;
            try {
                $hasView = $user->can('Orders & Billing:View') || $user->hasPermissionTo('Orders & Billing:View', 'sanctum');
            } catch (\Throwable $e) {
                // ignore
            }
            if (!$hasView) {
                $perms = $user->getFormattedPermissions();
                if (empty($perms['Orders & Billing']['View'])) {
                    return response()->json(['message' => 'Unauthorized action.'], 403);
                }
            }
        }

        $metaOrder = \Illuminate\Support\Facades\DB::table('orders')
            ->selectRaw('COUNT(*) as c, COALESCE(MAX(id),0) as mid, COALESCE(MAX(updated_at),"") as mu')
            ->first();
        $metaShip = \Illuminate\Support\Facades\DB::table('shipments')
            ->selectRaw('COUNT(*) as c, COALESCE(MAX(updated_at),"") as mu')
            ->first();
        $etag = '"' . md5(($metaOrder->c ?? 0) . '|' . ($metaOrder->mid ?? 0) . '|' . ($metaOrder->mu ?? '') . '|' . ($metaShip->c ?? 0) . '|' . ($metaShip->mu ?? '')) . '"';

        if ($request->header('If-None-Match') === $etag) {
            return response('', 304)
                ->header('ETag', $etag)
                ->header('Cache-Control', 'private, no-cache, must-revalidate');
        }

        $rawOrders = \Illuminate\Support\Facades\DB::table('orders')
            ->select([
                'id', 'woo_order_id', 'product_id', 'product_woo_id', 'product_name',
                'order_no', 'customer_name', 'customer_phone', 'customer_email',
                'shipping_address', 'delivery_mode', 'shipping_fee', 'discount',
                'channel', 'qty', 'amount', 'items', 'status', 'payment_status',
                'shipment_id', 'awb_code', 'tracking_url', 'date', 'created_at', 'updated_at',
            ])
            ->orderBy('id', 'desc')
            ->get();

        $productsById = \Illuminate\Support\Facades\DB::table('products')
            ->select(['id', 'name', 'sku', 'woo_id', 'balance_qty'])
            ->get()
            ->keyBy('id')
            ->all();

        $shipmentsByOrderId = \Illuminate\Support\Facades\DB::table('shipments')
            ->whereNotNull('order_id')
            ->select(['id', 'order_id', 'shipment_no', 'awb_code', 'courier_name', 'city', 'state', 'pincode', 'status'])
            ->get()
            ->keyBy('order_id')
            ->all();

        $orders = [];
        foreach ($rawOrders as $o) {
            $arr = (array) $o;
            $arr['shipping_fee'] = (float) ($arr['shipping_fee'] ?? 0);
            $arr['discount'] = (float) ($arr['discount'] ?? 0);
            $arr['amount'] = (float) ($arr['amount'] ?? 0);
            $arr['items'] = is_string($arr['items']) && $arr['items'] !== ''
                ? json_decode($arr['items'], true)
                : (is_array($arr['items']) ? $arr['items'] : null);
            $arr['product'] = ($o->product_id && isset($productsById[(int) $o->product_id]))
                ? (array) $productsById[(int) $o->product_id]
                : null;
            $arr['shipment'] = isset($shipmentsByOrderId[(int) $o->id])
                ? (array) $shipmentsByOrderId[(int) $o->id]
                : null;
            $orders[] = $arr;
        }

        return response()->json([
            'success' => true,
            'data' => $orders,
        ])->header('ETag', $etag)->header('Cache-Control', 'private, no-cache, must-revalidate');
    }

    /**
     * Get a specific order by its ID or order_no.
     */
    public function show($id)
    {
        $order = Order::with(['product', 'shipment'])->where('id', $id)->orWhere('order_no', $id)->orWhere('order_no', '#' . $id)->first();

        if (!$order) {
            return response()->json([
                'success' => false,
                'message' => 'Order not found'
            ], 404);
        }

        return response()->json([
            'success' => true,
            'data' => $order
        ]);
    }

    /**
     * Get a specific order by its order_no.
     */
    public function showByOrderNo($orderNo)
    {
        // First try exact match, then try with '#' prefixed in case the frontend strips it
        $order = Order::with('product')->where('order_no', $orderNo)->orWhere('order_no', '#' . $orderNo)->first();

        if (!$order) {
            return response()->json([
                'success' => false,
                'message' => 'Order not found'
            ], 404);
        }

        return response()->json([
            'success' => true,
            'data' => $order
        ]);
    }

    /**
     * Helper to deduct stock from the specific channel
     */
    private function deductChannelStock($productId, $qty, $channel)
    {
        $prod = \App\Models\Product::find($productId);
        if (!$prod || $qty <= 0) return;

        $channel = strtolower($channel ?: 'whatsapp');

        if ($channel === 'whatsapp') {
            if ($prod->wa_qty >= $qty) {
                $prod->wa_qty -= $qty;
            } else {
                $remainder = $qty - $prod->wa_qty;
                $prod->wa_qty = 0;
                $prod->crm_qty = max(0, $prod->crm_qty - $remainder);
            }
        } elseif ($channel === 'instagram') {
            if ($prod->ig_qty >= $qty) {
                $prod->ig_qty -= $qty;
            } else {
                $remainder = $qty - $prod->ig_qty;
                $prod->ig_qty = 0;
                $prod->crm_qty = max(0, $prod->crm_qty - $remainder);
            }
        } elseif ($channel === 'web') {
            if ($prod->web_qty >= $qty) {
                $prod->web_qty -= $qty;
            } else {
                $remainder = $qty - $prod->web_qty;
                $prod->web_qty = 0;
                $prod->crm_qty = max(0, $prod->crm_qty - $remainder);
            }
        } else {
            $prod->crm_qty = max(0, $prod->crm_qty - $qty);
        }

        $prod->save();
    }

    /**
     * Helper to restore stock to the specific channel
     */
    private function restoreChannelStock($productId, $qty, $channel)
    {
        $prod = \App\Models\Product::find($productId);
        if (!$prod || $qty <= 0) return;

        $channel = strtolower($channel ?: 'whatsapp');

        if ($channel === 'whatsapp') {
            $prod->wa_qty += $qty;
        } elseif ($channel === 'instagram') {
            $prod->ig_qty += $qty;
        } elseif ($channel === 'web') {
            $prod->web_qty += $qty;
        } else {
            $prod->crm_qty += $qty;
        }

        $prod->save();
    }

    /**
     * Update an order (e.g., to confirm, select multiple products, and deduct channel stock).
     */
    public function update(Request $request, $id)
    {
        $user = $request->user();
        $isSuperAdmin = $user && ($user->email === 'admin@shas.com' || $user->roles->contains('name', 'Super Admin') || $user->roles->contains('name', 'Admin'));
        if ($user && !$isSuperAdmin) {
            $hasEdit = false;
            try {
                $hasEdit = $user->can('Orders & Billing:Edit') || $user->hasPermissionTo('Orders & Billing:Edit', 'sanctum');
            } catch (\Throwable $e) {
                // ignore
            }
            if (!$hasEdit) {
                $perms = $user->getFormattedPermissions();
                if (empty($perms['Orders & Billing']['Edit'])) {
                    return response()->json(['message' => 'Unauthorized action.'], 403);
                }
            }
        }

        $order = is_numeric($id) ? Order::find($id) : null;
        if (!$order) {
            $order = Order::where('order_no', $id)
                ->orWhere('order_no', '#' . $id)
                ->orWhere('order_no', '#' . ltrim($id, '#'))
                ->orWhere('id', $id)
                ->first();
        }

        if (!$order) {
            return response()->json(['success' => false, 'message' => 'Order not found.'], 404);
        }

        $validated = $request->validate([
            'status' => 'sometimes|string',
            'payment_status' => 'sometimes|string',
            'customer_name' => 'sometimes|nullable|string',
            'customer_phone' => 'sometimes|nullable|string',
            'customer_email' => 'sometimes|nullable|string',
            'shipping_address' => 'sometimes|nullable|string',
            'qty' => 'sometimes|nullable|integer|min:0',
            'product_id' => 'sometimes|nullable|integer',
            'product_name' => 'sometimes|nullable|string',
            'amount' => 'sometimes|nullable|numeric',
            'delivery_mode' => 'sometimes|nullable|string',
            'shipping_fee' => 'sometimes|nullable|numeric',
            'discount' => 'sometimes|nullable|numeric',
            'items' => 'sometimes|nullable|array',
        ]);

        $channel = $order->channel ?: ($validated['channel'] ?? 'whatsapp');

        // Check if status is transitioning from Pending to a confirmed state to deduct stock
        $activeStates = ['Confirmed', 'Processing', 'Packed', 'Shipped', 'Delivered', 'Completed'];
        if (isset($validated['status']) && strtolower($order->status) === 'pending' && in_array(ucfirst(strtolower($validated['status'])), $activeStates)) {
            if (!empty($validated['items']) && is_array($validated['items'])) {
                foreach ($validated['items'] as $item) {
                    if (!empty($item['product_id']) && !empty($item['qty'])) {
                        $this->deductChannelStock($item['product_id'], (int)$item['qty'], $channel);
                    }
                }
            } elseif (!empty($validated['product_id']) || $order->product_id) {
                $productId = $validated['product_id'] ?? $order->product_id;
                $qtyToDeduct = $validated['qty'] ?? $order->qty;
                $this->deductChannelStock($productId, (int)$qtyToDeduct, $channel);
            }
            $validated['date'] = now();
        }

        // Check if confirmed order is being cancelled/refunded to restore stock
        if (isset($validated['status']) && in_array(ucfirst(strtolower($validated['status'])), ['Cancelled', 'Refunded', 'Failed', 'Return', 'Retrun']) && in_array(ucfirst(strtolower($order->status)), ['Confirmed', 'Processing', 'Packed', 'Shipped', 'Completed'])) {
            $itemsToRestore = !empty($order->items) && is_array($order->items) ? $order->items : (!empty($order->product_id) ? [['product_id' => $order->product_id, 'qty' => $order->qty]] : []);
            foreach ($itemsToRestore as $item) {
                if (!empty($item['product_id']) && !empty($item['qty'])) {
                    $this->restoreChannelStock($item['product_id'], (int)$item['qty'], $channel);
                }
            }
        }

        if (isset($validated['payment_status']) && strtolower($validated['payment_status']) === 'paid' && strtolower($order->payment_status) !== 'paid') {
            Notification::create([
                'message' => '<strong class="text-sm mr-1">Payment Received</strong> for <strong>' . $order->order_no . '</strong>',
                'profile' => 'profile-34.jpeg',
                'order_id' => $order->id,
                'is_read' => false,
            ]);
        }

        if (isset($validated['status']) && in_array($validated['status'], ['Shipped', 'Delivered', 'Completed']) && $order->status !== $validated['status']) {
            Notification::create([
                'message' => '<strong class="text-sm mr-1">Order ' . $validated['status'] . '</strong> <strong>' . $order->order_no . '</strong>',
                'profile' => 'profile-16.jpeg',
                'order_id' => $order->id,
                'is_read' => false,
            ]);

            if ($validated['status'] === 'Delivered') {
                $this->emailService->sendOrderDelivered($order, $order->shipment);
            } elseif ($validated['status'] === 'Shipped' && $order->shipment) {
                $this->emailService->sendShipmentDispatched($order->shipment);
            }
        }

        $previousStatus = strtolower($order->status);
        $previousHadProducts = (!empty($order->items) && count($order->items) > 0) || !empty($order->product_id) || (float)$order->amount > 0;

        $order->update($validated);
        $order->refresh();

        $newStatus = strtolower($order->status);
        $hasProductsNow = (!empty($order->items) && count($order->items) > 0) || !empty($order->product_id) || !empty($order->product_name) || (float)$order->amount > 0;

        // If order was confirmed with products (or transitioned from pending/empty to having products)
        $isNowConfirmed = in_array(ucfirst($newStatus), ['Confirmed', 'Processing', 'Packed', 'Completed']);
        $shouldSendConfirmation = $hasProductsNow && ($isNowConfirmed || $request->boolean('send_email') || (!$previousHadProducts && $hasProductsNow) || ($previousStatus === 'pending' && $newStatus !== 'pending'));

        if ($shouldSendConfirmation && !in_array(ucfirst($newStatus), ['Shipped', 'Delivered', 'Cancelled', 'Refunded'])) {
            $this->emailService->sendOrderCreated($order);
        }

        return response()->json([
            'success' => true,
            'message' => 'Order updated successfully',
            'data' => $order
        ]);
    }

    /**
     * Resend or manually send Order Confirmation email to customer.
     */
    public function resendConfirmationEmail($id)
    {
        $order = is_numeric($id) ? Order::with(['product', 'shipment'])->find($id) : null;
        if (!$order) {
            $order = Order::with(['product', 'shipment'])->where('order_no', $id)->orWhere('order_no', '#' . ltrim($id, '#'))->first();
        }

        if (!$order) {
            return response()->json(['success' => false, 'message' => 'Order not found.'], 404);
        }

        if (empty($order->customer_email) || !filter_var($order->customer_email, FILTER_VALIDATE_EMAIL)) {
            return response()->json(['success' => false, 'message' => 'This order does not have a valid customer email address.'], 422);
        }

        $sent = $this->emailService->sendOrderCreated($order);
        if ($sent) {
            return response()->json([
                'success' => true,
                'message' => "Order confirmation email sent to {$order->customer_email}!"
            ]);
        }

        return response()->json([
            'success' => false,
            'message' => "Failed to send email. Check SMTP settings and connection."
        ], 500);
    }

    /**
     * Hard delete an order.
     */
    public function destroy(Request $request, $id)
    {
        $user = $request->user();
        $isSuperAdmin = $user && ($user->email === 'admin@shas.com' || $user->roles->contains('name', 'Super Admin') || $user->roles->contains('name', 'Admin'));
        if ($user && !$isSuperAdmin) {
            $hasDelete = false;
            try {
                $hasDelete = $user->can('Orders & Billing:Delete') || $user->hasPermissionTo('Orders & Billing:Delete', 'sanctum');
            } catch (\Throwable $e) {
                // ignore
            }
            if (!$hasDelete) {
                $perms = $user->getFormattedPermissions();
                if (empty($perms['Orders & Billing']['Delete'])) {
                    return response()->json(['message' => 'Unauthorized action.'], 403);
                }
            }
        }

        $order = is_numeric($id) ? Order::find($id) : null;
        if (!$order) {
            $order = Order::where('order_no', $id)
                ->orWhere('order_no', '#' . $id)
                ->orWhere('order_no', '#' . ltrim($id, '#'))
                ->orWhere('id', $id)
                ->first();
        }

        if (!$order) {
            return response()->json(['success' => false, 'message' => 'Order not found.'], 404);
        }
        
        // If it was already confirmed and has stock deducted, restore channel stock
        if (in_array($order->status, ['Confirmed', 'Processing', 'Packed', 'Shipped', 'Completed'])) {
            $channel = $order->channel ?: 'whatsapp';
            $itemsToRestore = !empty($order->items) && is_array($order->items) ? $order->items : (!empty($order->product_id) ? [['product_id' => $order->product_id, 'qty' => $order->qty]] : []);
            foreach ($itemsToRestore as $item) {
                if (!empty($item['product_id']) && !empty($item['qty'])) {
                    $this->restoreChannelStock($item['product_id'], (int)$item['qty'], $channel);
                }
            }
        }

        $order->delete();

        return response()->json([
            'success' => true,
            'message' => 'Order deleted permanently'
        ]);
    }
}
