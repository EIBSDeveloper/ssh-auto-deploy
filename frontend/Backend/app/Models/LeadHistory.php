<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class LeadHistory extends Model
{
    protected $table = 'lead_histories';

    protected $fillable = [
        'lead_id',
        'action',
        'source',
        'old_value',
        'new_value',
        'additional_data',
        'description',
        'performed_by',
        'performed_at'
    ];

    protected $casts = [
        'additional_data' => 'array',
        'performed_at' => 'datetime'
    ];

    public function lead(): BelongsTo
    {
        return $this->belongsTo(Lead::class);
    }

    public function performer(): BelongsTo
    {
        return $this->belongsTo(Staff::class, 'performed_by');
    }
}
