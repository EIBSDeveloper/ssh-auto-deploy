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
        Schema::create('orders', function (Blueprint $table) {
            $table->id();
            $table->string('woo_order_id')->nullable();
            $table->unsignedBigInteger('product_id')->nullable();
            $table->string('product_woo_id')->nullable();
            $table->string('order_no')->nullable();
            $table->string('customer_name')->nullable();
            $table->string('channel')->default('web');
            $table->integer('qty')->default(1);
            $table->decimal('amount', 10, 2)->default(0);
            $table->string('status')->default('Pending');
            $table->dateTime('date')->nullable();
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('orders');
    }
};
