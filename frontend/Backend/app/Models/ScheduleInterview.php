<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class ScheduleInterview extends Model
{
    use HasFactory;

    protected $table = 'schedule_interview';
    protected $primaryKey = 'id';

    protected $fillable = [
        'branch_id',
        'company_name',
        'job_role',
        'date',
        'time',
        'package',
        'address',
        'description',
        'status',
        'created_by',
        'updated_by'
    ];

    protected $casts = [
        'date' => 'date',
        'time' => 'datetime:H:i',
        'created_at' => 'datetime',
        'updated_at' => 'datetime'
    ];

    // Status constants
    const STATUS_UPCOMING = 1;
    const STATUS_COMPLETED = 2;
    const STATUS_CANCELLED = 3;

    // Relationships
    public function branch(): BelongsTo
    {
        return $this->belongsTo(Branch::class, 'branch_id');
    }

    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    public function updater(): BelongsTo
    {
        return $this->belongsTo(User::class, 'updated_by');
    }

    public function placedStudents(): HasMany
    {
        return $this->hasMany(PlacedStudent::class, 'interview_id');
    }

    public function shortlistedStudents(): HasMany
    {
        return $this->hasMany(PlacedStudent::class, 'interview_id')
            ->where('status', PlacedStudent::STATUS_SHORTLISTED);
    }

    public function selectedStudents(): HasMany
    {
        return $this->hasMany(PlacedStudent::class, 'interview_id')
            ->where('status', PlacedStudent::STATUS_SELECTED);
    }

    public function joinedStudents(): HasMany
    {
        return $this->hasMany(PlacedStudent::class, 'interview_id')
            ->where('status', PlacedStudent::STATUS_JOINED);
    }

    // Accessors
    public function getStatusTextAttribute(): string
    {
        return match($this->status) {
            self::STATUS_UPCOMING => 'Upcoming',
            self::STATUS_COMPLETED => 'Completed',
            self::STATUS_CANCELLED => 'Cancelled',
            default => 'Unknown'
        };
    }

    public function getStatusColorAttribute(): string
    {
        return match($this->status) {
            self::STATUS_UPCOMING => 'bg-blue-50 text-blue-500',
            self::STATUS_COMPLETED => 'bg-green-50 text-green-500',
            self::STATUS_CANCELLED => 'bg-red-50 text-red-500',
            default => 'bg-gray-50 text-gray-500'
        };
    }

    public function getFormattedTimeAttribute(): string
    {
        return $this->time ? \Carbon\Carbon::parse($this->time)->format('h:i A') : '';
    }

    // Scopes
    public function scopeUpcoming($query)
    {
        return $query->where('status', self::STATUS_UPCOMING)
            ->where('date', '>=', now()->toDateString());
    }

    public function scopeCompleted($query)
    {
        return $query->where('status', self::STATUS_COMPLETED);
    }

    public function scopeByBranch($query, $branchId)
    {
        return $query->where('branch_id', $branchId);
    }
}
