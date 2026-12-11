<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use Illuminate\Support\Facades\Http;
use App\Models\Order;
use App\Models\Product;

class SyncWooOrders extends Command
{
    protected $signature = 'woo:sync-orders';
    protected $description = 'Fetch orders from WooCommerce and sync to local database';

    public function handle()
    {
        $this->info('Starting WooCommerce Orders sync...');

        $url = 'https://shasjewellery.com/wp-json/wc/v3/orders';
        $ck = 'ck_846a2de4736c8406f7236bafdc87af584a6063ff';
        $cs = 'cs_0171c5521df265f05136a48146be16455f5b0e39';

        $page = 1;
        $hasMore = true;

        while ($hasMore) {
            $this->info("Fetching page {$page}...");
            $response = Http::withBasicAuth($ck, $cs)
                            ->get($url, [
                                'per_page' => 100,
                                'page' => $page,
                            ]);

            if ($response->failed()) {
                $this->error('Failed to fetch orders: ' . $response->body());
                return;
            }

            $orders = $response->json();

            if (empty($orders)) {
                $hasMore = false;
                break;
            }

            foreach ($orders as $wooOrder) {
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

                $status = $statusMap[$wooOrder['status']] ?? 'Pending';
                
                // Map payment status from WooCommerce order data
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

                foreach ($wooOrder['line_items'] as $item) {
                    $product = Product::where('woo_id', $item['product_id'])->orWhere('woo_id', $item['variation_id'])->first();
                    
                    Order::updateOrCreate(
                        [
                            'woo_order_id' => $wooOrder['id'],
                            'product_woo_id' => $item['variation_id'] ?: $item['product_id']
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
                            'status' => $status,
                            'date' => date('Y-m-d H:i:s', strtotime($wooOrder['date_created']))
                        ]
                    );
                }
            }
            
            $totalPages = $response->header('X-WP-TotalPages');
            if (!$totalPages || $page >= (int) $totalPages) {
                $hasMore = false;
            } else {
                $page++;
            }
        }

        $this->info('WooCommerce Orders sync completed successfully!');
    }
}
