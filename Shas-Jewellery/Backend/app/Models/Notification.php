<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Notification extends Model
{
    //
    protected $fillable = [
        'message',
        'profile',
        'is_read',
        'order_id'
    ];
}
