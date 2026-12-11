<?php
// app/Models/StaffKPI.php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class StaffKPI extends Model
{
    protected $table = 'staff_kpis';

    protected $fillable = [
        'staff_id',
        'kra_id',
        'metric_name',
        'target',
        'weightage',
        'benchmark',
        'value_set',
        'month',
        'year',
        'is_dynamic',
        'batch_id',
        'batches',
        'created_by',
        'updated_by'
    ];

    protected $casts = [
        'value_set' => 'decimal:2',
        'target' => 'decimal:2',
        'weightage' => 'integer',
        'benchmark' => 'integer',
        'month' => 'integer',
        'year' => 'integer',
        'batches' => 'array',
        'is_dynamic' => 'boolean',
    ];

    public function kra()
    {
        return $this->belongsTo(StaffKRA::class, 'kra_id');
    }

    public function staff()
    {
        return $this->belongsTo(Staff::class, 'staff_id');
    }


      // Calculate score based on achieved value
    public function calculateScore()
    {
        if ($this->target == 0) return 0;
        $percentage = ($this->achieved_value / $this->target) * 100;
        return min(100, ($percentage / $this->benchmark) * 100);
    }

     public function batch(): BelongsTo
    {
        return $this->belongsTo(Batch::class);
    }
}


// ALTER TABLE `staff_kpis` ADD `batch_id` BIGINT NULL DEFAULT NULL AFTER `year`;
// ALTER TABLE `staff_kpis` ADD `batches` JSON NULL DEFAULT NULL AFTER `batch_id`;
// ALTER TABLE `staff_kpis` ADD `is_dynamic` INT NOT NULL AFTER `year`;
