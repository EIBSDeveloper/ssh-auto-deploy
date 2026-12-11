<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Carbon\Carbon;
class Batch extends Model
{
  use HasFactory;
  public $table      = "batches";
  public $primaryKey = 'id';

  protected $fillable = [
    'branch_id',
    'batch_code',
    'batch_name',
    'course_id',
    'batch_mode',
    'schedule_days',
    'room_id',
    'start_date',
    'end_date',
    'start_time',
    'end_time',
    'capacity',
    'trainer_id',
    'co_trainer',
    'description',
    'support_staff',
    'kpi_target_month',
    'kpi_target_month_end',
    'created_by',
    'updated_by',
    'status',
    'is_pause' 
  ];


   // Relationships
    public function course()
    {
        return $this->belongsTo(Course::class, 'course_id');
    }

    public function trainer()
    {
        return $this->belongsTo(Staff::class, 'trainer_id');
    }
    public function students()
    {
        return $this->hasManyThrough(
            Student::class,    // Final model
            Training::class,   // Intermediate model
            'batch_id',        // Foreign key on Training table
            'id',              // Foreign key on Student table
            'id',              // Local key on Batch table
            'student_id'       // Local key on Training table
        );
    }
    public function trainings()
    {
        return $this->hasMany(Training::class, 'batch_id');
    }

    public function coTrainer()
    {
        return $this->belongsTo(Staff::class, 'co_trainer');
    }

    public function supportStaff()
    {
        return $this->belongsTo(Staff::class, 'support_staff');
    }

    public function room()
    {
        return $this->belongsTo(Room::class, 'room_id');
    }

    public function schedules()
    {
        return $this->hasMany(Schedule::class, 'batch_id');
    }

    public function modules()
    {
        return $this->hasManyThrough(CourseModule::class, Course::class, 'id', 'course_id', 'course_id');
    }

    public function extendedBatches()
    {
        return $this->hasMany(ExtendedBatch::class, 'batch_id');
    }

    public function activeExtendedBatches()
    {
        return $this->hasMany(ExtendedBatch::class, 'batch_id')
            ->where('date', '>=', Carbon::today())
            ->where('status', 1);
    }

}

// ALTER TABLE `batches` ADD `kpi_target_month` INT NOT NULL DEFAULT '0' AFTER `support_staff`;

// ALTER TABLE `batches` ADD `kpi_target_month_end` DATE NULL DEFAULT NULL AFTER `kpi_target_month`;
