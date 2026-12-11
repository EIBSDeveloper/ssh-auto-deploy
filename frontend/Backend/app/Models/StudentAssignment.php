<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class StudentAssignment extends Model
{
    use HasFactory;

    protected $table = 'student_assignments';

    protected $fillable = [
        'student_id',
        'branch_id',
        'batch_id',
        'type',
        'title',
        'description',
        'due_date',
        'status',
        'files',
        'submission_text',
        'submission_files',
        'submitted_at',
        'feedback',
        'score',
        'created_by',
        'updated_by'
    ];

    protected $casts = [
        'files' => 'array',
        'submission_files' => 'array',
        'due_date' => 'date',
        'submitted_at' => 'date',
        'created_at' => 'datetime',
        'updated_at' => 'datetime'
    ];

    // Status constants
    const STATUS_ASSIGNED = 'assigned';
    const STATUS_SUBMITTED = 'submitted';
    const STATUS_VERIFIED = 'verified';
    const STATUS_REJECTED = 'rejected';

    // Type constants
    const TYPE_TEST = 'test';
    const TYPE_PROJECT = 'project';

    // Relationships
    public function student(): BelongsTo
    {
        return $this->belongsTo(Student::class, 'student_id');
    }

    public function branch(): BelongsTo
    {
        return $this->belongsTo(Branch::class, 'branch_id');
    }

    public function creator(): BelongsTo
    {
        return $this->belongsTo(Staff::class, 'created_by');
    }

    public function updater(): BelongsTo
    {
        return $this->belongsTo(User::class, 'updated_by');
    }

    // Accessors
    public function getStatusBadgeColorAttribute(): string
    {
        return match($this->status) {
            self::STATUS_ASSIGNED => 'primary',
            self::STATUS_SUBMITTED => 'warning',
            self::STATUS_VERIFIED => 'success',
            self::STATUS_REJECTED => 'danger',
            default => 'secondary'
        };
    }

    public function getStatusTextAttribute(): string
    {
        return ucfirst($this->status);
    }

    public function getTypeBadgeColorAttribute(): string
    {
        return match($this->type) {
            self::TYPE_TEST => 'info',
            self::TYPE_PROJECT => 'warning',
            default => 'secondary'
        };
    }

    public function getTypeTextAttribute(): string
    {
        return ucfirst($this->type);
    }

    // Scopes
    public function scopeByStudent($query, $studentId)
    {
        return $query->where('student_id', $studentId);
    }

    public function scopeByStatus($query, $status)
    {
        return $query->where('status', $status);
    }

    public function scopeByType($query, $type)
    {
        return $query->where('type', $type);
    }

    public function scopeOverdue($query)
    {
        return $query->where('due_date', '<', now())
            ->where('status', self::STATUS_ASSIGNED);
    }

}
