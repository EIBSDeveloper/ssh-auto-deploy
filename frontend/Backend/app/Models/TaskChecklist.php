<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class TaskChecklist extends Model
{
    use HasFactory;

    protected $table = "task_checklists";

    protected $fillable = [
        'name',
        'department_id',
        'description',
        'status',
        'created_by',
        'updated_by',
    ];

    /**
     * Get the department associated with the task checklist
     */
    public function department()
    {
        return $this->belongsTo(Department::class, 'department_id', 'id');
    }

    /**
     * Get the user who created the task checklist
     */
    public function creator()
    {
        return $this->belongsTo(User::class, 'created_by', 'staff_id');
    }

    /**
     * Get the user who last updated the task checklist
     */
    public function updater()
    {
        return $this->belongsTo(User::class, 'updated_by', 'staff_id');
    }
}

// CREATE TABLE `tesra`.`task_checklists` (`id` BIGINT NOT NULL AUTO_INCREMENT , `department_id` BIGINT NOT NULL , `name` TEXT NOT NULL , `description` TEXT NULL DEFAULT NULL , `status` TINYINT NOT NULL DEFAULT '0' , `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP , `created_by` INT NOT NULL , `updated_at` DATETIME on update CURRENT_TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP , `updated_by` INT NOT NULL , PRIMARY KEY (`id`)) ENGINE = InnoDB;

// ALTER TABLE `task_checklists` CHANGE `updated_by` `updated_by` INT(11) NULL DEFAULT NULL;
