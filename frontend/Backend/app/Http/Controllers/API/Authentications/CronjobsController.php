<?php


namespace App\Http\Controllers\API\Authentications;

use App\Http\Controllers\Controller;
use Illuminate\Support\Facades\Validator;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Cookie;
use Carbon\Carbon;
use Illuminate\Support\Facades\DB;
use App\Models\User;
use App\Models\FeeManagement;
use App\Models\RolePermission;
use App\Models\GeneralSetting;
use App\Models\Task;
use App\Models\TaskDocument;
use App\Traits\NotifiableTrait;


class CronjobsController extends Controller
{
     use NotifiableTrait;

    public function paymentReminder()
    {
        try {
            $today = now()->startOfDay();
            $reminderDate = now()->addDays(2)->startOfDay(); // 2 days ahead

            $payments = FeeManagement::select('fee_management.*','students.branch_id')
                ->whereDate('fee_management.due_date', $reminderDate)
                ->leftJoin('students','students.id','=','fee_management.student_id')
                ->where('fee_management.parent_id','!=',null)
                ->where('fee_management.installment_status', 'pending')
                ->get();

            if ($payments->isEmpty()) {
                return "No upcoming reminders";
            }

            foreach ($payments as $payment) {

                //  duplicate notification
                $exists = DB::table('notifications')
                    ->where('customer_id', $payment->student_id)
                    ->where('type', 'Payment Reminder')
                    ->whereDate('notification_date', $today)
                    ->exists();

                if ($exists) {
                    continue;
                }


                $balance_amount = $payment->amount;


                //  Format date
                $dueDate = \Carbon\Carbon::parse($payment->due_date)->format('d M Y');

                //  Message
                $message = "Reminder: Your payment is due on {$dueDate}. Please ensure timely payment.Yours total balance amount is {$balance_amount}";



                    $this->sendNotification(
                        $payment->branch_id,
                        $payment->student_id,
                        'Student App',
                        "Payment Reminder",
                        $message,
                        $payment->student_id
                    );
            }

            return "Payment reminders sent successfully";

        } catch (\Exception $e) {
            \Log::error("Payment Reminder Cron Error: " . $e->getMessage());
            return "Error occurred";
        }
    }

    // public function recurringTaskCreate()
    // {
    //     try {
    //         $today = now()->startOfDay();

    //         // Get all parent recurring tasks
    //         $recurringTasks = Task::where('is_recurring', true)
    //             ->whereNull('parent_task_id')
    //             ->get();

    //         if ($recurringTasks->isEmpty()) {
    //             return "No recurring tasks to process";
    //         }

    //         $tasksCreated = 0;
    //         $tasksSkipped = 0;

    //         foreach ($recurringTasks as $parentTask) {
    //             // Get the last created instance
    //             $lastInstance = Task::where('parent_task_id', $parentTask->id)
    //                 ->orderBy('due_date', 'desc')
    //                 ->first();

    //             // Calculate the next due date
    //             $nextDueDate = $this->calculateNextDueDate($parentTask, $lastInstance);

    //             if (!$nextDueDate) {
    //                 continue;
    //             }

    //             // Calculate creation date (6 days before due date)
    //             $creationDate = $nextDueDate->copy()->subDays(6);

    //             // Check if today is the creation date AND task doesn't exist yet
    //             if ($creationDate->format('Y-m-d') === $today->format('Y-m-d')) {
    //                 // Check if task for this due date already exists (IMPORTANT)
    //                 $existingTask = Task::where('parent_task_id', $parentTask->id)
    //                     ->whereDate('due_date', $nextDueDate)
    //                     ->first();

