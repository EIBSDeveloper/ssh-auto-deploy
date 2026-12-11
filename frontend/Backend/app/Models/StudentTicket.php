<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;


class StudentTicket extends Model
{
    use HasFactory;

    protected $table = 'student_tickets';

    protected $fillable = [
        'branch_id',
        'student_id',
        'category_id',
        'priority_level',
        'support_type',
        'assigned_to',
        'description',
        'status',
        'created_by',
        'updated_by',
        'verified_by',
    ];

    protected $casts = [
        'created_at' => 'datetime',
        'updated_at' => 'datetime',
    ];

    // Status constants
    const STATUS_OPEN = 'open';
    const STATUS_IN_PROGRESS = 'in_progress';
    const STATUS_RESOLVED = 'resolved';
    const STATUS_CLOSED = 'closed';

    // Priority constants
    const PRIORITY_HIGH = 'high';
    const PRIORITY_MEDIUM = 'medium';
    const PRIORITY_LOW = 'low';

    // Support type constants
    const SUPPORT_CALL_BACK = 'call_back';
    const SUPPORT_WHATSAPP = 'whatsapp';
    const SUPPORT_IN_PERSON = 'in_person_meeting';

    // Relationships
    public function student()
    {
        return $this->belongsTo(Student::class, 'student_id');
    }
      public function verifiedBy()
    {
        return $this->belongsTo(Staff::class, 'verified_by');
    }


    public function category()
    {
        return $this->belongsTo(TicketCategory::class, 'category_id');
    }

    public function createdBy()
    {
        return $this->belongsTo(Staff::class, 'created_by');
    }

    public function updatedBy()
    {
        return $this->belongsTo(Staff::class, 'updated_by');
    }

    // Accessors
    public function getPriorityLabelAttribute()
    {
        $labels = [
            'high' => 'High',
            'medium' => 'Medium',
            'low' => 'Low',
        ];
        return $labels[$this->priority_level] ?? ucfirst($this->priority_level);
    }

    public function getPriorityColorAttribute()
    {
        $colors = [
            'high' => 'danger',
            'medium' => 'warning',
            'low' => 'info',
        ];
        return $colors[$this->priority_level] ?? 'secondary';
    }

    public function getSupportTypeLabelAttribute()
    {
        $labels = [
            'call_back' => 'Call Back',
            'whatsapp' => 'WhatsApp',
            'in_person_meeting' => 'In-Person Meeting',
        ];
        return $labels[$this->support_type] ?? ucfirst(str_replace('_', ' ', $this->support_type));
    }

    public function getStatusLabelAttribute()
    {
        $labels = [
            'open' => 'Open',
            'in_progress' => 'In Progress',
            'resolved' => 'Resolved',
            'closed' => 'Closed',
        ];
        return $labels[$this->status] ?? ucfirst($this->status);
    }

    public function getStatusColorAttribute()
    {
        $colors = [
            'open' => 'primary',
            'in_progress' => 'warning',
            'resolved' => 'success',
            'closed' => 'secondary',
        ];
        return $colors[$this->status] ?? 'secondary';
    }

    // Scopes
    public function scopeOpen($query)
    {
        return $query->where('status', self::STATUS_OPEN);
    }

    public function scopeInProgress($query)
    {
        return $query->where('status', self::STATUS_IN_PROGRESS);
    }

    public function scopeResolved($query)
    {
        return $query->where('status', self::STATUS_RESOLVED);
    }

    public function scopeClosed($query)
    {
        return $query->where('status', self::STATUS_CLOSED);
    }

    public function scopeByStudent($query, $studentId)
    {
        return $query->where('student_id', $studentId);
    }

    public function scopeByPriority($query, $priority)
    {
        return $query->where('priority_level', $priority);
    }

     public function activityLogs(): HasMany
    {
        return $this->hasMany(TicketActivityLog::class, 'ticket_id')->orderBy('created_at', 'desc');
    }

    public function assignedStaff(): BelongsTo
    {
        return $this->belongsTo(Staff::class, 'assigned_to');
    }
}
