<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class LeadSource extends Model
{
  use HasFactory;
  public $table      = "lead_sources";
  public $primaryKey = 'id';
  protected $fillable = [
    'name',
    'description',
    'created_by',
    'updated_by',
    'status',
  ];

   public function leads()
    {
        return $this->hasMany(Lead::class, 'lead_source_id');
    }
}
