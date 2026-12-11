<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;


class OnboardTask extends Model
{
    protected $fillable = [
        'task_name',
        'priority',
        'department_id',
        'branch_id',
        'due_days',
        'notes',
        'created_by',
        'updated_by',
        'status',
    ];


    // Relationships
    public function department(): BelongsTo
    {
        return $this->belongsTo(Department::class);
    }

    public function assignedByStaff(): BelongsTo
    {
        return $this->belongsTo(Staff::class, 'created_by');
    }

    public function branch(): BelongsTo
    {
        return $this->belongsTo(Branch::class);
    }

     public function checklists(): HasMany
    {
        return $this->hasMany(TaskChecklist::class, 'department_id', 'department_id')
            ->where('status', 0); // Only active checklists
    }
    public function tasks()
    {
        return $this->hasMany(Task::class, 'onboard_task_id');
    }


}

// CREATE TABLE `tesra`.`onboard_tasks` (`id` BIGINT NOT NULL AUTO_INCREMENT , `branch_id` BIGINT NOT NULL , `department_id` BIGINT NOT NULL , `task_name` TINYTEXT NOT NULL , `priority` ENUM('low','medium','high') NOT NULL , `due_days` INT NOT NULL , `notes` TEXT NULL DEFAULT NULL , `created_by` INT NOT NULL , `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP , `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP , `updated_by` INT NULL DEFAULT NULL , `status` TINYINT NOT NULL DEFAULT '0' , PRIMARY KEY (`id`)) ENGINE = InnoDB;
