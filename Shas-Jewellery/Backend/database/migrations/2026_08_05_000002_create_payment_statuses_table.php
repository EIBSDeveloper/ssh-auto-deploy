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
        Schema::create('payment_statuses', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            $table->string('description')->nullable();
            $table->string('textColor')->default('#ffffff');
            $table->string('bgColor')->default('#3b82f6');
            $table->boolean('status')->default(true);
            $table->timestamps();
        });

        // Seed default statuses
        DB::table('payment_statuses')->insert([
            [
                'name' => 'Paid',
                'description' => 'Payment has been received in full',
                'textColor' => '#ffffff',
                'bgColor' => '#10b981', // emerald-500
                'status' => true,
                'created_at' => now(),
                'updated_at' => now(),
            ],
            [
                'name' => 'Unpaid',
                'description' => 'Payment is outstanding',
                'textColor' => '#ffffff',
                'bgColor' => '#f43f5e', // rose-500
                'status' => true,
                'created_at' => now(),
                'updated_at' => now(),
            ],
            [
                'name' => 'Pending',
                'description' => 'Payment is processing or pending check clearance',
                'textColor' => '#ffffff',
                'bgColor' => '#f59e0b', // amber-500
                'status' => true,
                'created_at' => now(),
                'updated_at' => now(),
            ],
            [
                'name' => 'Refunded',
                'description' => 'Payment has been refunded',
                'textColor' => '#ffffff',
                'bgColor' => '#6b7280', // gray-500
                'status' => true,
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
        Schema::dropIfExists('payment_statuses');
    }
};
