<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class IndiaPostBooking extends Model
{
    use HasFactory;

    public const STATUS_DRAFT = 'DRAFT';
    public const STATUS_SUBMITTING = 'SUBMITTING';
    public const STATUS_API_ACCEPTED = 'API_ACCEPTED';
    public const STATUS_VALIDATION_FAILED = 'VALIDATION_FAILED';
    public const STATUS_LABEL_GENERATED = 'LABEL_GENERATED';
    public const STATUS_AWAITING_POSTAL_CONFIRMATION = 'AWAITING_POSTAL_CONFIRMATION';
    public const STATUS_POSTALLY_CONFIRMED = 'POSTALLY_CONFIRMED';
    public const STATUS_IN_TRANSIT = 'IN_TRANSIT';
    public const STATUS_OUT_FOR_DELIVERY = 'OUT_FOR_DELIVERY';
    public const STATUS_DELIVERED = 'DELIVERED';
    public const STATUS_RETURNED = 'RETURNED';
    public const STATUS_EXCEPTION = 'EXCEPTION';

    protected $fillable = [
        'booking_ref_no',
        'order_id',
        'order_no',
        'shipment_id',
        'customer_id',
        'contract_id',
        'barcode_no',
        'article_type',
        'shape_of_article',
        'weight',
        'length',
        'breadth',
        'height',
        'volumetric_weight',
        'chargeable_weight',
        'pickup_or_dropoff',
        'pickup_dropoff_office_id',
        'pickup_details',
        'sender_name',
        'sender_company',
        'sender_mobile_no',
        'sender_alt_contact',
        'sender_emailid',
        'sender_add_line_1',
        'sender_add_line_2',
        'sender_add_line_3',
        'sender_city',
        'sender_state',
        'sender_pincode',
        'receiver_name',
        'receiver_company',
        'receiver_mobile_no',
        'receiver_alt_contact',
        'receiver_emailid',
        'receiver_add_line_1',
        'receiver_add_line_2',
        'receiver_add_line_3',
        'receiver_city',
        'receiver_state',
        'receiver_pincode',
        'destination_office_id',
        'destination_office_name',
        'cod',
        'cod_amount',
        'insurance',
        'insurance_amount',
        'ack',
        'reg',
        'otp',
        'priority_flag',
        'delivery_instruction',
        'bulk_reference',
        'base_tariff',
        'cgst',
        'sgst',
        'igst',
        'total_tax',
        'vas_charges',
        'cod_charges',
        'insurance_charges',
        'final_amount',
        'currency',
        'tariff_breakdown',
        'status',
        'postal_status',
        'status_note',
        'batch_id',
        'correlation_id',
        'mail_booking_dom_id',
        'offset_number',
        'block_number',
        'api_response',
        'validation_errors',
        'label_url',
        'label_size',
        'label_generated_at',
        'label_metadata',
        'tracking_data',
        'tracking_summary',
        'last_synced_at',
        'next_sync_retry_at',
        'sync_retry_count',
        'created_by',
    ];

    protected $casts = [
        'weight' => 'float',
        'length' => 'float',
        'breadth' => 'float',
        'height' => 'float',
        'volumetric_weight' => 'float',
        'chargeable_weight' => 'float',
        'pickup_details' => 'array',
        'cod' => 'boolean',
        'cod_amount' => 'float',
        'insurance' => 'boolean',
        'insurance_amount' => 'float',
        'ack' => 'boolean',
        'reg' => 'boolean',
        'otp' => 'boolean',
        'base_tariff' => 'float',
        'cgst' => 'float',
        'sgst' => 'float',
        'igst' => 'float',
        'total_tax' => 'float',
        'vas_charges' => 'float',
        'cod_charges' => 'float',
        'insurance_charges' => 'float',
        'final_amount' => 'float',
        'tariff_breakdown' => 'array',
        'api_response' => 'array',
        'validation_errors' => 'array',
        'label_metadata' => 'array',
        'tracking_data' => 'array',
        'label_generated_at' => 'datetime',
        'last_synced_at' => 'datetime',
        'next_sync_retry_at' => 'datetime',
        'sync_retry_count' => 'integer',
        'block_number' => 'integer',
    ];

    public function order()
    {
        return $this->belongsTo(Order::class, 'order_id');
    }

    public function shipment()
    {
        return $this->belongsTo(Shipment::class, 'shipment_id');
    }

    public function creator()
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    /**
     * Check if barcode is allocated and valid S10 format.
     */
    public static function isValidBarcode(string $barcode): bool
    {
        $code = strtoupper(trim($barcode));
        if (preg_match('/^[A-Z]{2}\d{9}IN$/', $code) !== 1) {
            return false;
        }
        $serial = substr($code, 2, 8);
        $check = (int) substr($code, 10, 1);
        $weights = [8, 6, 4, 2, 3, 5, 9, 7];
        $sum = 0;
        foreach (str_split($serial) as $i => $digit) {
            $sum += ((int) $digit) * $weights[$i];
        }
        $expected = 11 - ($sum % 11);
        $expected = $expected === 10 ? 0 : ($expected === 11 ? 5 : $expected);
        return $check === $expected;
    }
}
