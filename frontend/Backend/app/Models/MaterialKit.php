<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class MaterialKit extends Model
{
  use HasFactory;
  public $table      = "material_kits";
  public $primaryKey = 'id';
    protected $fillable = [
        'name',
        'description',
        'items',
        'total_qty',
        'item_types',
        'created_by',
        'updated_by',
        'status',
    ];

}