    //                 if (!$existingTask) {
    //                     $this->createRecurringTaskInstance($parentTask, $nextDueDate, $creationDate);
    //                     $tasksCreated++;
    //                     \Log::info("Recurring task created", [
    //                         'parent_id' => $parentTask->id,
    //                         'due_date' => $nextDueDate->format('Y-m-d')
    //                     ]);
    //                 } else {
    //                     $tasksSkipped++;
    //                     \Log::info("Task already exists, skipping", [
    //                         'parent_id' => $parentTask->id,
    //                         'due_date' => $nextDueDate->format('Y-m-d'),
    //                         'existing_task_id' => $existingTask->id
    //                     ]);
    //                 }
    //             }
    //         }

    //         return "Recurring tasks processed: {$tasksCreated} created, {$tasksSkipped} skipped";

    //     } catch (\Exception $e) {
    //         \Log::error("Recurring Task Cron Error: " . $e->getMessage());
    //         return "Error occurred: " . $e->getMessage();
    //     }
    // }


    // private function calculateNextDueDate($parentTask, $lastInstance)
    // {
    //     $today = now()->startOfDay();

    //     // Parse the parent's due date
    //     $parentDueDate = Carbon::parse($parentTask->due_date);

    //     // If no instance exists yet
    //     if (!$lastInstance) {
    //         // If parent due date is in the future, use it
    //         if ($parentDueDate >= $today) {
    //             return $parentDueDate;
    //         }

    //         // If parent due date is in the past, calculate next occurrence
    //         return $this->getNextRecurringDate($parentDueDate, $parentTask->recurring_type);
    //     }

    //     // Get the last instance's due date
    //     $lastDueDate = Carbon::parse($lastInstance->due_date);

    //     // Calculate next due date based on recurring type
    //     $nextDueDate = $this->getNextRecurringDate($lastDueDate, $parentTask->recurring_type);

    //     return $nextDueDate;
    // }

    // private function getNextRecurringDate($fromDate, $recurringType)
    // {
    //     $today = now()->startOfDay();
    //     $nextDate = Carbon::parse($fromDate);

    //     // Keep adding until we get a future date
    //     while ($nextDate < $today) {
    //         switch ($recurringType) {
    //             case 'daily':
    //                 $nextDate = $nextDate->copy()->addDay();
    //                 break;

    //             case 'weekly':
    //                 $nextDate = $nextDate->copy()->addWeek();
    //                 break;

    //             case 'monthly':
    //                 $nextDate = $nextDate->copy()->addMonth();
    //                 break;

    //             default:
    //                 return null;
    //         }
    //     }

    //     return $nextDate->startOfDay();
    // }

    // private function createRecurringTaskInstance($parentTask, $dueDate, $creationDate)
    // {
    //     try {
    //         // FINAL CHECK - Verify no duplicate exists (race condition prevention)
    //         $existingTask = Task::where('parent_task_id', $parentTask->id)
    //             ->whereDate('due_date', $dueDate)
    //             ->first();

    //         if ($existingTask) {
    //             \Log::warning("Duplicate prevention: Task already exists", [
    //                 'parent_id' => $parentTask->id,
    //                 'due_date' => $dueDate->format('Y-m-d'),
    //                 'existing_task_id' => $existingTask->id
    //             ]);
    //             return null;
    //         }

    //         $task = Task::create([
    //             'task_name' => $parentTask->task_name,
    //             'priority' => $parentTask->priority,
    //             'due_date' => $dueDate->format('Y-m-d H:i:s'),
    //             'due_time' => $parentTask->due_time,
    //             'notes' => $parentTask->notes,
    //             'department_id' => $parentTask->department_id,
    //             'assigned_staff_id' => $parentTask->assigned_staff_id,
    //             'assigned_by' => $parentTask->assigned_by,
    //             'branch_id' => $parentTask->branch_id,
    //             'status' => 'todo',
    //             'is_recurring' => false,
    //             'recurring_type' => $parentTask->recurring_type,
    //             'is_recurring_instance' => true,
    //             'parent_task_id' => $parentTask->id,
    //             'created_at' => $creationDate,
    //             'updated_at' => $creationDate,
    //         ]);

    //         // Format date for notification
    //         $dueDateFormat = \Carbon\Carbon::parse($dueDate)->format('d M Y');

