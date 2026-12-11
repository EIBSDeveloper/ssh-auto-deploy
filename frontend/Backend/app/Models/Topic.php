<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Topic extends Model
{
    use HasFactory;

    protected $table = "topics";

    protected $fillable = [
        'module_id',
        'topic_title',
        'order'
    ];

    public function module()
    {
        return $this->belongsTo(CourseModule::class, 'module_id');
    }


}
