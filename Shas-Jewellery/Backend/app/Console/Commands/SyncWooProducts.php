<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use Illuminate\Support\Facades\Http;
use App\Models\Product;

class SyncWooProducts extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'woo:sync-products';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Fetch products from WooCommerce and sync inventory balances';

    /**
     * Execute the console command.
     */
    public function handle()
    {
        $this->info('Starting WooCommerce sync...');

        $url = 'https://shasjewellery.com/wp-json/wc/v3/products';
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
                $this->error('Failed to fetch products: ' . $response->body());
                return;
            }

            $products = $response->json();

            if (empty($products)) {
                $hasMore = false;
                break;
            }

            foreach ($products as $wooProduct) {
                $qty = $wooProduct['stock_quantity'] ?? 0;
                
                $category = !empty($wooProduct['categories']) ? $wooProduct['categories'][0]['name'] : null;
                $imageUrl = !empty($wooProduct['images']) ? $wooProduct['images'][0]['src'] : null;
                $type = $wooProduct['type'] ?? 'simple';

                Product::updateOrCreate(
                    ['woo_id' => $wooProduct['id']],
                    [
                        'name' => $wooProduct['name'],
                        'sku' => $wooProduct['sku'] ?? null,
                        'type' => $type,
                        'category' => $category,
                        'image_url' => $imageUrl,
                        'price' => !empty($wooProduct['price']) ? $wooProduct['price'] : 0,
                        'web_qty' => $qty,
                    ]
                );

                // If variable, fetch variations and save them as separate entries
                if ($type === 'variable') {
                    $variationsUrl = "https://shasjewellery.com/wp-json/wc/v3/products/{$wooProduct['id']}/variations";
                    $varResponse = Http::withBasicAuth($ck, $cs)->get($variationsUrl);
                    if ($varResponse->successful()) {
                        $variations = $varResponse->json();
                        foreach ($variations as $variation) {
                            $varQty = $variation['stock_quantity'] ?? 0;
                            // Format variation name by appending attributes
                            $attributes = array_column($variation['attributes'] ?? [], 'option');
                            $varName = $wooProduct['name'] . ' (' . implode(', ', $attributes) . ')';
                            $varImageUrl = !empty($variation['image']['src']) ? $variation['image']['src'] : $imageUrl;
                            
                            Product::updateOrCreate(
                                ['woo_id' => $variation['id']],
                                [
                                    'name' => $varName,
                                    'sku' => !empty($variation['sku']) ? $variation['sku'] : (!empty($wooProduct['sku']) ? $wooProduct['sku'] : null),
                                    'type' => 'variation',
                                    'parent_id' => $wooProduct['id'],
                                    'category' => $category,
                                    'image_url' => $varImageUrl,
                                    'price' => !empty($variation['price']) ? $variation['price'] : 0,
                                    'web_qty' => $varQty,
                                ]
                            );
                        }
                    }
                }
            }
            
            // Check total pages header
            $totalPages = $response->header('X-WP-TotalPages');
            if (!$totalPages || $page >= (int) $totalPages) {
                $hasMore = false;
            } else {
                $page++;
            }
        }

        $this->info('WooCommerce sync completed successfully!');
    }
}
