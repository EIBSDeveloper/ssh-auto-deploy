<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class PayrollDetail extends Model
{
    protected $fillable = [
        'payroll_id',
        'staff_id',
        'present_days',
        'absent_days',
        'base_salary',
        'per_day_salary',
        'absent_deduction',
        'deduction',
        'incentive',
        'increment',
        'net_payable',
        'remarks'
    ];

    protected $casts = [
        'base_salary' => 'decimal:2',
        'per_day_salary' => 'decimal:2',
        'absent_deduction' => 'decimal:2',
        'deduction' => 'decimal:2',
        'incentive' => 'decimal:2',
        'increment' => 'decimal:2',
        'net_payable' => 'decimal:2'
    ];

    public function payroll()
    {
        return $this->belongsTo(Payroll::class);
    }

    public function staff()
    {
        return $this->belongsTo(Staff::class);
    }
}
