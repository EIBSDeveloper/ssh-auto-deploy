<?php

namespace App\Http\Controllers\API\Inventory;

use App\Http\Controllers\Controller;
use Illuminate\Support\Facades\Validator;
use Illuminate\Http\Request;
use App\Models\Task;
use App\Models\Department;
use App\Models\OnboardTask;
use App\Models\TaskChecklist;
use App\Models\Staff;
use Illuminate\Support\Facades\DB;
use Carbon\Carbon;
use App\Traits\NotifiableTrait;
use App\Models\TaskDocument;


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

        /**
     * Get tasks for list view with pagination
     */
    public function getTaskList(Request $request)
    {
        $user = $request->user();
        $branchId = $user->branch_id;
 
        $validator = Validator::make($request->all(), [
            'page' => 'integer|min:1',
            'per_page' => 'integer|min:1|max:100',
            'status' => 'nullable|in:todo,in_progress,overdue,completed,verified',
            'department_id' => 'nullable|exists:departments,id',
            'staff_id' => 'nullable|exists:staffs,id',
            'task_type' => 'nullable|in:onboard,regular',
            'date_from' => 'nullable|date',
            'date_to' => 'nullable|date',
            'search' => 'nullable|string'
        ]);
 
        if ($validator->fails()) {
            return response()->json([
                'status' => 422,
                'errors' => $validator->errors()
            ], 422);
        }
 
        $page = $request->page ?? 1;
        $perPage = $request->per_page ?? 25;
 
        // Build query with relationships
        $query = Task::with(['assignedStaff', 'department', 'assignedByStaff', 'documents'])
            ->where('branch_id', $branchId)
            ->orderBy('created_at', 'desc');
 
        // Apply filters
        if ($request->filled('status')) {
            $query->where('status', $request->status);
        }
 
        if ($request->filled('department_id')) {
            $query->where('department_id', $request->department_id);
        }
 
        if ($request->filled('staff_id')) {
            $query->where('assigned_staff_id', $request->staff_id);
        }
 
        if ($request->filled('task_type')) {
            if ($request->task_type === 'onboard') {
                $query->whereNotNull('onboard_task_id');
            } elseif ($request->task_type === 'regular') {
                $query->whereNull('onboard_task_id');
            }
        }
 
        if ($request->filled('date_from') && $request->filled('date_to')) {
            $query->whereBetween('due_date', [$request->date_from, $request->date_to]);
        } elseif ($request->filled('date_from')) {
            $query->whereDate('due_date', '>=', $request->date_from);
        } elseif ($request->filled('date_to')) {
            $query->whereDate('due_date', '<=', $request->date_to);
        }
 
        if ($request->filled('search')) {
            $search = $request->search;
            $query->where(function($q) use ($search) {
                $q->where('task_name', 'like', "%{$search}%")
                    ->orWhere('notes', 'like', "%{$search}%");
            });
        }
 
        // Get paginated results
        $tasks = $query->paginate($perPage, ['*'], 'page', $page);
 
        // Add full URLs to documents
        $tasks->getCollection()->transform(function ($task) {
            if ($task->documents) {
                $task->documents->transform(function ($doc) {
                    $doc->document_url = asset('storage/' . $doc->document_path);
                    return $doc;
                });
            }
            return $task;
        });
 
        return response()->json([
            'status' => 200,
            'message' => 'Tasks retrieved successfully',
            'data' => $tasks
        ]);
    }
    
    // public function getKanbanColumnTasks(Request $request)
    // {
    //     $user = $request->user();
    //     $branchId = $user->branch_id;
 
    //     $validator = Validator::make($request->all(), [
    //         'status' => 'required|in:todo,in_progress,overdue,completed,verified',
    //         'page' => 'integer|min:1',
    //         'per_page' => 'integer|min:1|max:100'
    //     ]);
 
    //     if ($validator->fails()) {
    //         return response()->json([
    //             'status' => 422,
    //             'errors' => $validator->errors()
    //         ], 422);
    //     }
 
    //     $status = $request->status;
    //     $page = $request->page ?? 1;
    //     $perPage = $request->per_page ?? 20;
 
    //     // Build base query
    //     $query = Task::with(['assignedStaff', 'department', 'assignedByStaff'])
    //         ->where('branch_id', $branchId)
    //         ->where('status', $status)
    //         ->orderBy('due_date', 'asc')
    //         ->orderBy('priority', 'desc');
 
    //     // Apply all filters first
    //     $this->applyFilters($query, $request);
 
    //     // Handle overdue updates for todo and in_progress
    //     if (in_array($status, ['todo', 'in_progress'])) {
    //         // Get tasks that are overdue and would be affected by date filters
    //         $overdueQuery = Task::where('branch_id', $branchId)
    //             ->where('status', $status)
    //             ->whereDate('due_date', '<', now()->toDateString());
 
    //         // Apply same filters to overdue check
    //         $this->applyFilters($overdueQuery, $request);
 
    //         $overdueTasks = $overdueQuery->get();
 
    //         foreach ($overdueTasks as $task) {
    //             if ($task->status !== Task::STATUS_OVERDUE) {
    //                 $task->update(['status' => Task::STATUS_OVERDUE]);
    //             }
    //         }
 
    //         // Rebuild query for the current status (todo/in_progress)
    //         // This will exclude tasks that were just moved to overdue
    //         $query = Task::with(['assignedStaff', 'department', 'assignedByStaff'])
    //             ->where('branch_id', $branchId)
    //             ->where('status', $status)
    //             ->orderBy('due_date', 'asc')
    //             ->orderBy('priority', 'desc');
 
    //         // Re-apply all filters
    //         $this->applyFilters($query, $request);
    //     }
 
    //     // Get paginated results
    //     $tasks = $query->paginate($perPage, ['*'], 'page', $page);
 
    //     return response()->json([
    //         'status' => 200,
    //         'message' => 'Tasks retrieved successfully',
    //         'data' => $tasks->items(),
    //         'current_page' => $tasks->currentPage(),
    //         'last_page' => $tasks->lastPage(),
    //         'per_page' => $tasks->perPage(),
    //         'total' => $tasks->total()
    //     ]);
    // }
 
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
 
        // Build base query with documents relationship
        $query = Task::with(['assignedStaff', 'department', 'assignedByStaff', 'documents'])
            ->where('branch_id', $branchId)
            ->where('status', $status)
            ->orderBy('due_date', 'asc')
            ->orderBy('priority', 'desc');
 
        // Apply all filters first
        $this->applyFilters($query, $request);
 
        // Handle overdue updates for todo and in_progress
        if (in_array($status, ['todo', 'in_progress'])) {
            // Get tasks that are overdue and would be affected by date filters
            $overdueQuery = Task::where('branch_id', $branchId)
                ->where('status', $status)
                ->whereDate('due_date', '<', now()->toDateString());
 
            // Apply same filters to overdue check
            $this->applyFilters($overdueQuery, $request);
 
            $overdueTasks = $overdueQuery->get();
 
            foreach ($overdueTasks as $task) {
                if ($task->status !== Task::STATUS_OVERDUE) {
                    $task->update(['status' => Task::STATUS_OVERDUE]);
                }
            }
 
            // Rebuild query for the current status (todo/in_progress)
            // This will exclude tasks that were just moved to overdue
            $query = Task::with(['assignedStaff', 'department', 'assignedByStaff', 'documents'])
                ->where('branch_id', $branchId)
                ->where('status', $status)
                ->orderBy('due_date', 'asc')
                ->orderBy('priority', 'desc');
 
            // Re-apply all filters
            $this->applyFilters($query, $request);
        }
 
        // Get paginated results
        $tasks = $query->paginate($perPage, ['*'], 'page', $page);
 
        // Add full URLs to documents
        $tasks->getCollection()->transform(function ($task) {
            if ($task->documents) {
                $task->documents->transform(function ($doc) {
                    $doc->document_url = asset('storage/' . $doc->document_path);
                    return $doc;
                });
            }
            return $task;
        });
 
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
    
    // Helper method to apply filters
    private function applyFilters($query, $request)
    {
        // Apply department filter
        if ($request->filled('department_id')) {
            $query->where('department_id', $request->department_id);
        }
 
        // Apply staff filter
        if ($request->filled('staff_id')) {
            $query->where('assigned_staff_id', $request->staff_id);
        }
 
        // Apply event filter
        if ($request->filled('event_id')) {
            $query->where('id', $request->event_id);
        }
 
        // Apply task type filter
        if ($request->filled('task_type')) {
            if ($request->task_type === 'onboard') {
                $query->whereNotNull('onboard_task_id');
            } elseif ($request->task_type === 'regular') {
                $query->whereNull('onboard_task_id');
            }
        }
 
        // // Date range filter - FIXED VERSION
        // if ($request->filled('date_from') && $request->filled('date_to')) {
        //     // When both dates are provided, tasks must be within the range
        //     $query->where(function ($q) use ($request) {
        //         $q->whereDate('created_at', '>=', $request->date_from)
        //         ->whereDate('created_at', '<=', $request->date_to)
        //         ->orWhere(function ($subQ) use ($request) {
        //             $subQ->whereDate('due_date', '>=', $request->date_from)
        //                 ->whereDate('due_date', '<=', $request->date_to);
        //         });
        //     });
        // } elseif ($request->filled('date_from')) {
        //     // Only date_from provided
        //     $query->where(function ($q) use ($request) {
        //         $q->whereDate('created_at', '>=', $request->date_from)
        //         ->orWhereDate('due_date', '>=', $request->date_from);
        //     });
        // } elseif ($request->filled('date_to')) {
        //     // Only date_to provided
        //     $query->where(function ($q) use ($request) {
        //         $q->whereDate('created_at', '<=', $request->date_to)
        //         ->orWhereDate('due_date', '<=', $request->date_to);
        //     });
        // }
 
        // Date range filter - Only due_date
        if ($request->filled('date_from') && $request->filled('date_to')) {
            // When both dates are provided, tasks must be within the range
            $query->whereBetween('due_date', [$request->date_from, $request->date_to]);
        } elseif ($request->filled('date_from')) {
            // Only date_from provided
            $query->whereDate('due_date', '>=', $request->date_from);
        } elseif ($request->filled('date_to')) {
            // Only date_to provided
            $query->whereDate('due_date', '<=', $request->date_to);
        }
 
        // Apply search filter
        if ($request->filled('search')) {
            $search = $request->search;
            $query->where(function($q) use ($search) {
                $q->where('task_name', 'like', "%{$search}%")
                    ->orWhere('notes', 'like', "%{$search}%");
            });
        }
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


    // Get departments with staff for dropdown
    public function getDepartmentsWithStaff(Request $request)
    {
        $user = $request->user();
 
        $departments = Department::with([
            'staff' => function ($query) use ($user) {
                $query->where('status', 0)
                    ->whereRaw('FIND_IN_SET(?, branch_ids)', [$user->branch_id])
                    ->select('id', 'staff_name', 'department_id', 'branch_ids');
            }
        ])
        ->whereHas('staff', function ($q) use ($user) {
            $q->where('status', 0)
            ->whereRaw('FIND_IN_SET(?, branch_ids)', [$user->branch_id]);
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

    // public function updateTask(Request $request, $id)
    // {
    //     $admin = $request->user();

    //     // if (!in_array($admin->role, ['admin', 'manager'])) {
    //     //     return response()->json([
    //     //         'status' => 403,
    //     //         'message' => 'Unauthorized'
    //     //     ], 403);
    //     // }

    //     $task = Task::where('id', $id)
    //         ->where('branch_id', $admin->branch_id)
    //         ->first();

    //     if (!$task) {
    //         return response()->json([
    //             'status' => 404,
    //             'message' => 'Task not found'
    //         ], 404);
    //     }

    //     // Only allow editing of todo tasks
    //     if ($task->status !== Task::STATUS_TODO) {
    //         return response()->json([
    //             'status' => 400,
    //             'message' => 'Only tasks in To Do status can be edited'
    //         ], 400);
    //     }

    //     $validator = Validator::make($request->all(), [
    //         'task_name' => 'required|string|max:255',
    //         'priority' => 'required|in:low,medium,high',
    //         'due_date' => 'required|date',
    //         'due_time' => 'nullable',
    //         'notes' => 'nullable|string',
    //         'department_id' => 'required|exists:departments,id',
    //         'assigned_staff_id' => 'required|exists:staffs,id'
    //     ]);

    //     if ($validator->fails()) {
    //         return response()->json([
    //             'status' => 422,
    //             'errors' => $validator->errors()
    //         ], 422);
    //     }

    //     // Verify staff belongs to department
    //     $staff = Staff::find($request->assigned_staff_id);
    //     if ($staff->department_id != $request->department_id) {
    //         return response()->json([
    //             'status' => 422,
    //             'message' => 'Selected staff does not belong to the selected department'
    //         ], 422);
    //     }

    //     $task->update([
    //         'task_name' => $request->task_name,
    //         'priority' => $request->priority,
    //         'due_date' => $request->due_date,
    //         'due_time' => $request->due_time
    //         ? Carbon::parse($request->due_time)->format('H:i:s')
    //         : null,
    //         'notes' => $request->notes,
    //         'department_id' => $request->department_id,
    //         'assigned_staff_id' => $request->assigned_staff_id
    //     ]);

    //     return response()->json([
    //         'status' => 200,
    //         'message' => 'Task updated successfully',
    //         'data' => $task->load(['assignedStaff', 'department'])
    //     ]);
    // }

    // public function getKanbanColumnTasks(Request $request)
    // {
    //     $user = $request->user();
    //     $branchId = $user->branch_id;
 
    //     $validator = Validator::make($request->all(), [
    //         'status' => 'required|in:todo,in_progress,overdue,completed,verified',
    //         'page' => 'integer|min:1',
    //         'per_page' => 'integer|min:1|max:100'
    //     ]);
 
    //     if ($validator->fails()) {
    //         return response()->json([
    //             'status' => 422,
    //             'errors' => $validator->errors()
    //         ], 422);
    //     }
 
    //     $status = $request->status;
    //     $page = $request->page ?? 1;
    //     $perPage = $request->per_page ?? 20;
 
    //     // Build base query with documents relationship
    //     $query = Task::with(['assignedStaff', 'department', 'assignedByStaff', 'documents'])
    //         ->where('branch_id', $branchId)
    //         ->where('status', $status)
    //         ->orderBy('due_date', 'asc')
    //         ->orderBy('priority', 'desc');
 
    //     // Apply all filters first
    //     $this->applyFilters($query, $request);
 
    //     // Handle overdue updates for todo and in_progress
    //     if (in_array($status, ['todo', 'in_progress'])) {
    //         // Get tasks that are overdue and would be affected by date filters
    //         $overdueQuery = Task::where('branch_id', $branchId)
    //             ->where('status', $status)
    //             ->whereDate('due_date', '<', now()->toDateString());
 
    //         // Apply same filters to overdue check
    //         $this->applyFilters($overdueQuery, $request);
 
    //         $overdueTasks = $overdueQuery->get();
 
    //         foreach ($overdueTasks as $task) {
    //             if ($task->status !== Task::STATUS_OVERDUE) {
    //                 $task->update(['status' => Task::STATUS_OVERDUE]);
    //             }
    //         }
 
    //         // Rebuild query for the current status (todo/in_progress)
    //         // This will exclude tasks that were just moved to overdue
    //         $query = Task::with(['assignedStaff', 'department', 'assignedByStaff', 'documents'])
    //             ->where('branch_id', $branchId)
    //             ->where('status', $status)
    //             ->orderBy('due_date', 'asc')
    //             ->orderBy('priority', 'desc');
 
    //         // Re-apply all filters
    //         $this->applyFilters($query, $request);
    //     }
 
    //     // Get paginated results
    //     $tasks = $query->paginate($perPage, ['*'], 'page', $page);
 
    //     // Add full URLs to documents
    //     $tasks->getCollection()->transform(function ($task) {
    //         if ($task->documents) {
    //             $task->documents->transform(function ($doc) {
    //                 $doc->document_url = asset('storage/' . $doc->document_path);
    //                 return $doc;
    //             });
    //         }
    //         return $task;
    //     });
 
    //     return response()->json([
    //         'status' => 200,
    //         'message' => 'Tasks retrieved successfully',
    //         'data' => $tasks->items(),
    //         'current_page' => $tasks->currentPage(),
    //         'last_page' => $tasks->lastPage(),
    //         'per_page' => $tasks->perPage(),
    //         'total' => $tasks->total()
    //     ]);
    // }
 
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
            'recurring_type' => 'nullable|in:daily,weekly,monthly',
            // Add document validation
             'documents' => 'nullable|array',
            'documents.*' => 'nullable|file|max:10240' // Remove mime restrictions temporarily // 10MB max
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
            'assigned_by' => $admin->staff_id,
            'branch_id' => $admin->branch_id,
            'status' => Task::STATUS_TODO
        ]);
 
         // ==========================================
        // If comment_id exists, update the comment
        // ==========================================
        if ($request->has('comment_id') && $request->comment_id) {
            try {
                $comment = \App\Models\StudentComment::find($request->comment_id);
                if ($comment) {
                    // Store task_id in comment
                    $comment->update([
                        'task_id' => $task->id,
                        'is_task_check' => true,
                        'updated_by' => $admin->staff_id ?? null
                    ]);
 
                }
            } catch (\Exception $e) {
                // Log error but don't fail the task creation
                \Log::error('Failed to link comment to task', [
                    'comment_id' => $request->comment_id,
                    'task_id' => $task->id,
                    'error' => $e->getMessage()
                ]);
            }
        }
        
        // Handle file uploads
        if ($request->hasFile('documents')) {
            foreach ($request->file('documents') as $file) {
                // Generate unique filename
                $originalName = $file->getClientOriginalName();
                $extension = $file->getClientOriginalExtension();
                $fileName = time() . '_' . uniqid() . '.' . $extension;
 
                // Store file (adjust path as needed)
                $path = $file->storeAs('task_documents/' . $task->id, $fileName, 'public');
 
                // Create document record
                TaskDocument::create([
                    'task_id' => $task->id,
                    'document_name' => $originalName,
                    'document_path' => $path,
                    'document_type' => $extension,
                    'file_size' => $file->getSize(),
                    'uploaded_by' => $admin->staff_id,
                    'upload_type' => 'created'
                ]);
            }
        }
 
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
 
        $task->load(['assignedStaff', 'department', 'assignedByStaff', 'documents']);
 
        return response()->json([
            'status' => 201,
            'message' => 'Task created successfully',
            'data' => $task
        ], 201);
    }
 
 
 
 // In TaskController.php - Add update method
 
    public function updateTask(Request $request, $id)
    {
        $admin = $request->user();
 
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
            'assigned_staff_id' => 'required|exists:staffs,id',
            'documents.*' => 'nullable|file|max:10240|mimes:pdf,doc,docx,xlsx,xls,jpg,jpeg,png,gif,txt,zip',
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
 
        // Handle new file uploads
        if ($request->hasFile('documents')) {
            foreach ($request->file('documents') as $file) {
                $originalName = $file->getClientOriginalName();
                $extension = $file->getClientOriginalExtension();
                $fileName = time() . '_' . uniqid() . '.' . $extension;
 
                $path = $file->storeAs('task_documents/' . $task->id, $fileName, 'public');
 
                TaskDocument::create([
                    'task_id' => $task->id,
                    'document_name' => $originalName,
                    'document_path' => $path,
                    'document_type' => $extension,
                    'file_size' => $file->getSize(),
                    'uploaded_by' => $admin->staff_id,
                    'upload_type' => 'created'
                ]);
            }
        }
 
        return response()->json([
            'status' => 200,
            'message' => 'Task updated successfully',
            'data' => $task->load(['assignedStaff', 'department', 'documents'])
        ]);
    }
    public function getTaskDocuments($taskId)
    {
        $admin = request()->user();
 
        $task = Task::where('id', $taskId)
            ->where('branch_id', $admin->branch_id)
            ->first();
 
        if (!$task) {
            return response()->json([
                'status' => 404,
                'message' => 'Task not found'
            ], 404);
        }
 
        $documents = $task->documents;
 
        // Add full URL to documents
        $documents->transform(function ($doc) {
            $doc->document_url = asset('storage/' . $doc->document_path);
            return $doc;
        });
 
        return response()->json([
            'status' => 200,
            'data' => $documents
        ]);
    }
 
    public function deleteDocument($documentId)
    {
        $admin = request()->user();
 
        $document = TaskDocument::findOrFail($documentId);
 
        // Check if the document belongs to a task in the admin's branch
        $task = Task::where('id', $document->task_id)
            ->where('branch_id', $admin->branch_id)
            ->first();
 
        if (!$task) {
            return response()->json([
                'status' => 404,
                'message' => 'Document not found'
            ], 404);
        }
 
        // Delete file from storage
        if (Storage::disk('public')->exists($document->document_path)) {
            Storage::disk('public')->delete($document->document_path);
        }
 
        $document->delete();
 
        return response()->json([
            'status' => 200,
            'message' => 'Document deleted successfully'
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
     /**
     * Create a new onboard task with checklists
     */
    public function createOnboardTask(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'task_name' => 'required|string|min:3|max:255',
            'department_id' => 'required|integer|exists:departments,id',
            'due_days' => 'required|integer|min:1',
            'description' => 'required|string',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'status' => 422,
                'errors' => $validator->errors()
            ], 422);
        }

        try {
            DB::beginTransaction();

            $user = $request->user();

            // Create onboard task
            $onboardTask = OnboardTask::create([
                'branch_id' => $user->branch_id,
                'task_name' => $request->task_name,
                'priority' => $request->priority,
                'department_id' => $request->department_id,
                'due_days' => $request->due_days,
                'notes' => $request->description,
                'created_by' => $user->staff_id ?? 0,
            ]);

            DB::commit();

            // Load relationships for response
            $onboardTask->load(['department']);

            return response()->json([
                'status' => 200,
                'message' => 'Onboard task created successfully',
                'data' => $onboardTask
            ], 200);

        } catch (\Exception $e) {
            DB::rollBack();
            return response()->json([
                'status' => false,
                'message' => 'Failed to create onboard task',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Get task checklists by department
     */
    public function getTaskChecklistsByDepartment($departmentId)
    {
        $checklists = TaskChecklist::where('department_id', $departmentId)
            ->where('status', 0) // Only active checklists
            ->select('id', 'name', 'department_id', 'description')
            ->with('department:id,name')
            ->get()
            ->map(function ($checklist) {
                return [
                    'id' => $checklist->id,
                    'name' => $checklist->name,
                    'department_id' => $checklist->department_id,
                    'department_name' => $checklist->department ? $checklist->department->name : null,
                    'description' => $checklist->description,
                ];
            });

        return response()->json([
            'status' => 200,
            'message' => 'Task checklists retrieved successfully',
            'data' => $checklists
        ], 200);
    }

public function getTaskMarketingEvents(Request $request)
    {
        try {
            $admin = $request->user();
            $branchId = $admin->branch_id;
 
            // Alternative: Group by event_name and get the first ID
            $events = Task::where('branch_id', $branchId)
                ->whereNotNull('event_name')
                ->where('event_name', '!=', '')
                ->select('event_name', \DB::raw('MIN(id) as id'))
                ->groupBy('event_name')
                ->orderBy('event_name', 'asc')
                ->get()
                ->map(function($task) {
                    return [
                        'id' => $task->id,
                        'event_name' => $task->event_name
                    ];
                });
 
            return response()->json([
                'status' => 200,
                'message' => 'Events retrieved successfully',
                'data' => $events
            ], 200);
 
        } catch (\Exception $e) {
            // \Log::error('Error fetching marketing events: ' . $e->getMessage());
 
            return response()->json([
                'status' => 500,
                'message' => 'Failed to retrieve events',
                'error' => config('app.debug') ? $e->getMessage() : 'Internal server error'
            ], 500);
        }
    }
 
 
      // Create Bulk tasks (Marketing only) - saves multiple tasks individually
    //  public function createBulkTask(Request $request)
    // {
    //     $admin = $request->user();
 
    //     $validator = Validator::make($request->all(), [
    //         'tasks' => 'required|array|min:1',
    //         'tasks.*.event_name' => 'required|string|max:255',
    //         'tasks.*.task_name' => 'required|string|max:255',
    //         'tasks.*.priority' => 'required|in:low,medium,high',
    //         'tasks.*.due_date' => 'required|date|after_or_equal:today',
    //         'tasks.*.due_time' => 'nullable',
    //         'tasks.*.notes' => 'nullable|string',
    //         'tasks.*.department_id' => 'required|exists:departments,id',
    //         'tasks.*.assigned_staff_id' => 'required|exists:staffs,id',
    //         'tasks.*.is_recurring' => 'boolean',
    //         'tasks.*.recurring_type' => 'nullable|in:daily,weekly,monthly'
    //     ]);
 
    //     if ($validator->fails()) {
    //         return response()->json([
    //             'status' => 422,
    //             'errors' => $validator->errors()
    //         ], 422);
    //     }
 
    //     $createdTasks = [];
    //     $failedTasks = [];
 
    //     DB::beginTransaction();
 
    //     try {
    //         foreach ($request->tasks as $taskData) {
    //             // Verify staff belongs to selected department
    //             $staff = Staff::find($taskData['assigned_staff_id']);
    //             if ($staff->department_id != $taskData['department_id']) {
    //                 $failedTasks[] = [
    //                     'task_name' => $taskData['task_name'],
    //                     'error' => 'Staff does not belong to the selected department'
    //                 ];
    //                 continue;
    //             }
 
    //             $task = Task::create([
    //                 'event_name' => $taskData['event_name'],
    //                 'task_name' => $taskData['task_name'],
    //                 'priority' => $taskData['priority'],
    //                 'due_date' => $taskData['due_date'],
    //                 'is_recurring' => $taskData['is_recurring'] ?? false,
    //                 'recurring_type' => $taskData['recurring_type'] ?? null,
    //                 'due_time' => isset($taskData['due_time'])
    //                     ? Carbon::parse($taskData['due_time'])->format('H:i:s')
    //                     : null,
    //                 'notes' => $taskData['notes'] ?? null,
    //                 'department_id' => $taskData['department_id'],
    //                 'assigned_staff_id' => $taskData['assigned_staff_id'],
    //                 'assigned_by' => $admin->staff_id,
    //                 'branch_id' => $admin->branch_id,
    //                 'status' => Task::STATUS_TODO
    //             ]);
 
    //             // Send notification for each task
    //             $this->sendTaskNotification($task);
 
    //             $task->load(['assignedStaff', 'department', 'assignedByStaff']);
    //             $createdTasks[] = $task;
    //         }
 
    //         DB::commit();
 
    //         return response()->json([
    //             'status' => 201,
    //             'message' => count($createdTasks) . ' tasks created successfully',
    //             'data' => [
    //                 'created' => $createdTasks,
    //                 'failed' => $failedTasks
    //             ]
    //         ], 201);
 
    //     } catch (\Exception $e) {
    //         DB::rollBack();
    //         return response()->json([
    //             'status' => 500,
    //             'message' => 'Failed to create tasks',
    //             'error' => $e->getMessage()
    //         ], 500);
    //     }
    // }
    
      /**
     * Create Bulk tasks (Marketing only) - saves multiple tasks individually with documents
     */
    public function createBulkTask(Request $request)
    {
        $admin = $request->user();
 
        $validator = Validator::make($request->all(), [
            'tasks' => 'required|array|min:1',
            'tasks.*.event_name' => 'required|string|max:255',
            'tasks.*.task_name' => 'required|string|max:255',
            'tasks.*.priority' => 'required|in:low,medium,high',
            'tasks.*.due_date' => 'required|date|after_or_equal:today',
            'tasks.*.due_time' => 'nullable',
            'tasks.*.notes' => 'nullable|string',
            'tasks.*.department_id' => 'required|exists:departments,id',
            'tasks.*.assigned_staff_id' => 'required|exists:staffs,id',
            'tasks.*.is_recurring' => 'boolean',
            'tasks.*.recurring_type' => 'nullable|in:daily,weekly,monthly',
            'tasks.*.documents' => 'nullable|array',
            'tasks.*.documents.*' => 'file|mimes:pdf,doc,docx,xlsx,xls,jpg,jpeg,png,gif,txt,zip|max:10240'
        ]);
 
        if ($validator->fails()) {
            return response()->json([
                'status' => 422,
                'errors' => $validator->errors()
            ], 422);
        }
 
        $createdTasks = [];
        $failedTasks = [];
 
        DB::beginTransaction();
 
        try {
            foreach ($request->tasks as $taskData) {
                // Verify staff belongs to selected department
                $staff = Staff::find($taskData['assigned_staff_id']);
                if ($staff->department_id != $taskData['department_id']) {
                    $failedTasks[] = [
                        'task_name' => $taskData['task_name'],
                        'error' => 'Staff does not belong to the selected department'
                    ];
                    continue;
                }
 
                $task = Task::create([
                    'event_name' => $taskData['event_name'],
                    'task_name' => $taskData['task_name'],
                    'priority' => $taskData['priority'],
                    'due_date' => $taskData['due_date'],
                    'is_recurring' => $taskData['is_recurring'] ?? false,
                    'recurring_type' => $taskData['recurring_type'] ?? null,
                    'due_time' => isset($taskData['due_time'])
                        ? Carbon::parse($taskData['due_time'])->format('H:i:s')
                        : null,
                    'notes' => $taskData['notes'] ?? null,
                    'department_id' => $taskData['department_id'],
                    'assigned_staff_id' => $taskData['assigned_staff_id'],
                    'assigned_by' => $admin->staff_id,
                    'branch_id' => $admin->branch_id,
                    'status' => Task::STATUS_TODO
                ]);
 
                // Handle file uploads for this task
                if (isset($taskData['documents']) && is_array($taskData['documents'])) {
                    foreach ($taskData['documents'] as $file) {
                        if ($file instanceof \Illuminate\Http\UploadedFile) {
                            $originalName = $file->getClientOriginalName();
                            $extension = $file->getClientOriginalExtension();
                            $fileName = time() . '_' . uniqid() . '_' . preg_replace('/[^a-zA-Z0-9._-]/', '_', $originalName);
                            $path = $file->storeAs('task_documents/' . $task->id, $fileName, 'public');
 
                            TaskDocument::create([
                                'task_id' => $task->id,
                                'document_name' => $originalName,
                                'document_path' => $path,
                                'document_type' => $extension,
                                'file_size' => $file->getSize(),
                                'uploaded_by' => $admin->staff_id,
                                'upload_type' => 'created'
                            ]);
                        }
                    }
                }
 
                // Send notification for each task
                $this->sendTaskNotification($task);
 
                $task->load(['assignedStaff', 'department', 'assignedByStaff', 'documents']);
                $createdTasks[] = $task;
            }
 
            DB::commit();
 
            return response()->json([
                'status' => 201,
                'message' => count($createdTasks) . ' tasks created successfully',
                'data' => [
                    'created' => $createdTasks,
                    'failed' => $failedTasks
                ]
            ], 201);
 
        } catch (\Exception $e) {
            DB::rollBack();
            return response()->json([
                'status' => 500,
                'message' => 'Failed to create tasks',
                'error' => $e->getMessage()
            ], 500);
        }
    }
 
     private function sendTaskNotification($task)
    {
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
    }
   
    /**
     * Get task list with filters (Single view - shows one record per task)
     * For recurring tasks, shows the parent task with calculated next due date
     */

    public function getTaskListSingle(Request $request)

    {

        $user = $request->user();
        $branchId = $user->branch_id;

        $validator = Validator::make($request->all(), [
            'page' => 'integer|min:1',
            'per_page' => 'integer|min:1|max:100',
            'status' => 'nullable|in:todo,in_progress,overdue,completed,verified',
            'department_id' => 'nullable|exists:departments,id',
            'staff_id' => 'nullable|exists:staffs,id',
            'task_type' => 'nullable|in:onboard,regular,recurring',
            'date_from' => 'nullable|date',
            'date_to' => 'nullable|date',
            'duration' => 'nullable|in:daily,weekly,monthly',
            'search' => 'nullable|string'

        ]);



        if ($validator->fails()) {
            return response()->json([
                'status' => 422,
                'errors' => $validator->errors()
            ], 422);

        }



        $page = $request->page ?? 1;
        $perPage = $request->per_page ?? 25;


        // Build query - Get parent tasks (non-instance) or all tasks based on filter
        $query = Task::with(['assignedStaff', 'department', 'assignedByStaff', 'documents'])
            ->where('branch_id', $branchId)
            ->whereNull('parent_task_id') // Only get parent tasks (single view)
            ->orderBy('created_at', 'desc');


        // Apply filters
        if ($request->filled('status')) {
            $query->where('status', $request->status);

        }



        if ($request->filled('department_id')) {
            $query->where('department_id', $request->department_id);

        }



        if ($request->filled('staff_id')) {
            $query->where('assigned_staff_id', $request->staff_id);

        }



        if ($request->filled('task_type')) {
            if ($request->task_type === 'onboard') {
                $query->whereNotNull('onboard_task_id');
            } elseif ($request->task_type === 'regular') {
                $query->whereNull('onboard_task_id')->where('is_recurring', false);
            } elseif ($request->task_type === 'recurring') {
                $query->where('is_recurring', true);

            }

        }



        if ($request->filled('duration')) {
            $query->where('recurring_type', $request->duration);
        }



        // Date range filter

        if ($request->filled('date_from') && $request->filled('date_to')) {
            $query->whereBetween('due_date', [$request->date_from, $request->date_to]);
        } elseif ($request->filled('date_from')) {
            $query->whereDate('due_date', '>=', $request->date_from);
        } elseif ($request->filled('date_to')) {
            $query->whereDate('due_date', '<=', $request->date_to);

        }



        // Search filter

        if ($request->filled('search')) {
            $search = $request->search;
            $query->where(function($q) use ($search) {

                $q->where('task_name', 'like', "%{$search}%")

                    ->orWhere('notes', 'like', "%{$search}%")

                    ->orWhereHas('assignedStaff', function($sq) use ($search) {

                        $sq->where('staff_name', 'like', "%{$search}%");

                    });

            });

        }



        // Get paginated results

        $tasks = $query->paginate($perPage, ['*'], 'page', $page);



        // Transform tasks to include calculated status and next due date for recurring

        $transformedTasks = $tasks->getCollection()->map(function($task) {

            return $this->transformTask($task);

        });



        $tasks->setCollection($transformedTasks);



        return response()->json([

            'status' => 200,

            'message' => 'Tasks retrieved successfully',

            'data' => $tasks

        ]);

    }
    
       private function transformTask(Task $task)
    {
        $taskArray = $task->toArray();


        // Calculate status if task is recurring parent
        if ($task->is_recurring && !$task->parent_task_id) {
            $nextDueDate = $this->calculateNextDueDate($task);
            $taskArray['next_due_date'] = $nextDueDate;
            $taskArray['is_recurring'] = true;
            $taskArray['status'] = $nextDueDate ? 'pending' : 'completed';
            $taskArray['recurring_type'] = $task->recurring_type;

        }



        // Check if task is overdue

        if (!in_array($task->status, [Task::STATUS_COMPLETED, Task::STATUS_VERIFIED])) {

            if ($task->due_date < now()->toDateString()) {

                $taskArray['status'] = Task::STATUS_OVERDUE;

            }

        }



        // Format dates

        $taskArray['formatted_due_date'] = $task->due_date ? Carbon::parse($task->due_date)->format('d-M-Y') : null;

        $taskArray['formatted_due_time'] = $task->due_time ? Carbon::parse($task->due_time)->format('h:i A') : null;

        $taskArray['formatted_created_at'] = $task->created_at ? Carbon::parse($task->created_at)->format('d-M-Y h:i A') : null;



        // Count child instances for recurring tasks

        if ($task->is_recurring) {

            $taskArray['instances_count'] = Task::where('parent_task_id', $task->id)->count();

        }



        return $taskArray;

    }

    /**
     * Calculate next due date for recurring task
     */

    private function calculateNextDueDate(Task $task)
    {
        $today = Carbon::today();
        $dueDate = Carbon::parse($task->due_date);


        // If due date is in future, return it
        if ($dueDate->gte($today)) {
            return $dueDate->format('Y-m-d');
        }



        // Calculate next occurrence based on recurring type

        $nextDate = clone $dueDate;



        switch ($task->recurring_type) {

            case 'daily':

                while ($nextDate->lt($today)) {

                    $nextDate->addDay();

                }

                break;

            case 'weekly':

                while ($nextDate->lt($today)) {

                    $nextDate->addWeek();

                }

                break;

            case 'monthly':

                while ($nextDate->lt($today)) {

                    $nextDate->addMonth();

                }

                break;

            default:

                return $dueDate->format('Y-m-d');

        }



        return $nextDate->format('Y-m-d');

    }

     public function getTaskDetail(Request $request, $id)
    {
        $user = $request->user();
 
        $task = Task::with([
            'assignedStaff:id,staff_name,staff_pic',
            'department:id,name',
            'assignedByStaff:id,staff_name',
            'verifiedByStaff:id,staff_name',
            'documents',
            'parentTask:id,task_name,due_date,recurring_type',
        ])
        ->where('id', $id)
        ->where('branch_id', $user->branch_id)
        ->first();
 
        if (!$task) {
            return response()->json([
                'status' => 404,
                'message' => 'Task not found',
            ], 404);
        }
 
        // Build full timeline
        $timeline = [];
 
        if ($task->created_at) {
            $timeline[] = [
                'key'         => 'created',
                'label'       => 'Task Created',
                'at'          => $task->created_at->toIso8601String(),
                'by'          => $task->assignedByStaff->staff_name ?? null,
                'note'        => null,
            ];
        }
 
        if ($task->started_at) {
            $timeline[] = [
                'key'         => 'started',
                'label'       => 'Started',
                'at'          => $task->started_at->toIso8601String(),
                'by'          => $task->assignedStaff->staff_name ?? null,
                'note'        => null,
            ];
        }
 
        if ($task->completed_at) {
            $timeline[] = [
                'key'         => 'completed',
                'label'       => 'Completed',
                'at'          => $task->completed_at->toIso8601String(),
                'by'          => $task->assignedStaff->staff_name ?? null,
                'note'        => $task->completion_notes,
            ];
        }
 
        if ($task->verified_at) {
            $timeline[] = [
                'key'         => 'verified',
                'label'       => 'Verified',
                'at'          => $task->verified_at->toIso8601String(),
                'by'          => $task->verifiedByStaff->staff_name ?? null,
                'note'        => $task->verification_notes,
            ];
        }
 
        // Sort ascending
        usort($timeline, fn($a, $b) => strtotime($a['at']) - strtotime($b['at']));
 
        // Add doc urls
        $task->documents->transform(function ($doc) {
            $doc->document_url = asset('storage/' . $doc->document_path);
            return $doc;
        });
 
        // Recurring info
        $recurringInfo = null;
        if ($task->is_recurring || $task->is_recurring_instance) {
            $recurringInfo = [
                'is_recurring'          => $task->is_recurring,
                'is_recurring_instance' => $task->is_recurring_instance,
                'recurring_type'        => $task->recurring_type,
                'parent_task'           => $task->parentTask ? [
                    'id'        => $task->parentTask->id,
                    'task_name' => $task->parentTask->task_name,
                    'due_date'  => $task->parentTask->due_date,
                ] : null,
            ];
        }
 
        return response()->json([
            'status'  => 200,
            'message' => 'Task details fetched successfully',
            'data'    => [
                'task'           => $task,
                'timeline'       => $timeline,
                'recurring_info' => $recurringInfo,
            ],
        ]);
    }
    
}


