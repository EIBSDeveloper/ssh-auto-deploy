<?php

namespace App\Models;

use Laravel\Sanctum\HasApiTokens;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Database\Eloquent\Relations\HasOneThrough;
use Carbon\Carbon;

class Student extends Authenticatable
{
    use HasApiTokens;

    protected $table = 'students';
    protected $appends = ['profile_image_url'];
    protected $fillable = [
        'lead_id',
        'course_category_id',
        'std_id',
        'student_name',
        'student_email',
        'student_mobile',
        'address',
        'image',
        'dob',
        'branch_id',
        'user_name',
        'password',
        'decode',
        'schedule',
        'enrollment_date',
        'emergency_contact_name',
        'emergency_contact_number',
        'social_media_details',
        'terms',
        'created_by',
        'updated_by',
        'status'
    ];

    protected $hidden = [
        'password'
    ];

    protected $casts = [
        'enrollment_date' => 'date',
        'dob' => 'date',
        'created_at' => 'datetime',
        'updated_at' => 'datetime'
    ];

    public function branch(): BelongsTo
    {
        return $this->belongsTo(Branch::class, 'branch_id');
    }

    public function lead(): BelongsTo
    {
        return $this->belongsTo(Lead::class, 'lead_id');
    }
    public function courseCategeory(): BelongsTo
    {
        return $this->belongsTo(CourseCategeory::class, 'course_category_id');
    }

    public function trainings(): HasMany
    {
        return $this->hasMany(Training::class, 'student_id');
    }


    public function activeTrainings(): HasMany
    {
        return $this->hasMany(Training::class, 'student_id')
            ->where('is_active', true)
            ->whereNull('deleted_at');
    }

    public function archivedTrainings(): HasMany
    {
        return $this->hasMany(Training::class, 'student_id')
            ->where(function($query) {
                $query->where('is_active', false)
                    ->orWhereNotNull('deleted_at');
            });
    }
    public function latestTraining(): HasOne
    {
        return $this->hasOne(Training::class, 'student_id')
            ->where('is_active', true)
            ->latestOfMany();
    }

    // Use HasOneThrough instead of BelongsToMany
    public function course(): HasOneThrough
    {
        return $this->hasOneThrough(
            Course::class,
            Training::class,
            'student_id',    // Foreign key on trainings table
            'id',            // Foreign key on courses table
            'id',            // Local key on students table
            'course_id'      // Local key on trainings table
        )->latest('trainings.created_at');
    }



    public function batch(): HasOneThrough
    {
        return $this->hasOneThrough(
            Batch::class,
            Training::class,
            'student_id',
            'id',
            'id',
            'batch_id'
        )->latest('trainings.created_at');
    }
    public function courseDashboard()
    {
        return $this->belongsTo(Course::class, 'course_id');
    }

    public function feeManagement(): HasMany
    {
        return $this->hasMany(FeeManagement::class, 'student_id');
    }
     public function transactions(): HasMany
    {
        return $this->hasMany(Transaction::class, 'student_id');
    }

    // Add this relationship for placed students
    public function placedStudents(): HasMany
    {
        return $this->hasMany(PlacedStudent::class, 'student_id');
    }

    // Get the latest placement for the student
    public function latestPlacement(): HasOne
    {
        return $this->hasOne(PlacedStudent::class, 'student_id')->latestOfMany();
    }
    public function assignments(): HasMany
    {
        return $this->hasMany(StudentAssignment::class, 'student_id');
    }

    public function createdBy(): BelongsTo
    {
        return $this->belongsTo(Staff::class, 'created_by');
    }
        public function getProfileImageUrlAttribute()
    {
        return $this->image
            ? asset('storage/' . $this->image)
            : asset('assets/images/user.png');
    }

    public function attendances()
    {
        return $this->hasMany(StudentAttendance::class, 'student_id');
    }

     // Check if student is absent on a specific date
    public function isAbsentOnDate($date = null): bool
    {
        $checkDate = $date ? Carbon::parse($date)->toDateString() : Carbon::now()->toDateString();

        return !$this->attendances()
            ->whereDate('attendance_date', $checkDate)
            ->where('status', 'present')
            ->exists();
    }

    // Get batch over status with message
    public function getBatchOverStatus(): array
    {
        $training = $this->latestTraining;
        if (!$training || !$training->batch) {
            return [
                'is_over' => false,
                'message' => 'No batch assigned'
            ];
        }

        $batchEndDate = $training->batch->end_date;
        if (!$batchEndDate) {
            return [
                'is_over' => false,
                'message' => 'No end date set'
            ];
        }

        $isOver = Carbon::now()->gt(Carbon::parse($batchEndDate));

        return [
            'is_over' => $isOver,
            'end_date' => $batchEndDate,
            'message' => $isOver ? 'Batch completed' : 'Batch in progress'
        ];
    }

}

// ALTER TABLE `students` ADD `course_category_id` BIGINT NULL DEFAULT NULL AFTER `lead_id`;

// ALTER TABLE `trainings` CHANGE `course_id` `course_id` BIGINT(20) UNSIGNED NULL DEFAULT NULL, CHANGE `batch_id` `batch_id` BIGINT(20) UNSIGNED NULL DEFAULT NULL;
