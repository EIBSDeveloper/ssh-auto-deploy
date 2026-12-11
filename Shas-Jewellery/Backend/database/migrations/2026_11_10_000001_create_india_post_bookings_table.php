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
        Schema::create('india_post_bookings', function (Blueprint $table) {
            $table->id();
            $table->string('booking_ref_no')->unique(); // e.g. IP-20261110-0001
            $table->unsignedBigInteger('order_id')->nullable()->index();
            $table->string('order_no')->nullable()->index();
            $table->unsignedBigInteger('shipment_id')->nullable()->index();

            // India Post Account & Identification
            $table->string('customer_id', 20)->index();
            $table->string('contract_id', 20);
            $table->string('barcode_no', 30)->unique()->index();

            // Article Details
            $table->string('article_type', 40); // SP_INLAND_DOC, SP_INLAND_PARCEL, BUSINESS_PARCEL, 24_SPEEDPOST_DOC, 48_SPEEDPOST_DOC, 24_SPP_PARSPL
            $table->string('shape_of_article', 20)->default('NROL'); // DOC, NROL, ROLL
            $table->decimal('weight', 10, 2); // Physical weight in grams
            $table->decimal('length', 8, 2)->default(0); // in cm
            $table->decimal('breadth', 8, 2)->default(0);
            $table->decimal('height', 8, 2)->default(0);
            $table->decimal('volumetric_weight', 10, 2)->nullable();
            $table->decimal('chargeable_weight', 10, 2)->nullable();

            // Pickup & Dropoff
            $table->string('pickup_or_dropoff', 20)->default('dropoff'); // dropoff, pickup
            $table->string('pickup_dropoff_office_id', 30)->nullable();
            $table->json('pickup_details')->nullable(); // address, schedule_date, slot

            // Sender Information
            $table->string('sender_name', 100);
            $table->string('sender_company', 100)->nullable();
            $table->string('sender_mobile_no', 20);
            $table->string('sender_alt_contact', 20)->nullable();
            $table->string('sender_emailid', 120)->nullable();
            $table->string('sender_add_line_1', 120);
            $table->string('sender_add_line_2', 120)->nullable();
            $table->string('sender_add_line_3', 120)->nullable();
            $table->string('sender_city', 60);
            $table->string('sender_state', 60);
            $table->string('sender_pincode', 10);

            // Receiver Information
            $table->string('receiver_name', 100);
            $table->string('receiver_company', 100)->nullable();
            $table->string('receiver_mobile_no', 20);
            $table->string('receiver_alt_contact', 20)->nullable();
            $table->string('receiver_emailid', 120)->nullable();
            $table->string('receiver_add_line_1', 120);
            $table->string('receiver_add_line_2', 120)->nullable();
            $table->string('receiver_add_line_3', 120)->nullable();
            $table->string('receiver_city', 60);
            $table->string('receiver_state', 60);
            $table->string('receiver_pincode', 10);
            $table->string('destination_office_id', 30)->nullable();
            $table->string('destination_office_name', 100)->nullable();

            // Value Added Services & Flags
            $table->boolean('cod')->default(false);
            $table->decimal('cod_amount', 12, 2)->default(0);
            $table->boolean('insurance')->default(false);
            $table->decimal('insurance_amount', 12, 2)->default(0);
            $table->boolean('ack')->default(false);
            $table->boolean('reg')->default(false);
            $table->boolean('otp')->default(false);
            $table->string('priority_flag', 20)->nullable();
            $table->text('delivery_instruction')->nullable();
            $table->string('bulk_reference', 60)->nullable();

            // Calculated Tariff Breakdown
            $table->decimal('base_tariff', 10, 2)->default(0);
            $table->decimal('cgst', 10, 2)->default(0);
            $table->decimal('sgst', 10, 2)->default(0);
            $table->decimal('igst', 10, 2)->default(0);
            $table->decimal('total_tax', 10, 2)->default(0);
            $table->decimal('vas_charges', 10, 2)->default(0);
            $table->decimal('cod_charges', 10, 2)->default(0);
            $table->decimal('insurance_charges', 10, 2)->default(0);
            $table->decimal('final_amount', 10, 2)->default(0);
            $table->string('currency', 10)->default('INR');
            $table->json('tariff_breakdown')->nullable();

            // Status Management
            // Application statuses:
            // DRAFT, SUBMITTING, API_ACCEPTED, VALIDATION_FAILED, LABEL_GENERATED,
            // AWAITING_POSTAL_CONFIRMATION, POSTALLY_CONFIRMED, IN_TRANSIT,
            // OUT_FOR_DELIVERY, DELIVERED, RETURNED, EXCEPTION
            $table->string('status', 40)->default('DRAFT')->index();
            $table->string('postal_status', 80)->nullable(); // Last event from India Post (e.g. Item Booked)
            $table->text('status_note')->nullable();

            // India Post API Response Metadata
            $table->string('batch_id', 80)->nullable()->index();
            $table->string('correlation_id', 120)->nullable();
            $table->string('mail_booking_dom_id', 60)->nullable();
            $table->string('offset_number', 40)->nullable();
            $table->integer('block_number')->nullable();
            $table->json('api_response')->nullable();
            $table->json('validation_errors')->nullable();

            // Shipping Label
            $table->text('label_url')->nullable();
            $table->string('label_size', 10)->default('A6');
            $table->timestamp('label_generated_at')->nullable();
            $table->json('label_metadata')->nullable();

            // Tracking Details & Synchronization
            $table->json('tracking_data')->nullable(); // full events array
            $table->text('tracking_summary')->nullable();
            $table->timestamp('last_synced_at')->nullable();
            $table->timestamp('next_sync_retry_at')->nullable();
            $table->integer('sync_retry_count')->default(0);

            // Audit
            $table->unsignedBigInteger('created_by')->nullable();
            $table->timestamps();

            $table->foreign('order_id')->references('id')->on('orders')->onDelete('set null');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('india_post_bookings');
    }
};
