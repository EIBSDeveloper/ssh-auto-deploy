<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Log;

class WooSyncController extends Controller
{
    /**
     * Trigger manual sync of products from WooCommerce.
     */
    public function syncProducts(Request $request)
    {
        try {
            // Set infinite execution time for this request as it fetches from remote API
            set_time_limit(0);

            Log::info("Manual WooCommerce Products Sync started by user: " . ($request->user() ? $request->user()->email : 'Unknown'));

            // Call Artisan command
            Artisan::call('woo:sync-products');
            $output = Artisan::output();

            Log::info("Manual WooCommerce Products Sync completed successfully.");

            return response()->json([
                'success' => true,
                'message' => 'Products synced successfully!',
                'output' => $output
            ]);
        } catch (\Exception $e) {
            Log::error("Manual WooCommerce Products Sync failed: " . $e->getMessage());

            return response()->json([
                'success' => false,
                'message' => 'Failed to sync products: ' . $e->getMessage(),
                'output' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Trigger manual sync of orders from WooCommerce.
     */
    public function syncOrders(Request $request)
    {
        try {
            // Set infinite execution time for this request as it fetches from remote API
            set_time_limit(0);

            Log::info("Manual WooCommerce Orders Sync started by user: " . ($request->user() ? $request->user()->email : 'Unknown'));

            // Call Artisan command
            Artisan::call('woo:sync-orders');
            $output = Artisan::output();

            Log::info("Manual WooCommerce Orders Sync completed successfully.");

            return response()->json([
                'success' => true,
                'message' => 'Orders synced successfully!',
                'output' => $output
            ]);
        } catch (\Exception $e) {
            Log::error("Manual WooCommerce Orders Sync failed: " . $e->getMessage());

            return response()->json([
                'success' => false,
                'message' => 'Failed to sync orders: ' . $e->getMessage(),
                'output' => $e->getMessage()
            ], 500);
        }
    }
}
