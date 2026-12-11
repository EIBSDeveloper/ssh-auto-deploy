<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class ShiftTime extends Model
{
  use HasFactory;
  public $table      = "shift_times";
  public $primaryKey = 'id';
  protected $fillable = [
    'name',
    'start_time',
    'end_time',
    'description',
    'created_by',
    'updated_by',
    'status',
  ];
}