    //         // Get priority text without emojis
    //         $priorityText = '';
    //         switch($parentTask->priority) {
    //             case 'high':
    //                 $priorityText = '[HIGH PRIORITY]';
    //                 break;
    //             case 'medium':
    //                 $priorityText = '[MEDIUM PRIORITY]';
    //                 break;
    //             case 'low':
    //                 $priorityText = '[LOW PRIORITY]';
    //                 break;
    //         }

    //         // Get recurring type text
    //         $recurringText = '';
    //         switch($parentTask->recurring_type) {
    //             case 'daily':
    //                 $recurringText = 'daily';
    //                 break;
    //             case 'weekly':
    //                 $recurringText = 'weekly';
    //                 break;
    //             case 'monthly':
    //                 $recurringText = 'monthly';
    //                 break;
    //         }

    //         // Create notification message without emojis
    //         $message = $priorityText . " Task Assigned: \"{$parentTask->task_name}\"\n"
    //                 . "Due Date: {$dueDateFormat}\n"
    //                 . "Due Time: " . ($parentTask->due_time ?? 'Not specified') . "\n"
    //                 . "Recurring: {$recurringText} (Recurring Instance)\n"
    //                 . "Please complete this task on time.";

    //         // Send notification to assigned staff
    //         if ($task->assigned_staff_id) {
    //             $this->sendNotification(
    //                 $task->branch_id,
    //                 $task->assigned_staff_id,
    //                 'Staff App',
    //                 "New Task Assigned: {$parentTask->task_name}",
    //                 $message,
    //                 $task->assigned_staff_id
    //             );
    //         }

    //         return $task;
    //     } catch (\Exception $e) {
    //         \Log::error("Failed to create recurring task instance", [
    //             'parent_task_id' => $parentTask->id,
    //             'error' => $e->getMessage()
    //         ]);
    //         throw $e;
    //     }
    // }

    public function recurringTaskCreate()
    {
        try {
            $today = now()->startOfDay();

            // Get all parent recurring tasks
            $recurringTasks = Task::where('is_recurring', true)
                ->whereNull('parent_task_id')
                ->get();

            if ($recurringTasks->isEmpty()) {
                return "No recurring tasks to process";
            }

            $tasksCreated = 0;
            $tasksSkipped = 0;

            // foreach ($recurringTasks as $parentTask) {
            //     // Get the last created instance (by created_at)
            //     $lastInstance = Task::where('parent_task_id', $parentTask->id)
            //         ->orderBy('created_at', 'desc')
            //         ->first();

            //     // Calculate the next due date
            //     $nextDueDate = $this->calculateNextDueDate($parentTask, $lastInstance);

            //     if (!$nextDueDate) {
            //         continue;
            //     }

            //     // Calculate creation date (6 days before due date)
            //     $creationDate = $nextDueDate->copy()->subDays(6);

            //     // Check if today is on or after the creation date
            //     if ($today->greaterThanOrEqualTo($creationDate)) {
            //         // Check if task for this due date already exists
            //         $existingTask = Task::where('parent_task_id', $parentTask->id)
            //             ->whereDate('due_date', $nextDueDate)
            //             ->first();

            //         if (!$existingTask) {
            //             $this->createRecurringTaskInstance($parentTask, $nextDueDate, $creationDate);
            //             $tasksCreated++;
            //             \Log::info("Recurring task created", [
            //                 'parent_id' => $parentTask->id,
            //                 'due_date' => $nextDueDate->format('Y-m-d')
            //             ]);
            //         } else {
            //             $tasksSkipped++;
            //             \Log::info("Task already exists, skipping", [
            //                 'parent_id' => $parentTask->id,
            //                 'due_date' => $nextDueDate->format('Y-m-d'),
            //                 'existing_task_id' => $existingTask->id
            //             ]);
            //         }
            //     }
            // }

        foreach ($recurringTasks as $parentTask) {
                $endDate = Carbon::parse($parentTask->due_date)->startOfDay(); // final boundary
 
                // What was the last instance created?
                $lastInstance = Task::where('parent_task_id', $parentTask->id)
                    ->orderBy('due_date', 'desc')
                    ->first();
 
                if ($lastInstance) {
                    // Next instance is one interval after the last one
                    $nextDueDate = $this->addInterval(
                        Carbon::parse($lastInstance->due_date)->startOfDay(),
                        $parentTask->recurring_type
                    );
                } else {
                    // First instance = today (created on its own due date)
                    $nextDueDate = $today->copy();
                }
 
                if (!$nextDueDate) continue;
 
                // Create every instance from nextDueDate up to today,
                // but never beyond the parent's end date
                while ($nextDueDate <= $today && $nextDueDate <= $endDate) {
 
                    $exists = Task::where('parent_task_id', $parentTask->id)
                        ->whereDate('due_date', $nextDueDate)
                        ->exists();
 
                    if (!$exists) {
                        $this->createRecurringTaskInstance($parentTask, $nextDueDate, $nextDueDate);
                        $tasksCreated++;
                    } else {
                        $tasksSkipped++;
                    }
 
                    $nextDueDate = $this->addInterval($nextDueDate, $parentTask->recurring_type);
                    if (!$nextDueDate) break;
                }
            }
            return "Recurring tasks processed: {$tasksCreated} created, {$tasksSkipped} skipped";

        } catch (\Exception $e) {
            \Log::error("Recurring Task Cron Error: " . $e->getMessage());
            return "Error occurred: " . $e->getMessage();
        }
    }

