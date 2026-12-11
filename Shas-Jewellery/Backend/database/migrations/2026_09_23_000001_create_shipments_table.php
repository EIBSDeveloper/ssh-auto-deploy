<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::create('shipments', function (Blueprint $table) {
            $table->id();
            $table->string('shipment_no')->unique(); // e.g. SHP-1001
            $table->unsignedBigInteger('order_id')->nullable()->index();
            $table->string('order_no')->nullable()->index();
            $table->string('customer_name');
            $table->string('customer_phone')->nullable();
            $table->string('customer_email')->nullable();
            $table->text('shipping_address')->nullable();
            $table->string('city')->nullable();
            $table->string('state')->nullable();
            $table->string('pincode')->nullable();

            // Shiprocket / Courier Details
            $table->string('courier_name')->nullable(); // e.g. Blue Dart, Delhivery, DTDC
            $table->string('courier_id')->nullable();
            $table->string('awb_code')->nullable()->index(); // Transit ID / Tracking Number
            $table->string('shiprocket_order_id')->nullable()->index();
            $table->string('shiprocket_shipment_id')->nullable()->index();
            $table->text('tracking_url')->nullable();
            $table->text('label_url')->nullable();
            $table->text('manifest_url')->nullable();

            // Shipment Lifecycle Status
            $table->string('status')->default('IN TRANSIT'); // PENDING, AWAITING PICKUP, IN TRANSIT, OUT FOR DELIVERY, DELIVERED, CANCELLED
            $table->json('tracking_data')->nullable(); // Milestones history array
            $table->string('estimated_delivery')->nullable();

            // Order Snapshot
            $table->json('items')->nullable();
            $table->decimal('total_amount', 12, 2)->default(0);
            $table->string('payment_method')->default('Prepaid'); // Prepaid, COD
            $table->decimal('weight', 8, 2)->default(0.2); // in kg
            $table->decimal('length', 8, 2)->default(10.0); // in cm
            $table->decimal('breadth', 8, 2)->default(10.0);
            $table->decimal('height', 8, 2)->default(5.0);

            $table->timestamp('shipped_at')->nullable();
            $table->timestamp('delivered_at')->nullable();
            $table->timestamps();

            $table->foreign('order_id')->references('id')->on('orders')->onDelete('set null');
        });

        Schema::table('orders', function (Blueprint $table) {
            if (!Schema::hasColumn('orders', 'shipment_id')) {
                $table->unsignedBigInteger('shipment_id')->nullable()->after('payment_status');
            }
            if (!Schema::hasColumn('orders', 'awb_code')) {
                $table->string('awb_code')->nullable()->after('shipment_id');
            }
            if (!Schema::hasColumn('orders', 'tracking_url')) {
                $table->text('tracking_url')->nullable()->after('awb_code');
            }
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('orders', function (Blueprint $table) {
            $table->dropColumn(['shipment_id', 'awb_code', 'tracking_url']);
        });

        Schema::dropIfExists('shipments');
    }
};
