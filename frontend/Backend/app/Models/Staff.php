<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Staff extends Model
{
  use HasFactory;
  public $table      = "staffs";
  public $primaryKey = 'id';
  protected $appends = ['profile_image_url'];

  protected $fillable = [
    'role_id',
    'shift_id',
    'branch_ids',
    'department_id',
    'badge_id',
    'staff_name',
    'staff_mobile',
    'staff_email',
    'staff_pic',
    'address',
    'salary',
    'skills',
    'doj',
    'user_name',
    'password',
    'hr_policy',
    'created_by',
    'updated_by',
    'status'
  ];

    public function branch()
    {
        return $this->belongsTo(Branch::class, 'branch_ids', 'id');
    }

    public function departments()
    {
        return $this->belongsTo(Department::class, 'department_id');
    }

    public function role_permissions()
    {
        return $this->belongsTo(RolePermission::class, 'role_id'); //role_name
    }

    public function user()
    {
        return $this->hasOne(User::class, 'staff_id');
    }

    public function getProfileImageUrlAttribute()
    {
        return $this->staff_pic
            ? asset('storage/' . $this->staff_pic)
            : asset('assets/images/user.png');
    }

    public function batches(): HasMany
    {
        return $this->hasMany(Batch::class, 'trainer_id');
    }
    public function schedules(): HasMany
    {
        return $this->hasMany(Schedule::class, 'staff_id');
    }

    public function documents()
    {
        return $this->hasMany(StaffDocument::class, 'staff_id');
    }

    public function kras()
    {
        return $this->hasMany(StaffKRA::class, 'staff_id');
    }
     public function reviews():hasMany
    {
        return $this->hasMany(StaffReview::class, 'staff_id');
    }

    public function monthlyKPIs()
    {
        return $this->hasMany(StaffKPI::class, 'staff_id');
    }
}

// ALTER TABLE `staffs` ADD `hr_policy` INT NOT NULL DEFAULT '0' AFTER `password`;
