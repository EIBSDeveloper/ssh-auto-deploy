<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class PlacedStudent extends Model
{
    use HasFactory;

    protected $table = 'placed_students';
    protected $primaryKey = 'id';

    protected $fillable = [
        'branch_id',
        'interview_id',
        'student_id',
        'package',
        'documents',
        'selected_date',
        'status',
        'created_by',
        'updated_by'
    ];

    protected $casts = [
        'selected_date' => 'date',
        'created_at' => 'datetime',
        'updated_at' => 'datetime'
    ];

    // Status constants
    const STATUS_SHORTLISTED = 1;
    const STATUS_SELECTED = 2;
    const STATUS_JOINED = 3;
    const STATUS_REJECTED = 4;

    // Relationships
    public function branch(): BelongsTo
    {
        return $this->belongsTo(Branch::class, 'branch_id');
    }

    public function interview(): BelongsTo
    {
        return $this->belongsTo(ScheduleInterview::class, 'interview_id');
    }

    public function student(): BelongsTo
    {
        return $this->belongsTo(Student::class, 'student_id');
    }

    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    public function updater(): BelongsTo
    {
        return $this->belongsTo(User::class, 'updated_by');
    }

    // Accessors
    public function getStatusTextAttribute(): string
    {
        return match($this->status) {
            self::STATUS_SHORTLISTED => 'Shortlisted',
            self::STATUS_SELECTED => 'Selected',
            self::STATUS_JOINED => 'Joined',
            self::STATUS_REJECTED => 'Rejected',
            default => 'Unknown'
        };
    }

    public function getStatusColorAttribute(): string
    {
        return match($this->status) {
            self::STATUS_SHORTLISTED => 'bg-yellow-50 text-yellow-600',
            self::STATUS_SELECTED => 'bg-blue-50 text-blue-600',
            self::STATUS_JOINED => 'bg-green-50 text-green-600',
            self::STATUS_REJECTED => 'bg-red-50 text-red-600',
            default => 'bg-gray-50 text-gray-600'
        };
    }

    // Scopes
    public function scopeShortlisted($query)
    {
        return $query->where('status', self::STATUS_SHORTLISTED);
    }

    public function scopeSelected($query)
    {
        return $query->where('status', self::STATUS_SELECTED);
    }

    public function scopeJoined($query)
    {
        return $query->where('status', self::STATUS_JOINED);
    }
}
