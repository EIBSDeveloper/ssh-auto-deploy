<?php
// app/Models/StudentComment.php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class StudentComment extends Model
{
    protected $table = 'student_comments';

    protected $fillable = [
        'student_id',
        'comment',
        'is_edited',
        'is_task_check',
        'task_id',
        'created_by',
        'updated_by',
        'status'
    ];

    protected $casts = [
        'is_edited' => 'boolean',
        'is_task_check' => 'boolean',
        'created_at' => 'datetime',
        'updated_at' => 'datetime',
    ];

    public function student(): BelongsTo
    {
        return $this->belongsTo(Student::class);
    }

    public function createdBy(): BelongsTo
    {
        return $this->belongsTo(Staff::class, 'created_by');
    }

    public function updatedBy(): BelongsTo
    {
        return $this->belongsTo(Staff::class, 'updated_by');
    }
}
