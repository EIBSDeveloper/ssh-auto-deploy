<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class TicketActivityLog extends Model
{
    use HasFactory;
    protected $table = 'ticket_activity_logs';

    protected $fillable = [
        'ticket_id',
        'staff_id',
        'student_id',
        'action',
        'description',
        'metadata',
    ];

    protected $casts = [
        'metadata' => 'array',
    ];

    public function ticket(): BelongsTo
    {
        return $this->belongsTo(StudentTicket::class);
    }

    public function staff(): BelongsTo
    {
        return $this->belongsTo(Staff::class);
    }

    public function student(): BelongsTo
    {
        return $this->belongsTo(Student::class);
    }
}

// CREATE TABLE `ticket_activity_logs` (
//     `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,

//     `ticket_id` BIGINT UNSIGNED NOT NULL,
//     `staff_id` BIGINT UNSIGNED NULL,
//     `student_id` BIGINT UNSIGNED NULL,

//     `action` ENUM(
//         'created',
//         'assigned',
//         'in_progress',
//         'resolved',
//         'closed',
//         'reopened'
//     ) NOT NULL,

//     `description` TEXT NULL,
//     `metadata` JSON NULL,

//     `created_at` TIMESTAMP NULL DEFAULT NULL,
//     `updated_at` TIMESTAMP NULL DEFAULT NULL,

//     PRIMARY KEY (`id`),

//     INDEX `idx_ticket_created_at` (`ticket_id`, `created_at`),

//     CONSTRAINT `fk_ticket_activity_logs_ticket`
//         FOREIGN KEY (`ticket_id`)
//         REFERENCES `student_tickets` (`id`)
//         ON DELETE CASCADE
// ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


// ALTER TABLE `student_tickets` ADD `assigned_to` BIGINT NULL DEFAULT NULL AFTER `support_type`;
