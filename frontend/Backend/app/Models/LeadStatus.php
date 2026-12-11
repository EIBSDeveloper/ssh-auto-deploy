<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class LeadStatus extends Model
{
  use HasFactory;
  public $table      = "lead_statuses";
  public $primaryKey = 'id';
  protected $fillable = [
    'name',
    'bg_color',
    'text_color',
    'bg_text',
    'description',
    'created_by',
    'updated_by',
    'status',
  ];
}