    private function calculateNextDueDate($parentTask, $lastInstance)
    {
        $today = now()->startOfDay();

        // Parse the parent's due date
        $parentDueDate = Carbon::parse($parentTask->due_date)->startOfDay();

        // If no instance exists yet
        if (!$lastInstance) {
            // If parent due date is in the future, use it
            if ($parentDueDate >= $today) {
                return $parentDueDate;
            }

            // If parent due date is in the past, calculate next occurrence
            return $this->getNextRecurringDate($parentDueDate, $parentTask->recurring_type);
        }

        // Get the last instance's creation date
        $lastCreationDate = Carbon::parse($lastInstance->created_at)->startOfDay();

        // Calculate next due date based on recurring type from the last creation date
        // This ensures consistent spacing between task creations
        $nextDueDate = $this->getNextRecurringDateFromCreation($lastCreationDate, $parentTask->recurring_type, $parentTask);

        return $nextDueDate;
    }

    private function getNextRecurringDateFromCreation($lastCreationDate, $recurringType, $parentTask)
    {
        $today = now()->startOfDay();
        $nextDate = Carbon::parse($lastCreationDate)->startOfDay();

        // Calculate the next creation date based on recurring type
        while ($nextDate <= $today) {
            switch ($recurringType) {
                case 'daily':
                    $nextDate = $nextDate->copy()->addDay();
                    break;

                case 'weekly':
                    $nextDate = $nextDate->copy()->addWeek();
                    break;

                case 'monthly':
                    $nextDate = $nextDate->copy()->addMonth();
                    break;

                default:
                    return null;
            }
        }

        // The due date is creation date + 6 days
        $nextDueDate = $nextDate->copy()->addDays(6);

        return $nextDueDate;
    }

    private function getNextRecurringDate($fromDate, $recurringType)
    {
        $today = now()->startOfDay();
        $nextDate = Carbon::parse($fromDate)->startOfDay();

        // If the fromDate is in the future, return it
        if ($nextDate >= $today) {
            return $nextDate;
        }

        // Keep adding until we get a future date
        while ($nextDate < $today) {
            switch ($recurringType) {
                case 'daily':
                    $nextDate = $nextDate->copy()->addDay();
                    break;

                case 'weekly':
                    $nextDate = $nextDate->copy()->addWeek();
                    break;

                case 'monthly':
                    $nextDate = $nextDate->copy()->addMonth();
                    break;

                default:
                    return null;
            }
        }

        return $nextDate->startOfDay();
    }

