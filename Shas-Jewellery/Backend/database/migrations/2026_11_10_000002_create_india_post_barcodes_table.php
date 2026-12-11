<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('india_post_barcodes', function (Blueprint $table) {
            $table->id();
            $table->string('barcode_no', 30)->unique();
            $table->string('series_label', 100)->nullable();
            $table->string('status', 20)->default('AVAILABLE')->index();
            $table->unsignedBigInteger('booking_id')->nullable()->index();
            $table->timestamp('used_at')->nullable();
            $table->unsignedBigInteger('created_by')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('india_post_barcodes');
    }
};

