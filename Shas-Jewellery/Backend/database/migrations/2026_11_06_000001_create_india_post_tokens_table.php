<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('india_post_tokens', function (Blueprint $table) {
            $table->id();
            $table->string('account_key')->unique();
            $table->text('access_token');
            $table->text('refresh_token')->nullable();
            $table->text('id_token')->nullable();
            $table->timestamp('access_expires_at')->nullable();
            $table->timestamp('refresh_expires_at')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('india_post_tokens');
    }
};
