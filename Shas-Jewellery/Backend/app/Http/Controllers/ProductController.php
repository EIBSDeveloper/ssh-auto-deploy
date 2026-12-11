<?php

namespace App\Http\Controllers;

use App\Models\Product;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class ProductController extends Controller
{
    /**
     * Get all products for the CRM inventory with their complete channel order logs (Optimized O(N+M))
     */
    public function index(Request $request)
    {
        $metaProd = DB::table('products')->selectRaw('COUNT(*) as c, COALESCE(MAX(updated_at),"") as mu')->first();
        $metaOrd = DB::table('orders')->selectRaw('COUNT(*) as c, COALESCE(MAX(updated_at),"") as mu')->first();
        $etag = '"' . md5(($metaProd->c ?? 0) . '|' . ($metaProd->mu ?? '') . '|' . ($metaOrd->c ?? 0) . '|' . ($metaOrd->mu ?? '')) . '"';

        if ($request->header('If-None-Match') === $etag) {
            return response('', 304)
                ->header('ETag', $etag)
                ->header('Cache-Control', 'private, no-cache, must-revalidate');
        }

        $allProducts = DB::table('products')->orderBy('created_at', 'desc')->get();
        $allOrders = DB::table('orders')
            ->select([
                'id', 'order_no', 'customer_name', 'customer_phone', 'channel',
                'status', 'date', 'created_at', 'items', 'amount', 'qty',
                'product_id', 'product_woo_id',
            ])
            ->orderBy('id', 'desc')
            ->get();

        // Build fast in-memory lookup maps for orders
        $ordersByProdId = [];
        $ordersByProdWooId = [];
        $ordersBySku = [];
        $ordersByName = [];

        foreach ($allOrders as $order) {
            $dateIso = $order->date ?: ($order->created_at ? date('c', strtotime((string) $order->created_at)) : now()->toISOString());
            $baseOrder = [
                'id' => $order->id,
                'orderNo' => $order->order_no,
                'customerName' => $order->customer_name,
                'customerPhone' => $order->customer_phone,
                'channel' => strtolower($order->channel ?: 'whatsapp'),
                'status' => $order->status,
                'date' => $dateIso,
            ];

            $items = is_string($order->items) && $order->items !== '' ? json_decode($order->items, true) : (is_array($order->items) ? $order->items : null);

            if (!empty($items) && is_array($items)) {
                foreach ($items as $item) {
                    $itemQty = (int) ($item['qty'] ?? 1);
                    $itemAmount = (float) ($item['total'] ?? (!empty($item['price']) ? $item['price'] * $itemQty : ($order->amount ?? 0)));

                    $itemOrder = array_merge($baseOrder, [
                        'qty' => $itemQty,
                        'amount' => $itemAmount,
                    ]);

                    if (!empty($item['product_id'])) {
                        $ordersByProdId[$item['product_id']][] = $itemOrder;
                    }
                    if (!empty($item['sku'])) {
                        $ordersBySku[$item['sku']][] = $itemOrder;
                    }
                    if (!empty($item['product_name'])) {
                        $ordersByName[$item['product_name']][] = $itemOrder;
                    }
                }
            } else {
                $itemOrder = array_merge($baseOrder, [
                    'qty' => (int) ($order->qty ?? 1),
                    'amount' => (float) ($order->amount ?? 0),
                ]);

                if ($order->product_id) {
                    $ordersByProdId[$order->product_id][] = $itemOrder;
                }
                if ($order->product_woo_id) {
                    $ordersByProdWooId[$order->product_woo_id][] = $itemOrder;
                }
            }
        }

        $getOrders = function ($product) use (&$ordersByProdId, &$ordersByProdWooId, &$ordersBySku, &$ordersByName) {
            $list = [];
            $seenIds = [];

            $candidates = array_merge(
                $ordersByProdId[$product->id] ?? [],
                ($product->woo_id && isset($ordersByProdWooId[$product->woo_id])) ? $ordersByProdWooId[$product->woo_id] : [],
                ($product->sku && isset($ordersBySku[$product->sku])) ? $ordersBySku[$product->sku] : [],
                ($product->name && isset($ordersByName[$product->name])) ? $ordersByName[$product->name] : []
            );

            foreach ($candidates as $o) {
                if (!isset($seenIds[$o['id']])) {
                    $seenIds[$o['id']] = true;
                    $list[] = $o;
                }
            }

            return $list;
        };

        $parents = [];
        $variationsByParentId = [];
        $unmatchedVariations = [];

        foreach ($allProducts as $p) {
            $pArr = (array) $p;
            $pArr['is_active'] = (bool) $pArr['is_active'];
            if (($p->type ?? '') !== 'variation') {
                $parents[] = (object) $pArr;
            } elseif (!empty($p->parent_id)) {
                $variationsByParentId[$p->parent_id][] = (object) $pArr;
            } else {
                $unmatchedVariations[] = (object) $pArr;
            }
        }

        $formattedProducts = [];

        foreach ($parents as $parent) {
            $productData = (array) $parent;
            $productOrders = $getOrders($parent);

            if ($parent->type === 'variable') {
                $productVariations = $variationsByParentId[$parent->woo_id] ?? [];
                if (!empty($unmatchedVariations)) {
                    foreach ($unmatchedVariations as $uv) {
                        if (str_starts_with($uv->name, $parent->name . ' (')) {
                            $productVariations[] = $uv;
                        }
                    }
                }

                $variantsList = [];
                $igSum = 0; $webSum = 0; $waSum = 0; $crmSum = 0; $balSum = 0;

                foreach ($productVariations as $v) {
                    $vOrders = $getOrders($v);
                    if (!empty($vOrders)) {
                        $productOrders = array_merge($productOrders, $vOrders);
                    }
                    $color = trim(str_replace(['(', ')'], '', str_replace($parent->name, '', $v->name)));
                    $data = (array) $v;
                    $data['color'] = $color ?: $v->name;
                    $data['orders'] = $vOrders;
                    $variantsList[] = $data;

                    $igSum += (int) ($v->ig_qty ?? 0);
                    $webSum += (int) ($v->web_qty ?? 0);
                    $waSum += (int) ($v->wa_qty ?? 0);
                    $crmSum += (int) ($v->crm_qty ?? 0);
                    $balSum += (int) ($v->balance_qty ?? 0);
                }

                $productData['variants'] = $variantsList;

                $uniqueOrders = [];
                $seen = [];
                foreach ($productOrders as $po) {
                    if (!isset($seen[$po['id']])) {
                        $seen[$po['id']] = true;
                        $uniqueOrders[] = $po;
                    }
                }
                $productOrders = $uniqueOrders;

                $productData['ig_qty'] = $igSum;
                $productData['web_qty'] = $webSum;
                $productData['wa_qty'] = $waSum;
                $productData['crm_qty'] = $crmSum;
                $productData['balance_qty'] = $balSum;
            } else {
                $productData['variants'] = [];
            }

            $productData['orders'] = $productOrders;
            $formattedProducts[] = $productData;
        }

        usort($formattedProducts, function ($a, $b) {
            return strtotime((string) ($b['created_at'] ?? '')) - strtotime((string) ($a['created_at'] ?? ''));
        });

        return response()->json([
            'success' => true,
            'data' => $formattedProducts,
        ])->header('ETag', $etag)->header('Cache-Control', 'private, no-cache, must-revalidate');
    }

    /**
     * Update stock for a specific channel
     */
    public function updateStock(Request $request, $id)
    {
        $request->validate([
            'ig_qty' => 'integer',
            'wa_qty' => 'integer',
            'crm_qty' => 'integer',
            'is_active' => 'boolean'
        ]);

        $product = Product::findOrFail($id);
        
        if ($request->has('ig_qty')) $product->ig_qty = $request->ig_qty;
        if ($request->has('wa_qty')) $product->wa_qty = $request->wa_qty;
        if ($request->has('crm_qty')) $product->crm_qty = $request->crm_qty;
        if ($request->has('is_active')) $product->is_active = $request->is_active;

        $product->save();

        return response()->json([
            'success' => true,
            'message' => 'Product updated successfully',
            'data' => $product
        ]);
    }
}
