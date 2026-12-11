<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class IndiaPostBarcode extends Model
{
    use HasFactory;

    public const STATUS_AVAILABLE = 'AVAILABLE';
    public const STATUS_RESERVED = 'RESERVED';
    public const STATUS_USED = 'USED';

    protected $fillable = [
        'barcode_no',
        'series_label',
        'status',
        'booking_id',
        'used_at',
        'created_by',
    ];

    protected $casts = [
        'used_at' => 'datetime',
        'booking_id' => 'integer',
        'created_by' => 'integer',
    ];

    public function booking()
    {
        return $this->belongsTo(IndiaPostBooking::class, 'booking_id');
    }
}

