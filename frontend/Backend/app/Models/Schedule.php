<?php

namespace App\Models;


use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
class Schedule extends Model
{
    use HasFactory;

    protected $table = 'schedules';
    protected $primaryKey = 'id';

    protected $fillable = [
        'branch_id',
        'batch_id',
        'course_id',
        'staff_id',
        'module_id',
        'topic_id',
        'subtopic_id',
        'date',
        'start_time',
        'end_time',
        'duration',
        'status',
        'created_by',
        'updated_by'
    ];

    protected $casts = [
        'date' => 'date',
        'start_time' => 'datetime',
        'end_time' => 'datetime'
    ];

    // Relationships
    public function batch()
    {
        return $this->belongsTo(Batch::class, 'batch_id');
    }

    public function course()
    {
        return $this->belongsTo(Course::class, 'course_id');
    }

    public function module()
    {
        return $this->belongsTo(CourseModule::class, 'module_id');
    }

    public function staff(): BelongsTo
    {
        return $this->belongsTo(Staff::class, 'staff_id');
    }

    // Schedule.php Model - Add this if not exists
    public function feedbacks()
    {
        return $this->hasMany(StudentFeedback::class, 'schedule_id');
    }

    // Batch.php Model - Add this if needed
    public function studentFeedbacks()
    {
        return $this->hasMany(StudentFeedback::class, 'batch_id');
    }
    
    // Add this method to get paused schedules
    public function scopePaused($query)
    {
        return $query->where('status', 0);
    }
 
    public function scopeActive($query)
    {
        return $query->where('status', 1);
    }
    

}
