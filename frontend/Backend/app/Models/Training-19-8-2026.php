<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

class Training extends Model
{
    use HasFactory, SoftDeletes;

    protected $table = "trainings";
    protected $primaryKey = 'id';

    protected $fillable = [
        'branch_id',
        'student_id',
        'course_id',
        'batch_id',
        'staff_id',
        'total_fees',
        'fees_paid',
        'balance_amount',
        'enrollment_date',
        'payment_mode',
        'created_by',
        'updated_by',
        'status',
        'is_active', // Add this field to track active assignments
    ];

    protected $casts = [
        'enrollment_date' => 'date',
        'created_at' => 'datetime',
        'updated_at' => 'datetime',
        'deleted_at' => 'datetime',
        'is_active' => 'boolean',
    ];

    public function student(): BelongsTo
    {
        return $this->belongsTo(Student::class, 'student_id');
    }

    public function course(): BelongsTo
    {
        return $this->belongsTo(Course::class, 'course_id');
    }

    public function batch(): BelongsTo
    {
        return $this->belongsTo(Batch::class, 'batch_id');
    }

    public function staff(): BelongsTo
    {
        return $this->belongsTo(Staff::class, 'staff_id');
    }

    public function transactions(): HasMany
    {
        return $this->hasMany(Transaction::class, 'source_id')->where('source_type', 'training');
    }

    public function getRemainingBalanceAttribute()
    {
        return $this->total_fees - $this->fees_paid;
    }

    public function getPaymentPercentageAttribute()
    {
        if ($this->total_fees <= 0) return 0;
        return round(($this->fees_paid / $this->total_fees) * 100, 2);
    }

    // Scope for active trainings
    public function scopeActive($query)
    {
        return $query->where('is_active', true);
    }

    // Scope for soft deleted
    public function scopeArchived($query)
    {
        return $query->onlyTrashed();
    }
}


// ALTER TABLE trainings
// ADD COLUMN is_active BOOLEAN NOT NULL DEFAULT TRUE AFTER status;

// ALTER TABLE trainings
// ADD COLUMN deleted_at TIMESTAMP NULL AFTER updated_at;