    // private function createRecurringTaskInstance($parentTask, $dueDate, $creationDate)
    // {
    //     try {
    //         // FINAL CHECK - Verify no duplicate exists
    //         $existingTask = Task::where('parent_task_id', $parentTask->id)
    //             ->whereDate('due_date', $dueDate)
    //             ->first();

    //         if ($existingTask) {
    //             \Log::warning("Duplicate prevention: Task already exists", [
    //                 'parent_id' => $parentTask->id,
    //                 'due_date' => $dueDate->format('Y-m-d'),
    //                 'existing_task_id' => $existingTask->id
    //             ]);
    //             return null;
    //         }

    //         $task = Task::create([
    //             'task_name' => $parentTask->task_name,
    //             'priority' => $parentTask->priority,
    //             'due_date' => $dueDate->format('Y-m-d H:i:s'),
    //             'due_time' => $parentTask->due_time,
    //             'notes' => $parentTask->notes,
    //             'department_id' => $parentTask->department_id,
    //             'assigned_staff_id' => $parentTask->assigned_staff_id,
    //             'assigned_by' => $parentTask->assigned_by,
    //             'branch_id' => $parentTask->branch_id,
    //             'status' => 'todo',
    //             'is_recurring' => false,
    //             'recurring_type' => $parentTask->recurring_type,
    //             'is_recurring_instance' => true,
    //             'parent_task_id' => $parentTask->id,
    //             'created_at' => $creationDate,
    //             'updated_at' => $creationDate,
    //         ]);

    //         // Format date for notification
    //         $dueDateFormat = \Carbon\Carbon::parse($dueDate)->format('d M Y');

    //         // Get priority text
    //         $priorityText = '';
    //         switch($parentTask->priority) {
    //             case 'high':
    //                 $priorityText = '[HIGH PRIORITY]';
    //                 break;
    //             case 'medium':
    //                 $priorityText = '[MEDIUM PRIORITY]';
    //                 break;
    //             case 'low':
    //                 $priorityText = '[LOW PRIORITY]';
    //                 break;
    //         }

    //         // Get recurring type text
    //         $recurringText = '';
    //         switch($parentTask->recurring_type) {
    //             case 'daily':
    //                 $recurringText = 'daily';
    //                 break;
    //             case 'weekly':
    //                 $recurringText = 'weekly';
    //                 break;
    //             case 'monthly':
    //                 $recurringText = 'monthly';
    //                 break;
    //         }

    //         // Create notification message
    //         $message = $priorityText . " Task Assigned: \"{$parentTask->task_name}\"\n"
    //                 . "Due Date: {$dueDateFormat}\n"
    //                 . "Due Time: " . ($parentTask->due_time ?? 'Not specified') . "\n"
    //                 . "Recurring: {$recurringText} (Recurring Instance)\n"
    //                 . "Please complete this task on time.";

    //         // Send notification to assigned staff
    //         if ($task->assigned_staff_id) {
    //             $this->sendNotification(
    //                 $task->branch_id,
    //                 $task->assigned_staff_id,
    //                 'Staff App',
    //                 "New Task Assigned: {$parentTask->task_name}",
    //                 $message,
    //                 $task->assigned_staff_id
    //             );
    //         }

