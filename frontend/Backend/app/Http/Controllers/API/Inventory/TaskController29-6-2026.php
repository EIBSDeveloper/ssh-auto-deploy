<?php

namespace App\Http\Controllers\API\Inventory;

use App\Http\Controllers\Controller;
use Illuminate\Support\Facades\Validator;
use Illuminate\Http\Request;
use App\Models\Task;
use App\Models\Department;
use App\Models\Staff;
use Illuminate\Support\Facades\DB;
use Carbon\Carbon;
use App\Traits\NotifiableTrait;

class TaskController extends Controller
{
    use NotifiableTrait;
    // Get tasks for Kanban board (Web Admin)
    public function getKanbanTasks(Request $request)
    {
        $user = $request->user();
        $branchId = $user->branch_id;

        $query = Task::with(['assignedStaff', 'department', 'assignedByStaff'])
            ->where('branch_id', $branchId)->orderBy('created_at', 'desc');

        // Filter by department
        if ($request->filled('department_id')) {
            $query->where('department_id', $request->department_id);
        }

        // Filter by staff
        if ($request->filled('staff_id')) {
            $query->where('assigned_staff_id', $request->staff_id);
        }

        // Get all tasks and organize by status
        $tasks = $query->get();

        // Check and update overdue status
        foreach ($tasks as $task) {
            if ($task->isOverdue() && $task->status !== Task::STATUS_OVERDUE) {
                $task->update(['status' => Task::STATUS_OVERDUE]);
            }
        }

        $kanbanTasks = [
            'todo' => $tasks->where('status', Task::STATUS_TODO)->values(),
            'in_progress' => $tasks->where('status', Task::STATUS_IN_PROGRESS)->values(),
            'overdue' => $tasks->where('status', Task::STATUS_OVERDUE)->values(),
            'completed' => $tasks->where('status', Task::STATUS_COMPLETED)->values(),
            'verified' => $tasks->where('status', Task::STATUS_VERIFIED)->values(),
        ];

        return response()->json([
            'status' => 200,
            'message' => 'Kanban tasks retrieved successfully',
            'data' => $kanbanTasks
        ]);
    }
    // app/Http/Controllers/API/TaskController.php - Add this method

    public function getKanbanColumnTasks(Request $request)
    {
        $user = $request->user();
        $branchId = $user->branch_id;

        $validator = Validator::make($request->all(), [
            'status' => 'required|in:todo,in_progress,overdue,completed,verified',
            'page' => 'integer|min:1',
            'per_page' => 'integer|min:1|max:100'
        ]);

        if ($validator->fails()) {
            return response()->json([
                'status' => 422,
                'errors' => $validator->errors()
            ], 422);
        }

        $status = $request->status;
        $page = $request->page ?? 1;
        $perPage = $request->per_page ?? 20;

        $query = Task::with(['assignedStaff', 'department', 'assignedByStaff'])
            ->where('branch_id', $branchId)
            ->where('status', $status)
            ->orderBy('due_date', 'asc')
            ->orderBy('priority', 'desc');

        // Apply filters
        if ($request->filled('department_id')) {
            $query->where('department_id', $request->department_id);
        }

        if ($request->filled('staff_id')) {
            $query->where('assigned_staff_id', $request->staff_id);
        }

        if ($request->filled('search')) {
            $search = $request->search;
            $query->where(function($q) use ($search) {
                $q->where('task_name', 'like', "%{$search}%")
                ->orWhere('notes', 'like', "%{$search}%");
            });
        }

        // Update overdue status for todo and in_progress tasks
        if (in_array($status, ['todo', 'in_progress'])) {
            $overdueTasks = $query->whereDate('due_date', '<', now()->toDateString())->get();
            foreach ($overdueTasks as $task) {
                if ($task->status !== Task::STATUS_OVERDUE) {
                    $task->update(['status' => Task::STATUS_OVERDUE]);
                }
            }
            // Re-query with correct status
            $query = Task::with(['assignedStaff', 'department', 'assignedByStaff'])
                ->where('branch_id', $branchId)
                ->where('status', $status);

            if ($request->filled('department_id')) {
                $query->where('department_id', $request->department_id);
            }
            if ($request->filled('staff_id')) {
                $query->where('assigned_staff_id', $request->staff_id);
            }
            if ($request->filled('search')) {
                $search = $request->search;
                $query->where(function($q) use ($search) {
                    $q->where('task_name', 'like', "%{$search}%")
                    ->orWhere('notes', 'like', "%{$search}%");
                });
            }
        }

        $tasks = $query->paginate($perPage, ['*'], 'page', $page);

        return response()->json([
            'status' => 200,
            'message' => 'Tasks retrieved successfully',
            'data' => $tasks->items(),
            'current_page' => $tasks->currentPage(),
            'last_page' => $tasks->lastPage(),
            'per_page' => $tasks->perPage(),
            'total' => $tasks->total()
        ]);
    }


