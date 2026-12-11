<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Subtopic extends Model
{
    use HasFactory;

    protected $table = "subtopics";

    protected $fillable = [
        'topic_id',
        'subtopic_title',
        'order'
    ];

    // public function topic()
    // {
    //     return $this->belongsTo(Topic::class, 'topic_id');
    // }
}
