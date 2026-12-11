<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Branch extends Model
{
  use HasFactory;
  public $table      = "branches";
  public $primaryKey = 'id';

    protected $fillable = [
        'branch_name',
        'branch_mobile',
        'branch_email',
        'branch_head',
        'gst_number',
        'pan_number',
        'address',
        'latitude',
        'longitude',
        'instagram_url',
        'facebook_url',
        'x_url',
        'youtube_url',
        'status',
        'created_by',
        'updated_by'
    ];

  // Relationship with Students
    public function students()
    {
        return $this->hasMany(Student::class, 'branch_id', 'id');
    }

    // Relationship with Staff
    public function staff()
    {
        return $this->hasMany(Staff::class, 'branch_ids', 'id');
    }

     // Relationship with Staff
    public function lead()
     {
        return $this->belongsTo(Lead::class, 'branch_id');
    }


}
