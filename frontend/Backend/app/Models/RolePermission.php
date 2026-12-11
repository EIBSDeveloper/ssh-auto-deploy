<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class RolePermission extends Model
{
  use HasFactory;
  public $table      = "role_permissions";
  public $primaryKey = 'id';

  protected $fillable = [
    'role_name',
    'permission',
    'permission_version',
    'description',
    'created_by',
    'updated_by',
    'status'
  ];

    public function staffs()
    {
        return $this->hasMany(Staff::class, 'role_id', 'id');
    }



}
