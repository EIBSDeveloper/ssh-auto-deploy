<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        $driver = DB::getDriverName();

        if ($driver === 'mysql') {
            $indexes = [
                'orders' => [
                    'idx_orders_status' => '`status`(64)',
                    'idx_orders_channel' => '`channel`(50)',
                    'idx_orders_date' => '`date`',
                    'idx_orders_created_at' => '`created_at`',
                    'idx_orders_product_id' => '`product_id`',
                    'idx_orders_product_woo_id' => '`product_woo_id`(64)',
                    'idx_orders_shipment_id' => '`shipment_id`',
                    'idx_orders_order_no' => '`order_no`(64)',
                    'idx_orders_customer_phone' => '`customer_phone`(64)',
                    'idx_orders_awb_code' => '`awb_code`(64)',
                ],
                'products' => [
                    'idx_products_type' => '`type`(50)',
                    'idx_products_parent_id' => '`parent_id`',
                    'idx_products_sku' => '`sku`(100)',
                    'idx_products_created_at' => '`created_at`',
                ],
                'shipments' => [
                    'idx_shipments_status' => '`status`(50)',
                    'idx_shipments_created_at' => '`created_at`',
                ],
                'notifications' => [
                    'idx_notifications_is_read' => '`is_read`',
                    'idx_notifications_created_at' => '`created_at`',
                ],
            ];

            foreach ($indexes as $table => $defs) {
                $existing = collect(DB::select("SHOW INDEX FROM `{$table}`"))->pluck('Key_name')->all();
                foreach ($defs as $name => $cols) {
                    if (!in_array($name, $existing, true)) {
                        DB::statement("CREATE INDEX `{$name}` ON `{$table}` ({$cols})");
                    }
                }
            }
            return;
        }

        // SQLite / generic Schema builder fallback for test suite
        Schema::table('orders', function (Blueprint $table) {
            $table->index('status', 'idx_orders_status');
            $table->index('channel', 'idx_orders_channel');
            $table->index('date', 'idx_orders_date');
            $table->index('created_at', 'idx_orders_created_at');
            $table->index('product_id', 'idx_orders_product_id');
            $table->index('shipment_id', 'idx_orders_shipment_id');
            $table->index('order_no', 'idx_orders_order_no');
        });
        Schema::table('products', function (Blueprint $table) {
            $table->index('type', 'idx_products_type');
            $table->index('parent_id', 'idx_products_parent_id');
            $table->index('created_at', 'idx_products_created_at');
        });
        Schema::table('shipments', function (Blueprint $table) {
            $table->index('status', 'idx_shipments_status');
            $table->index('created_at', 'idx_shipments_created_at');
        });
        Schema::table('notifications', function (Blueprint $table) {
            $table->index('is_read', 'idx_notifications_is_read');
            $table->index('created_at', 'idx_notifications_created_at');
        });
    }

    public function down(): void
    {
        $drops = [
            'orders' => ['idx_orders_status', 'idx_orders_channel', 'idx_orders_date', 'idx_orders_created_at', 'idx_orders_product_id', 'idx_orders_product_woo_id', 'idx_orders_shipment_id', 'idx_orders_order_no', 'idx_orders_customer_phone', 'idx_orders_awb_code'],
            'products' => ['idx_products_type', 'idx_products_parent_id', 'idx_products_sku', 'idx_products_created_at'],
            'shipments' => ['idx_shipments_status', 'idx_shipments_created_at'],
            'notifications' => ['idx_notifications_is_read', 'idx_notifications_created_at'],
        ];

        $driver = DB::getDriverName();
        foreach ($drops as $table => $names) {
            foreach ($names as $name) {
                try {
                    if ($driver === 'mysql') {
                        DB::statement("DROP INDEX `{$name}` ON `{$table}`");
                    } else {
                        Schema::table($table, fn (Blueprint $t) => $t->dropIndex($name));
                    }
                } catch (\Throwable) {
                    // Ignore missing index during rollback
                }
            }
        }
    }
};

