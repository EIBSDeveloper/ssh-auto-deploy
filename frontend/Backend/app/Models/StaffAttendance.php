<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class StaffAttendance extends Model
{
    use HasFactory;
    public $table      = "staff_attendance";
    public $primaryKey = 'id';


    protected $fillable = [
        'branch_id',
        'date',
        'staff_id',
        'attendance',
        'login_at',
        'logout_at',
        'created_by',
        'updated_by',
        'status',
    ];

    public function checkInOuts()
    {
        return $this->hasMany(StaffCheckInOut::class, 'staff_id', 'staff_id')
            ->where('date', $this->date);
    }
}