    // Admin/Manager verifies task
    public function verifyTask(Request $request, $id)
    {
        $admin = $request->user();

        // Check if user has admin/manager role
        // if (!in_array($admin->role, ['admin', 'manager'])) {
        //     return response()->json([
        //         'status' => 403,
        //         'message' => 'Unauthorized. Only admin or manager can verify tasks'
        //     ], 403);
        // }

        $validator = Validator::make($request->all(), [
            'verification_notes' => 'nullable|string|max:500'
        ]);

        if ($validator->fails()) {
            return response()->json([
                'status' => 422,
                'errors' => $validator->errors()
            ], 422);
        }

        $task = Task::where('id', $id)
            ->where('branch_id', $admin->branch_id)
            ->first();

        if (!$task) {
            return response()->json([
                'status' => 404,
                'message' => 'Task not found'
            ], 404);
        }

        if ($task->status !== Task::STATUS_COMPLETED) {
            return response()->json([
                'status' => 400,
                'message' => 'Only completed tasks can be verified'
            ], 400);
        }

        $task->markAsVerified($admin->id, $request->verification_notes);

        return response()->json([
            'status' => 200,
            'message' => 'Task verified successfully',
            'data' => $task
        ]);
    }

    // Create new task (Web Admin)
    public function createTask(Request $request)
    {
        $admin = $request->user();

        $validator = Validator::make($request->all(), [
            'task_name' => 'required|string|max:255',
            'priority' => 'required|in:low,medium,high',
            'due_date' => 'required|date|after_or_equal:today',
            'due_time' => 'nullable',
            'notes' => 'nullable|string',
            'department_id' => 'required|exists:departments,id',
            'assigned_staff_id' => 'required|exists:staffs,id',
            'is_recurring' => 'boolean',
            'recurring_type' => 'nullable|in:daily,weekly,monthly'
        ]);

        if ($validator->fails()) {
            return response()->json([
                'status' => 422,
                'errors' => $validator->errors()
            ], 422);
        }

        // Verify staff belongs to selected department
        $staff = Staff::find($request->assigned_staff_id);
        if ($staff->department_id != $request->department_id) {
            return response()->json([
                'status' => 422,
                'message' => 'Selected staff does not belong to the selected department'
            ], 422);
        }

        $task = Task::create([
            'task_name' => $request->task_name,
            'priority' => $request->priority,
            'due_date' => $request->due_date,
            'is_recurring' => $request->is_recurring ?? false,
            'recurring_type' => $request->recurring_type,
            'due_time' => $request->due_time
                ? Carbon::parse($request->due_time)->format('H:i:s')
                : null,
            'notes' => $request->notes,
            'department_id' => $request->department_id,
            'assigned_staff_id' => $request->assigned_staff_id,
            'assigned_by' => $admin->id,
            'branch_id' => $admin->branch_id,
            'status' => Task::STATUS_TODO
        ]);

        // Send notification to assigned staff (without emojis)
        $dueDateFormat = Carbon::parse($task->due_date)->format('d M Y');

        // Get priority text without emojis
        $priorityText = '';
        switch($task->priority) {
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

        // Build notification message without emojis
        $message = $priorityText . " Task Assigned\n\n"
                . "Task: {$task->task_name}\n"
                . "Due Date: {$dueDateFormat}\n";

        if ($task->due_time) {
            $message .= "Due Time: " . Carbon::parse($task->due_time)->format('h:i A') . "\n";
        }

        // Add recurring info if applicable
        if ($task->is_recurring && $task->recurring_type) {
            $recurringText = ucfirst($task->recurring_type);
            $message .= "Recurring: {$recurringText}\n";
        }

        if ($task->notes) {
            $message .= "\nNotes: {$task->notes}\n";
        }

        $message .= "\nPlease complete this task before the due date.";

        // Send notification to assigned staff
        $this->sendNotification(
            $task->branch_id,
            $task->assigned_staff_id,
            'Staff App',
            "New Task Assigned: {$task->task_name}",
            $message,
            $task->assigned_staff_id
        );

        $task->load(['assignedStaff', 'department', 'assignedByStaff']);

        return response()->json([
            'status' => 201,
            'message' => 'Task created successfully',
            'data' => $task
        ], 201);
    }

    // Get departments with staff for dropdown
    public function getDepartmentsWithStaff(Request $request)
    {
        $user = $request->user();

        $departments = Department::with(['staff' => function ($query) {
                $query->where('status', 'active')
                    ->select('id', 'staff_name', 'department_id', 'branch_ids');
            }])
            ->whereHas('staff', function ($q) use ($user) {
                $q->where('branch_ids', $user->branch_id);
            })
            ->get();

        return response()->json([
            'status' => 200,
            'message' => 'Departments and staff retrieved successfully',
            'data' => $departments
        ]);
    }

    // Update task status (for Kanban drag and drop)
    public function updateTaskStatus(Request $request, $id)
    {
        $admin = $request->user();

        $validator = Validator::make($request->all(), [
            'status' => 'required|in:todo,in_progress,overdue,completed,verified'
        ]);

        if ($validator->fails()) {
            return response()->json([
                'status' => 422,
                'errors' => $validator->errors()
            ], 422);
        }

        $task = Task::where('id', $id)
            ->where('branch_id', $admin->branch_id)
            ->first();

        if (!$task) {
            return response()->json([
                'status' => 404,
                'message' => 'Task not found'
            ], 404);
        }

        // Validate status transition
        $allowedTransitions = [
            Task::STATUS_TODO => [Task::STATUS_IN_PROGRESS],
            Task::STATUS_IN_PROGRESS => [Task::STATUS_COMPLETED, Task::STATUS_TODO],
            Task::STATUS_COMPLETED => [Task::STATUS_VERIFIED, Task::STATUS_IN_PROGRESS],
            Task::STATUS_VERIFIED => [],
            Task::STATUS_OVERDUE => [Task::STATUS_IN_PROGRESS]
        ];

        if (!in_array($request->status, $allowedTransitions[$task->status] ?? [])) {
            return response()->json([
                'status' => 400,
                'message' => 'Invalid status transition'
            ], 400);
        }

        $task->update(['status' => $request->status]);

        // Update timestamps based on status
        if ($request->status === Task::STATUS_IN_PROGRESS && !$task->started_at) {
            $task->update(['started_at' => now()]);
        } elseif ($request->status === Task::STATUS_COMPLETED && !$task->completed_at) {
            $task->update(['completed_at' => now()]);
        } elseif ($request->status === Task::STATUS_VERIFIED && !$task->verified_at) {
            $task->update(['verified_at' => now(), 'verified_by' => $admin->id]);
        }

        return response()->json([
            'status' => 200,
            'message' => 'Task status updated successfully',
            'data' => $task
        ]);
    }

    // Get task statistics for dashboard
    public function getTaskStats(Request $request)
    {
        $user = $request->user();

        $stats = [
            'total' => Task::where('branch_id', $user->branch_id)->count(),
            'todo' => Task::where('branch_id', $user->branch_id)->where('status', Task::STATUS_TODO)->count(),
            'in_progress' => Task::where('branch_id', $user->branch_id)->where('status', Task::STATUS_IN_PROGRESS)->count(),
            'overdue' => Task::where('branch_id', $user->branch_id)->where('status', Task::STATUS_OVERDUE)->count(),
            'completed' => Task::where('branch_id', $user->branch_id)->where('status', Task::STATUS_COMPLETED)->count(),
            'verified' => Task::where('branch_id', $user->branch_id)->where('status', Task::STATUS_VERIFIED)->count(),
        ];

        // Tasks by priority
        $stats['by_priority'] = [
            'low' => Task::where('branch_id', $user->branch_id)->where('priority', Task::PRIORITY_LOW)->count(),
            'medium' => Task::where('branch_id', $user->branch_id)->where('priority', Task::PRIORITY_MEDIUM)->count(),
            'high' => Task::where('branch_id', $user->branch_id)->where('priority', Task::PRIORITY_HIGH)->count(),
        ];

        // Tasks by department
        $stats['by_department'] = Department::withCount(['tasks' => function($query) {
                $query->where('status', '!=', Task::STATUS_VERIFIED);
            }])
             ->whereHas('tasks', function ($q) use ($user) {
                $q->where('branch_id', $user->branch_id);
            })
            ->get()
            ->map(fn($dept) => [
                'name' => $dept->name,
                'count' => $dept->tasks_count
            ]);

        return response()->json([
            'status' => 200,
            'message' => 'Task statistics retrieved successfully',
            'data' => $stats
        ]);
    }

    public function getTaskMarketingStats(Request $request)
    {
        $user = $request->user();
        $departmentId = $request->input('department_id');

        // Base query with branch filter
        $baseQuery = Task::where('branch_id', $user->branch_id);

        // Apply department filter if provided
        if ($departmentId) {
            $baseQuery->where('department_id', $departmentId);
        }

        $stats = [
            'total' => (clone $baseQuery)->count(),
            'todo' => (clone $baseQuery)->where('status', Task::STATUS_TODO)->count(),
            'in_progress' => (clone $baseQuery)->where('status', Task::STATUS_IN_PROGRESS)->count(),
            'overdue' => (clone $baseQuery)->where('status', Task::STATUS_OVERDUE)->count(),
            'completed' => (clone $baseQuery)->where('status', Task::STATUS_COMPLETED)->count(),
            'verified' => (clone $baseQuery)->where('status', Task::STATUS_VERIFIED)->count(),
        ];

        // Tasks by priority
        $stats['by_priority'] = [
            'low' => (clone $baseQuery)->where('priority', Task::PRIORITY_LOW)->count(),
            'medium' => (clone $baseQuery)->where('priority', Task::PRIORITY_MEDIUM)->count(),
            'high' => (clone $baseQuery)->where('priority', Task::PRIORITY_HIGH)->count(),
        ];

        // Tasks by department (only if no department filter is applied)
        if (!$departmentId) {
            $stats['by_department'] = Department::withCount(['tasks' => function($query) use ($user) {
                    $query->where('branch_id', $user->branch_id)
                        ->where('status', '!=', Task::STATUS_VERIFIED);
                }])
                ->whereHas('tasks', function ($q) use ($user) {
                    $q->where('branch_id', $user->branch_id);
                })
                ->get()
                ->map(fn($dept) => [
                    'name' => $dept->name,
                    'count' => $dept->tasks_count
                ]);
        } else {
            // If department filter is applied, only show that department
            $department = Department::withCount(['tasks' => function($query) use ($user, $departmentId) {
                    $query->where('branch_id', $user->branch_id)
                        ->where('department_id', $departmentId)
                        ->where('status', '!=', Task::STATUS_VERIFIED);
                }])
                ->where('id', $departmentId)
                ->first();

            $stats['by_department'] = $department ? [
                [
                    'name' => $department->name,
                    'count' => $department->tasks_count
                ]
            ] : [];
        }

        return response()->json([
            'status' => 200,
            'message' => 'Task statistics retrieved successfully',
            'data' => $stats
        ]);
    }

    // In TaskController.php - Add update method

    public function updateTask(Request $request, $id)
    {
        $admin = $request->user();

        // if (!in_array($admin->role, ['admin', 'manager'])) {
        //     return response()->json([
        //         'status' => 403,
        //         'message' => 'Unauthorized'
        //     ], 403);
        // }

        $task = Task::where('id', $id)
            ->where('branch_id', $admin->branch_id)
            ->first();

        if (!$task) {
            return response()->json([
                'status' => 404,
                'message' => 'Task not found'
            ], 404);
        }

        // Only allow editing of todo tasks
        if ($task->status !== Task::STATUS_TODO) {
            return response()->json([
                'status' => 400,
                'message' => 'Only tasks in To Do status can be edited'
            ], 400);
        }

        $validator = Validator::make($request->all(), [
            'task_name' => 'required|string|max:255',
            'priority' => 'required|in:low,medium,high',
            'due_date' => 'required|date',
            'due_time' => 'nullable',
            'notes' => 'nullable|string',
            'department_id' => 'required|exists:departments,id',
            'assigned_staff_id' => 'required|exists:staffs,id'
        ]);

        if ($validator->fails()) {
            return response()->json([
                'status' => 422,
                'errors' => $validator->errors()
            ], 422);
        }

        // Verify staff belongs to department
        $staff = Staff::find($request->assigned_staff_id);
        if ($staff->department_id != $request->department_id) {
            return response()->json([
                'status' => 422,
                'message' => 'Selected staff does not belong to the selected department'
            ], 422);
        }

        $task->update([
            'task_name' => $request->task_name,
            'priority' => $request->priority,
            'due_date' => $request->due_date,
            'due_time' => $request->due_time
            ? Carbon::parse($request->due_time)->format('H:i:s')
            : null,
            'notes' => $request->notes,
            'department_id' => $request->department_id,
            'assigned_staff_id' => $request->assigned_staff_id
        ]);

        return response()->json([
            'status' => 200,
            'message' => 'Task updated successfully',
            'data' => $task->load(['assignedStaff', 'department'])
        ]);
    }

    // Add delete method
    public function deleteTask(Request $request, $id)
    {
        $admin = $request->user();

        // if (!in_array($admin->role, ['admin', 'manager'])) {
        //     return response()->json([
        //         'status' => 403,
        //         'message' => 'Unauthorized'
        //     ], 403);
        // }

        $task = Task::where('id', $id)
            ->where('branch_id', $admin->branch_id)
            ->first();

        if (!$task) {
            return response()->json([
                'status' => 404,
                'message' => 'Task not found'
            ], 404);
        }

        // Only allow deletion of todo tasks
        if ($task->status !== Task::STATUS_TODO) {
            return response()->json([
                'status' => 400,
                'message' => 'Only tasks in To Do status can be deleted'
            ], 400);
        }

        $task->delete();

        return response()->json([
            'status' => 200,
            'message' => 'Task deleted successfully'
        ]);
    }

    // Add this method to your TaskController
    public function stopRecurring($id)
    {
        try {
            $task = Task::findOrFail($id);

            // Check if it's a recurring task
            if (!$task->is_recurring && !$task->is_recurring_instance) {
                return response()->json([
                    'status' => false,
                    'message' => 'This task is not a recurring task'
                ], 400);
            }
           if($task->is_recurring_instance == 1){
                $parentTask = Task::findOrFail($task->parent_task_id);
                // Check if parent is actually a recurring task
                if (!$parentTask->is_recurring) {
                    return response()->json([
                        'status' => false,
                        'message' => 'Parent task is not a recurring task'
                    ], 400);
                }

                $parentTask->is_recurring = false;
                $parentTask->save();
           }else{
            // Update the task to stop recurring
            $task->is_recurring = false;
            $task->save();
           }


            return response()->json([
                'status' => 200,
                'message' => 'Recurring task stopped successfully',
                'data' => $task
            ]);

        } catch (\Exception $e) {
            return response()->json([
                'status' => false,
                'message' => 'Failed to stop recurring task: ' . $e->getMessage()
            ], 500);
        }
    }


}
// ALTER TABLE `staff_reviews` ADD `kra_id` BIGINT NOT NULL AFTER `staff_id`;

// ALTER TABLE `tasks` ADD `is_recurring` INT NOT NULL DEFAULT '0' COMMENT '1-Recurring' AFTER `priority`, ADD `recurring_type` TINYTEXT NULL DEFAULT NULL COMMENT '\'daily\', \'weekly\', \'monthly\', \'custom\'' AFTER `is_recurring`;
// ALTER TABLE `tasks` ADD `is_recurring_instance` INT NOT NULL DEFAULT '0' AFTER `recurring_type`;
// ALTER TABLE tasks
// ADD COLUMN parent_task_id BIGINT UNSIGNED NULL;

// ALTER TABLE tasks
// ADD CONSTRAINT fk_tasks_parent_task
// FOREIGN KEY (parent_task_id)
// REFERENCES tasks(id)
// ON DELETE CASCADE;
