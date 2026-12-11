<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class StudentFeedback extends Model
{
    use HasFactory;

    protected $table = 'student_feedbacks';

    protected $fillable = [
        'schedule_id',
        'branch_id',
        'student_id',
        'staff_id',
        'date',
        'rating',
        'description',
    ];


    // Relationships
    public function student()
    {
        return $this->belongsTo(Student::class);
    }
    public function staff()
    {
        return $this->belongsTo(Staff::class);
    }




}
