<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Shipment extends Model
{
    use HasFactory;

    protected $fillable = [
        'shipment_no',
        'order_id',
        'order_no',
        'customer_name',
        'customer_phone',
        'customer_email',
        'shipping_address',
        'city',
        'state',
        'pincode',
        'courier_name',
        'courier_id',
        'awb_code',
        'shiprocket_order_id',
        'shiprocket_shipment_id',
        'tracking_url',
        'label_url',
        'manifest_url',
        'status',
        'tracking_data',
        'estimated_delivery',
        'items',
        'total_amount',
        'payment_method',
        'weight',
        'length',
        'breadth',
        'height',
        'shipped_at',
        'delivered_at',
    ];

    protected $casts = [
        'items' => 'array',
        'tracking_data' => 'array',
        'total_amount' => 'float',
        'weight' => 'float',
        'length' => 'float',
        'breadth' => 'float',
        'height' => 'float',
        'shipped_at' => 'datetime',
        'delivered_at' => 'datetime',
    ];

    public function order()
    {
        return $this->belongsTo(Order::class, 'order_id');
    }
}
