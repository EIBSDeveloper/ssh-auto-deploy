<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Course extends Model
{
    use HasFactory;

    public $table = "courses";
    public $primaryKey = 'id';
    protected $appends = ['course_image_url'];

    protected $fillable = [
        'course_name',
        'course_category_id',
        'branch_id',
        // 'course_code',
        'description',
        'duration',
        // 'leave_limit',
        // 'fees',
        'skills',
        'color',
        'created_by',
        'updated_by',
        'status',
    ];

    public function courseCategeory()
    {
        return $this->belongsTo(CourseCategeory::class, 'course_category_id');
    }

    public function modules()
    {
        return $this->hasMany(CourseModule::class, 'course_id');
    }

    // ==========================================
    // ADD THIS: Batches relationship
    // ==========================================
    public function batches(): HasMany
    {
        return $this->hasMany(Batch::class, 'course_id');
    }

    // Or if you want to get only active batches
    public function activeBatches()
    {
        return $this->hasMany(Batch::class, 'course_id')->where('status', 0);
    }

    public function getCourseImageUrlAttribute()
    {
        $images = [
            'course-images/c-image-1.png',
            'course-images/c-image-2.png',
            'course-images/c-image-3.png',
            'course-images/c-image-4.png',
        ];

        $randomImage = $images[array_rand($images)];

        return asset($randomImage);
    }

    public function trainings(): HasMany
    {
        return $this->hasMany(Training::class, 'course_id');
    }
}
