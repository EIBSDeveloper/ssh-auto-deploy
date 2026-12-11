<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class StaffCheckInOut extends Model
{
    use HasFactory;
    public $table      = "staff_check_in_outs";
    public $primaryKey = 'id';


    protected $fillable = [
        'branch_id',
        'date',
        'staff_id',
        'check_in_time',
        'check_out_time',
        'check_in_type',
        'check_in_notes',
        'check_out_notes',
        'ip_address',
        'device_info',
        'created_by',
        'updated_by',
        'status',
    ];
}
