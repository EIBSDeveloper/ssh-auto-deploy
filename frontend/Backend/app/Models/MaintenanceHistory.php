<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class MaintenanceHistory extends Model
{
    use HasFactory;

    public $table = 'maintenance_history';
    public $primaryKey = 'id';
    public $timestamps = false;

    protected $fillable = [
        'asset_id',
        'changed_by',
        'action',
        'field_name',
        'old_value',
        'new_value',
        'reason',
        'branch_id',
        'created_at'
    ];

    protected $casts = [
        'created_at' => 'datetime'
    ];

    public function asset()
    {
        return $this->belongsTo(Asset::class, 'asset_id', 'id');
    }

    public function changedBy()
    {
        return $this->belongsTo(Staff::class, 'changed_by', 'id');
    }
}
