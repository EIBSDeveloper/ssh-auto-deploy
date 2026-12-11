<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class GeneralSetting extends Model
{
  use HasFactory;
  public $table      = "general_setting";
  public $primaryKey = 'id';
  protected $fillable = [
    'title',
    'mobile',
    'email',
    'website_url',
    'address',
    'logo',
    'favicon',
    'emi_interest',
    'gst_no',
    'pan',
    'bank_name',
    'bank_branch',
    'acc_number',
    'ifc_code',
    'acc_holder_name',
  ];
}


