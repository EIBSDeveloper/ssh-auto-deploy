<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class StaffReview extends Model
{
    use HasFactory;

    protected $table = 'staff_reviews';

    protected $fillable = [
        'staff_id',
        'rating',
        'comment',
        'incentive',
        'month_year',
        'created_by',
        'updated_by'
    ];

    protected $casts = [
        'month_year' => 'date',
        'created_at' => 'datetime',
        'updated_at' => 'datetime'
    ];

    public function staff(): BelongsTo
    {
        return $this->belongsTo(Staff::class, 'staff_id');
    }

    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }
}
