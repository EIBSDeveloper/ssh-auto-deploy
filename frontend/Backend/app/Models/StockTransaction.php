<?php
// app/models/StockTransaction.php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class StockTransaction extends Model
{
    use HasFactory;

    protected $fillable = [
        'material_stock_id',
        'reference_type',
        'reference_id',
        'previous_quantity',
        'quantity_change',
        'new_quantity',
        'transaction_type',
        'reason',
        'created_by',
        'branch_id'
    ];

    protected $casts = [
        'previous_quantity' => 'integer',
        'quantity_change' => 'integer',
        'new_quantity' => 'integer'
    ];

    public function materialStock()
    {
        return $this->belongsTo(MaterialStock::class, 'material_stock_id');
    }

    public function createdBy()
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    public function branch()
    {
        return $this->belongsTo(Branch::class, 'branch_id');
    }

    // Scope for IN transactions
    public function scopeIn($query)
    {
        return $query->where('transaction_type', 'IN');
    }

    // Scope for OUT transactions
    public function scopeOut($query)
    {
        return $query->where('transaction_type', 'OUT');
    }
}
