<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Task extends Model
{
    protected $fillable = [
        'task_name',
        'event_name',
        'priority',
        'parent_task_id',
        'is_recurring',
        'recurring_type',
        'onboard_task_id',
        'is_recurring_instance',
        'due_date',
        'due_time',
        'notes',
        'department_id',
        'assigned_staff_id',
        'assigned_by',
        'branch_id',
        'status',
        'started_at',
        'completed_at',
        'verified_at',
        'verified_by',
        'completion_notes',
        'verification_notes'
    ];


    protected $casts = [
        'is_recurring' => 'boolean',
        'is_recurring_instance' => 'boolean',
        'due_date' => 'date',
        'due_time' => 'datetime:H:i',
        'started_at' => 'datetime',
        'completed_at' => 'datetime',
        'verified_at' => 'datetime',
        'created_at' => 'datetime',
        'updated_at' => 'datetime'
    ];

    // Status constants
    const STATUS_TODO = 'todo';
    const STATUS_IN_PROGRESS = 'in_progress';
    const STATUS_OVERDUE = 'overdue';
    const STATUS_COMPLETED = 'completed';
    const STATUS_VERIFIED = 'verified';

    const PRIORITY_LOW = 'low';
    const PRIORITY_MEDIUM = 'medium';
    const PRIORITY_HIGH = 'high';

    // Relationships
    public function department(): BelongsTo
    {
        return $this->belongsTo(Department::class);
    }

    public function assignedStaff(): BelongsTo
    {
        return $this->belongsTo(Staff::class, 'assigned_staff_id');
    }

    public function assignedByStaff(): BelongsTo
    {
        return $this->belongsTo(Staff::class, 'assigned_by');
    }

    public function verifiedByStaff(): BelongsTo
    {
        return $this->belongsTo(Staff::class, 'verified_by');
    }

    public function branch(): BelongsTo
    {
        return $this->belongsTo(Branch::class);
    }

    // Scopes
    public function scopeByDepartment($query, $departmentId)
    {
        return $query->where('department_id', $departmentId);
    }

    public function scopeByStaff($query, $staffId)
    {
        return $query->where('assigned_staff_id', $staffId);
    }

    public function scopeByStatus($query, $status)
    {
        return $query->where('status', $status);
    }

    public function scopeOverdue($query)
    {
        return $query->where('status', '!=', 'completed')
            ->where('status', '!=', 'verified')
            ->whereDate('due_date', '<', now()->toDateString());
    }

    // Helper methods
    public function isOverdue(): bool
    {
        return !in_array($this->status, [self::STATUS_COMPLETED, self::STATUS_VERIFIED])
            && $this->due_date < now()->toDateString();
    }

    public function markAsStarted(): void
    {
        $this->update([
            'status' => self::STATUS_IN_PROGRESS,
            'started_at' => now()
        ]);
    }

    public function markAsCompleted(string $notes = null): void
    {
        $this->update([
            'status' => self::STATUS_COMPLETED,
            'completed_at' => now(),
            'completion_notes' => $notes
        ]);
    }

    public function markAsVerified(int $verifiedBy, string $notes = null): void
    {
        $this->update([
            'status' => self::STATUS_VERIFIED,
            'verified_at' => now(),
            'verified_by' => $verifiedBy,
            'verification_notes' => $notes
        ]);
    }

    public function getStatusBadgeColor(): string
    {
        return match($this->status) {
            self::STATUS_TODO => 'secondary',
            self::STATUS_IN_PROGRESS => 'warning',
            self::STATUS_OVERDUE => 'danger',
            self::STATUS_COMPLETED => 'info',
            self::STATUS_VERIFIED => 'success',
            default => 'secondary'
        };
    }

    public function getPriorityBadgeColor(): string
    {
        return match($this->priority) {
            self::PRIORITY_LOW => 'success',
            self::PRIORITY_MEDIUM => 'warning',
            self::PRIORITY_HIGH => 'danger',
            default => 'secondary'
        };
    }

     // Relationship to parent recurring task
    public function parentTask()
    {
        return $this->belongsTo(Task::class, 'parent_task_id');
    }

    // Relationship to child instances
    public function childTasks()
    {
        return $this->hasMany(Task::class, 'parent_task_id');
    }

    // Scope to get only recurring parent tasks
    public function scopeRecurringParents($query)
    {
        return $query->where('is_recurring', true)->whereNull('parent_task_id');
    }

    // Scope to get instances of recurring tasks
    public function scopeRecurringInstances($query)
    {
        return $query->where('is_recurring_instance', true);
    }

    public function documents()
    {
        return $this->hasMany(TaskDocument::class);
    }
    
}
// ALTER TABLE `tasks` ADD `onboard_task_id` BIGINT NULL DEFAULT NULL AFTER `recurring_type`;
