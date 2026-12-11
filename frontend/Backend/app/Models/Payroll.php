<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Payroll extends Model
{
    protected $fillable = [
        'month',
        'status',
        'generated_by',
        'generated_at',
        'approved_by',
        'approved_at',
        'notes'
    ];

    protected $casts = [
        'generated_at' => 'datetime',
        'approved_at' => 'datetime'
    ];

    public function details()
    {
        return $this->hasMany(PayrollDetail::class);
    }

    public function generatedBy()
    {
        return $this->belongsTo(User::class, 'generated_by');
    }

    public function approvedBy()
    {
        return $this->belongsTo(User::class, 'approved_by');
    }
}
