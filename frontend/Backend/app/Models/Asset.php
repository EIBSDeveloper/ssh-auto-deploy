<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Asset extends Model
{
  use HasFactory;
  public $table      = "assets";
  public $primaryKey = 'id';
  protected $fillable = [
    'branch_id',
    'asset_name',
    'category',
    'room_id',
    'purchase_date',
    'purchase_value',
    'warranty',
    'staff_id',
    'description',
    'created_by',
    'updated_by',
    'status',
  ];

   public function room()
    {
        return $this->belongsTo(Room::class, 'room_id', 'id');
    }
     public function assignedStaff()
    {
        return $this->belongsTo(Staff::class, 'staff_id', 'id');
    }
}
