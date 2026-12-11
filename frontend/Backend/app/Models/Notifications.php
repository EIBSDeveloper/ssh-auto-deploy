<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Notifications extends Model
{
    use HasFactory;
    public $table      = 'notifications';
    public $primaryKey = 'sno';

    protected $fillable = [
        'branch_id',
        'customer_id', // satff_id or student_id
        'app',     // Student App or Staff App
        'type', // title
        'notification_content', // message
        'notification_date', // 2 hours ago or 1 min ago
        'created_by',
        'updated_by',
        'status',
    ];
}