    //         return $task;
    //     } catch (\Exception $e) {
    //         \Log::error("Failed to create recurring task instance", [
    //             'parent_task_id' => $parentTask->id,
    //             'error' => $e->getMessage()
    //         ]);
    //         throw $e;
    //     }
    // }

private function createRecurringTaskInstance($parentTask, $dueDate, $creationDate)
    {
        try {
            // FINAL CHECK - Verify no duplicate exists
            $existingTask = Task::where('parent_task_id', $parentTask->id)
                ->whereDate('due_date', $dueDate)
                ->first();
 
            if ($existingTask) {
                \Log::warning("Duplicate prevention: Task already exists", [
                    'parent_id' => $parentTask->id,
                    'due_date' => $dueDate->format('Y-m-d'),
                    'existing_task_id' => $existingTask->id
                ]);
                return null;
            }
 
            $task = Task::create([
                'task_name' => $parentTask->task_name,
                'priority' => $parentTask->priority,
                'due_date' => $dueDate->format('Y-m-d H:i:s'),
                'due_time' => $parentTask->due_time,
                'notes' => $parentTask->notes,
                'department_id' => $parentTask->department_id,
                'assigned_staff_id' => $parentTask->assigned_staff_id,
                'assigned_by' => $parentTask->assigned_by,
                'branch_id' => $parentTask->branch_id,
                'status' => 'todo',
                'is_recurring' => false,
                'recurring_type' => $parentTask->recurring_type,
                'is_recurring_instance' => true,
                'parent_task_id' => $parentTask->id,
                'created_at' => $creationDate,
                'updated_at' => $creationDate,
            ]);
 
            // ==========================================
            // Replicate ONLY the database records (not physical files)
            // ==========================================
            $parentDocuments = TaskDocument::where('task_id', $parentTask->id)->get();
 
            if ($parentDocuments->isNotEmpty()) {
                foreach ($parentDocuments as $parentDoc) {
                    // Create a new document record pointing to the SAME file
                    TaskDocument::create([
                        'task_id' => $task->id,
                        'document_name' => $parentDoc->document_name,
                        'document_path' => $parentDoc->document_path, // SAME path, no copy
                        'document_type' => $parentDoc->document_type,
                        'file_size' => $parentDoc->file_size,
                        'uploaded_by' => $parentDoc->uploaded_by,
                        'upload_type' => 'created' // Track that this came from recurring
                    ]);
                }
            }
 
            // Format date for notification
            $dueDateFormat = \Carbon\Carbon::parse($dueDate)->format('d M Y');
 
            // Get priority text
            $priorityText = '';
            switch($parentTask->priority) {
                case 'high':
                    $priorityText = '[HIGH PRIORITY]';
                    break;
                case 'medium':
                    $priorityText = '[MEDIUM PRIORITY]';
                    break;
                case 'low':
                    $priorityText = '[LOW PRIORITY]';
                    break;
            }
 
            // Get recurring type text
            $recurringText = '';
            switch($parentTask->recurring_type) {
                case 'daily':
                    $recurringText = 'daily';
                    break;
                case 'weekly':
                    $recurringText = 'weekly';
                    break;
                case 'monthly':
                    $recurringText = 'monthly';
                    break;
            }
 
            // Create notification message
            $message = $priorityText . " Task Assigned: \"{$parentTask->task_name}\"\n"
                    . "Due Date: {$dueDateFormat}\n"
                    . "Due Time: " . ($parentTask->due_time ?? 'Not specified') . "\n"
                    . "Recurring: {$recurringText} (Recurring Instance)\n"
                    . "Please complete this task on time.";
 
            // Send notification to assigned staff
            if ($task->assigned_staff_id) {
                $this->sendNotification(
                    $task->branch_id,
                    $task->assigned_staff_id,
                    'Staff App',
                    "New Task Assigned: {$parentTask->task_name}",
                    $message,
                    $task->assigned_staff_id
                );
            }
 
            return $task;
        } catch (\Exception $e) {
            \Log::error("Failed to create recurring task instance", [
                'parent_task_id' => $parentTask->id,
                'error' => $e->getMessage()
            ]);
            throw $e;
        }
    }
    
      private function addInterval(Carbon $date, $type)
    {
        return match($type) {
            'daily'   => $date->copy()->addDay(),
            'weekly'  => $date->copy()->addWeek(),
            'monthly' => $date->copy()->addMonth(),
            'yearly'  => $date->copy()->addYear(),
            default   => null,
        };
    }
    
}
