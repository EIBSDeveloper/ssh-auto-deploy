<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::create('order_statuses', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            $table->string('description')->nullable();
            $table->string('textColor')->default('#ffffff');
            $table->string('bgColor')->default('#3b82f6');
            $table->boolean('status')->default(true);
            $table->timestamps();
        });

        // Seed default statuses
        DB::table('order_statuses')->insert([
            [
                'name' => 'Processing',
                'description' => 'Order is being processed',
                'textColor' => '#ffffff',
                'bgColor' => '#f59e0b',
                'status' => true,
                'created_at' => now(),
                'updated_at' => now(),
            ],
            [
                'name' => 'Completed',
                'description' => 'Order completed successfully',
                'textColor' => '#ffffff',
                'bgColor' => '#22c55e',
                'status' => true,
                'created_at' => now(),
                'updated_at' => now(),
            ],
            [
                'name' => 'Failed',
                'description' => 'Payment failed',
                'textColor' => '#ffffff',
                'bgColor' => '#ef4444',
                'status' => false,
                'created_at' => now(),
                'updated_at' => now(),
            ]
        ]);
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('order_statuses');
    }
};
