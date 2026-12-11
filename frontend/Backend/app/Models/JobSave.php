<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class JobSave extends Model
{
  use HasFactory;
  public $table      = "job_saves";
  public $primaryKey = 'id';
  protected $fillable = [
    'student_id',
    'interview_id',
  ];
}



