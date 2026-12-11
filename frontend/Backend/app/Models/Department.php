<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Department extends Model
{
  use HasFactory;
  public $table      = "departments";
  public $primaryKey = 'id';
  protected $fillable = [
    'name',
    'description',
    'created_by',
    'updated_by',
    'status',
  ];
  public function staff()
{
    return $this->hasMany(Staff::class, 'department_id');
}
 public function tasks()
{
    return $this->hasMany(Task::class, 'department_id');
}
}
