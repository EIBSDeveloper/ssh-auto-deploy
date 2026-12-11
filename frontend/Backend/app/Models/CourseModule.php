<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class CourseModule extends Model
{
  use HasFactory;
  public $table      = "course_modules";
  public $primaryKey = 'id';
  protected $fillable = ['course_id', 'module_title', 'duration', 'description', 'file_path', 'order', 'created_by'];

    public function course()
    {
        return $this->belongsTo(Course::class);
    }

    public function topics()
    {
        return $this->hasMany(Topic::class, 'module_id');
    }
}
