<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class SkillTags extends Model
{
  use HasFactory;
  public $table      = "skill_tags";
  public $primaryKey = 'id';
  protected $fillable = [
    'name',
    'description',
    'created_by',
    'updated_by',
    'status',
  ];
}
