<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class CourseCategeory extends Model
{
    use HasFactory;

    public $table = "course_category";
    public $primaryKey = 'id';

    protected $fillable = [
        'name',
        'course_code',
        'leave_limit',
        'fees',
        'description',
        'created_by',
        'updated_by',
        'status',
    ];

    // ==========================================
    // Add this relationship
    // ==========================================
    public function courses(): HasMany
    {
        return $this->hasMany(Course::class, 'course_category_id');
    }

    // Optional: Get courses with batches
    public function coursesWithBatches()
    {
        return $this->hasMany(Course::class, 'course_category_id')
            ->with('batches');
    }
}
