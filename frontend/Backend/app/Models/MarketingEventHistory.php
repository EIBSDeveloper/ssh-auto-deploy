<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class MarketingEventHistory extends Model
{
    protected $table = 'marketing_event_histories';

    protected $fillable = [
        'marketing_event_id',
        'changed_by',
        'field_name',
        'old_value',
        'new_value',
        'action',
        'description',
        'additional_data'
    ];

    protected $casts = [
        'additional_data' => 'array',
        'created_at' => 'datetime',
        'updated_at' => 'datetime',
    ];

    public function event(): BelongsTo
    {
        return $this->belongsTo(Marketing::class, 'marketing_event_id');
    }

    public function changer(): BelongsTo
    {
        return $this->belongsTo(User::class, 'changed_by');
    }
}
