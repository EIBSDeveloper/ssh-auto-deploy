<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Supplier extends Model
{
  use HasFactory;
  public $table      = "suppliers";
  public $primaryKey = 'id';
  protected $fillable = [
    'name',
    'mobile',
    'description',
    'created_by',
    'updated_by',
    'status',
  ];
}
