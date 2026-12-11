<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Product extends Model
{
    protected $fillable = [
        'woo_id',
        'name',
        'sku',
        'type',
        'category',
        'image_url',
        'price',
        'web_qty',
        'ig_qty',
        'wa_qty',
        'crm_qty',
        'balance_qty',
        'is_active',
    ];

    /**
     * Automatically update balance_qty when saving.
     */
    protected static function boot()
    {
        parent::boot();

        static::saving(function ($model) {
            $model->balance_qty = (int)$model->web_qty + (int)$model->ig_qty + (int)$model->wa_qty + (int)$model->crm_qty;
        });
    }

    public function orders()
    {
        return $this->hasMany(Order::class);
    }
}
