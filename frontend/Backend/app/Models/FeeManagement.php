<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class FeeManagement extends Model
{
    use HasFactory;

    protected $table = 'fee_management';

    protected $fillable = [
        'student_id',
        'training_id',
        'batch_id',
        'type',
        'parent_id',
        'payment_type',
        'total_amount',
        'interest_rate',
        'emi_months',
        'total_payable',
        'schedule_status',
        'due_date',
        'amount',
        'paid_amount',
        'installment_status',
        'paid_date',
        'transaction_id',
        'notes',
        'created_by',
        'updated_by'
    ];

    protected $casts = [
        'total_amount' => 'decimal:2',
        'interest_rate' => 'decimal:2',
        'total_payable' => 'decimal:2',
        'amount' => 'decimal:2',
        'paid_amount' => 'decimal:2',
        'due_date' => 'date',
        'paid_date' => 'date',
        'created_at' => 'datetime',
        'updated_at' => 'datetime'
    ];

    // Relationships
    public function student()
    {
        return $this->belongsTo(Student::class, 'student_id');
    }

    public function training()
    {
        return $this->belongsTo(Training::class, 'training_id');
    }

    public function batch()
    {
        return $this->belongsTo(Batch::class, 'batch_id');
    }

    public function parent()
    {
        return $this->belongsTo(FeeManagement::class, 'parent_id');
    }

    public function installments()
    {
        return $this->hasMany(FeeManagement::class, 'parent_id')->where('type', 'installment')->where('installment_status', 'pending');
    }

    public function createdBy()
    {
        return $this->belongsTo(Staff::class, 'created_by');
    }

    public function updatedBy()
    {
        return $this->belongsTo(Staff::class, 'updated_by');
    }

    // Scopes
    public function scopeSchedules($query)
    {
        return $query->where('type', 'schedule');
    }

    public function scopeInstallments($query)
    {
        return $query->where('type', 'installment');
    }

    public function scopePending($query)
    {
        return $query->where('installment_status', 'pending');
    }

    public function scopeOverdue($query)
    {
        return $query->where('installment_status', 'overdue')
            ->orWhere(function($q) {
                $q->where('installment_status', 'pending')
                  ->where('due_date', '<', now());
            });
    }
}
