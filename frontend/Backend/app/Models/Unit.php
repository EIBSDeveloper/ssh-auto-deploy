<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Unit extends Model
{
  use HasFactory;
  public $table      = "units";
  public $primaryKey = 'id';
  protected $fillable = [
    'name',
    'description',
    'created_by',
    'updated_by',
    'status',
  ];
}
