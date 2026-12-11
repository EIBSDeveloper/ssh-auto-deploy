<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Order extends Model
{
    use HasFactory;

    protected $fillable = [
        'woo_order_id',
        'product_id',
        'product_woo_id',
        'product_name',
        'order_no',
        'customer_name',
        'customer_phone',
        'customer_email',
        'shipping_address',
        'delivery_mode',
        'shipping_fee',
        'discount',
        'channel',
        'qty',
        'amount',
        'items',
        'status',
        'payment_status',
        'shipment_id',
        'awb_code',
        'tracking_url',
        'date'
    ];

    protected $casts = [
        'items' => 'array',
        'shipping_fee' => 'float',
        'discount' => 'float',
        'amount' => 'float',
    ];

    public function product()
    {
        return $this->belongsTo(Product::class);
    }

    public function shipment()
    {
        return $this->hasOne(Shipment::class, 'order_id');
    }
}
