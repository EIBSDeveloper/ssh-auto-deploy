<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Ticket extends Model
{
  use HasFactory;
  public $table      = "tickets";
  public $primaryKey = 'id';
  protected $fillable = [
    'branch_id',
    'type', // 	staff or Damaged Assets
    'asset_id',// null
    'staff_id', // null
    'ticket_name',
    'reason',
    'assigned_to',
    'created_by',
    'updated_by',
    'status',
  ];

  public function assignedToStaff()
{
    return $this->belongsTo(Staff::class, 'assigned_to', 'id');
}

public function createdByStaff()
{
    return $this->belongsTo(Staff::class, 'created_by', 'id');
}

public function staff()
{
    return $this->belongsTo(Staff::class, 'staff_id', 'id');
}

public function asset()
{
    return $this->belongsTo(Asset::class, 'asset_id', 'id');
}

public function branch()
{
    return $this->belongsTo(Branch::class, 'branch_id', 'id');
}

// Scope for active tickets (excluding deleted)
public function scopeActive($query)
{
    return $query->where('status', '!=', 2);
}

// Scope for tickets by status
public function scopeOfStatus($query, $status)
{
    return $query->where('status', $status);
}
}
