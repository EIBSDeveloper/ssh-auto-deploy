<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class CustomerController extends Controller
{
    public function index(Request $request)
    {
        $metaOrd = DB::table('orders')->selectRaw('COUNT(*) as c, COALESCE(MAX(updated_at),"") as mu')->first();
        $etag = '"' . md5(($metaOrd->c ?? 0) . '|' . ($metaOrd->mu ?? '')) . '"';

        if ($request->header('If-None-Match') === $etag) {
            return response('', 304)
                ->header('ETag', $etag)
                ->header('Cache-Control', 'private, no-cache, must-revalidate');
        }

        $orders = DB::table('orders')
            ->select([
                'id', 'order_no', 'customer_phone', 'customer_name', 'customer_email',
                'shipping_address', 'channel', 'product_name', 'items', 'amount',
                'status', 'delivery_mode', 'date', 'created_at',
            ])
            ->where(function ($q) {
                $q->where(function ($q1) {
                    $q1->whereNotNull('customer_phone')->where('customer_phone', '!=', '');
                })->orWhere(function ($q2) {
                    $q2->whereNotNull('customer_name')->where('customer_name', '!=', '');
                });
            })
            ->orderBy('date', 'desc')
            ->get();

        $unique = [];
        foreach ($orders as $order) {
            $phone = trim((string) ($order->customer_phone ?? ''));
            $name = trim((string) ($order->customer_name ?? ''));

            $key = $phone ?: $name;
            if (!$key) {
                continue;
            }

            $amount = (float) $order->amount;

            $productName = $order->product_name;
            $items = is_string($order->items) && $order->items !== ''
                ? json_decode($order->items, true)
                : (is_array($order->items) ? $order->items : null);

            if (!$productName && is_array($items) && count($items) > 0) {
                $firstItem = $items[0];
                $productName = is_array($firstItem) ? ($firstItem['name'] ?? $firstItem['product_name'] ?? 'Jewelry Item') : 'Jewelry Item';
                if (count($items) > 1) {
                    $productName .= ' +' . (count($items) - 1) . ' more';
                }
            }
            if (!$productName) {
                $productName = 'Jewelry Order';
            }

            $rawTs = $order->date ? strtotime((string) $order->date) : ($order->created_at ? strtotime((string) $order->created_at) : false);
            $orderDate = $rawTs !== false ? date('d M Y', $rawTs) : 'N/A';

            $orderItem = [
                'id' => $order->order_no ?: ('#ORD-' . $order->id),
                'db_id' => $order->id,
                'date' => $orderDate,
                'raw_date' => $order->date ?: $order->created_at,
                'product' => $productName,
                'amount' => '₹' . number_format($amount),
                'amount_raw' => $amount,
                'status' => $order->status ?: 'Completed',
                'delivery_mode' => $order->delivery_mode ?: 'Standard',
            ];

            if (!isset($unique[$key])) {
                $email = $order->customer_email;
                if (!$email && $name) {
                    $cleanName = strtolower(preg_replace('/[^a-zA-Z0-9]/', '', $name));
                    $email = $cleanName ? ($cleanName . '@gmail.com') : '';
                }

                $address = $order->shipping_address ?: 'India';
                $channel = strtolower((string) ($order->channel ?? ''));
                $channelNormalized = ($channel === 'web' || $channel === 'website')
                    ? 'web'
                    : ($channel === 'whatsapp' ? 'whatsapp' : 'instagram');

                $unique[$key] = [
                    'id' => $key,
                    'customer' => $key,
                    'name' => $name ?: 'Customer',
                    'email' => $email,
                    'address' => $address,
                    'channel' => $channelNormalized,
                    'phone' => $phone ?: 'N/A',
                    'order' => 0,
                    'spent_raw' => 0,
                    'joined_raw' => $order->date ?: $order->created_at,
                    'orders' => [],
                ];
            }

            if ((empty($unique[$key]['email']) || str_ends_with($unique[$key]['email'], '@gmail.com')) && !empty($order->customer_email)) {
                $unique[$key]['email'] = $order->customer_email;
            }
            if ($unique[$key]['address'] === 'India' && !empty($order->shipping_address)) {
                $unique[$key]['address'] = $order->shipping_address;
            }

            $unique[$key]['order'] += 1;
            $unique[$key]['spent_raw'] += $amount;
            $unique[$key]['orders'][] = $orderItem;

            if ($order->date && (!$unique[$key]['joined_raw'] || $order->date < $unique[$key]['joined_raw'])) {
                $unique[$key]['joined_raw'] = $order->date;
            }
        }

        $final = array_values($unique);
        foreach ($final as &$f) {
            $f['spent'] = '₹' . number_format($f['spent_raw']);
            $joinedTs = $f['joined_raw'] ? strtotime((string) $f['joined_raw']) : false;
            $f['joined'] = $joinedTs !== false ? date('d M Y', $joinedTs) : 'N/A';

            $spent = $f['spent_raw'];
            if ($spent >= 50000) {
                $f['tier'] = 'PLATINUM ELITE';
            } elseif ($spent >= 15000) {
                $f['tier'] = 'GOLD INNER CIRCLE';
            } elseif ($spent >= 3000) {
                $f['tier'] = 'SILVER PRIVILEGE';
            } else {
                $f['tier'] = 'BRONZE MEMBER';
            }
        }

        return response()->json([
            'success' => true,
            'data' => $final,
        ])->header('ETag', $etag)->header('Cache-Control', 'private, no-cache, must-revalidate');
    }
}
