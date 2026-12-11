<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class CallLog extends Model
{
  use HasFactory;
  public $table      = "lead_calllog";
  public $primaryKey = 'id';

  protected $fillable = [
    'branch_id',
    'staff_id',
    'lead_id',
    'country_code',
    'call_number',
    'call_startdate',
    'call_enddate',
    'call_starttime',
    'call_endtime',
    'call_duration',
    'call_latitude',
    'call_longitude',
    'call_type',
    'call_status',
    'records_file',
    'status'
  ];

  // Relationship with lead
    public function leads()
    {
        return $this->belongsTo(Lead::class, 'lead_id', 'id');
    }
     public function staffs()
    {
        return $this->belongsTo(Staff::class, 'staff_id', 'id');
    }



}
