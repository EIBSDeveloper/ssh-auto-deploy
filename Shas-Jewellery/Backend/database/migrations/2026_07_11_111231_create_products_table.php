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
        Schema::create('products', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('woo_id')->nullable()->unique();
            $table->string('name');
            $table->string('sku')->nullable();
            $table->string('type')->default('simple');
            $table->string('category')->nullable();
            $table->string('image_url')->nullable();
            $table->decimal('price', 10, 2)->nullable();
            $table->integer('web_qty')->default(0)->comment('Quantity from WooCommerce Web Channel');
            $table->integer('ig_qty')->default(0)->comment('Quantity for Instagram');
            $table->integer('wa_qty')->default(0)->comment('Quantity for WhatsApp');
            $table->integer('crm_qty')->default(0)->comment('General CRM Quantity');
            $table->integer('balance_qty')->default(0)->comment('Total Balance Quantity');
            $table->boolean('is_active')->default(true);
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('products');
    }
};
