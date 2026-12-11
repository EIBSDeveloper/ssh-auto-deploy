<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class StaffKRA extends Model
{
    use HasFactory;

    protected $table = 'staff_kras';

    protected $fillable = [
        'staff_id',
        'kra_title',
        'month_year',
        'weightage',
        'is_static',
        'description',
        'created_by',
        'updated_by'
    ];
    protected $casts = [
        'is_static' => 'boolean',
    ];

    public function staff(): BelongsTo
    {
        return $this->belongsTo(Staff::class, 'staff_id');
    }

    public function kpis(): HasMany
    {
        return $this->hasMany(StaffKPI::class, 'kra_id');
    }

    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }
}
