<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Transaction extends Model
{
    use HasFactory;

    protected $table = "transactions";
    protected $primaryKey = 'id';

    protected $fillable = [
        'branch_id',
        'type', // credit, debit
        'source_type', // training, fee_payment, refund, etc.
        'source_id',
        'student_id',
        'total',
        'credit',
        'debit',
        'invoice_no',
        'payment_mode',
        'transaction_id',
        'remarks',
        'transaction_date',
        'created_by',
        'updated_by',
        'status', // pending, completed, failed, refunded
    ];

    protected $casts = [
        'transaction_date' => 'datetime',
        'created_at' => 'datetime',
        'updated_at' => 'datetime'
    ];

    public function branch(): BelongsTo
    {
        return $this->belongsTo(Branch::class, 'branch_id');
    }

    public function student(): BelongsTo
    {
        return $this->belongsTo(Student::class, 'student_id');
    }
     public function mode(): BelongsTo
    {
        return $this->belongsTo(PaymentMode::class, 'payment_mode');
    }

    public function source()
    {
        return $this->morphTo();
    }

    public function createdBy(): BelongsTo
    {
        return $this->belongsTo(Staff::class, 'created_by');
    }
}
