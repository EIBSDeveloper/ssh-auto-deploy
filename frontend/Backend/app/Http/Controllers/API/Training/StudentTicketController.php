<?php

namespace App\Http\Controllers\API\Training;

use App\Http\Controllers\Controller;
use App\Models\StudentTicket;
use App\Models\TicketCategory;
use App\Models\TicketActivityLog;
use App\Models\Staff;
use App\Models\Department;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Facades\DB;

class StudentTicketController extends Controller
{
    /**
     * Get ticket details with activity logs
     */
    public function ticketDetails(Request $request, $id)
    {
        try {
            $ticket = StudentTicket::with([
                'student',
                'category',
                'assignedStaff',
                'activityLogs.staff',
                'activityLogs.student',
                'createdBy',
                'updatedBy'
            ])->find($id);

            if (!$ticket) {
                return response()->json([
                    'status' => false,
                    'message' => 'Ticket not found'
                ], 404);
            }

            // Format ticket data for frontend
            $formattedTicket = [
                'id' => $ticket->id,
                'student_id' => $ticket->student_id,
                'category_id' => $ticket->category_id,
                'priority_level' => $ticket->priority_level,
                'priority_label' => $ticket->priority_label,
                'support_type' => $ticket->support_type,
                'support_type_label' => $ticket->support_type_label,
                'description' => $ticket->description,
                'status' => $ticket->status,
                'status_label' => $ticket->status_label,
                'created_at' => $ticket->created_at,
                'updated_at' => $ticket->updated_at,
                'assigned_to' => $ticket->assigned_to,
                'student' => $ticket->student ? [
                    'id' => $ticket->student->id,
                    'name' => $ticket->student->student_name ?? $ticket->student->name,
                    'std_id' => $ticket->student->std_id,
                    'mobile' => $ticket->student->student_mobile ?? $ticket->student->mobile,
                    'email' => $ticket->student->email,
                ] : null,
                'category' => $ticket->category ? [
                    'id' => $ticket->category->id,
                    'name' => $ticket->category->name,
                ] : null,
                'assigned_staff' => $ticket->assignedStaff ? [
                    'id' => $ticket->assignedStaff->id,
                    'name' => $ticket->assignedStaff->staff_name,
                ] : null,
                'created_by' => $ticket->createdBy ? [
                    'id' => $ticket->createdBy->id,
                    'name' => $ticket->createdBy->staff_name,
                ] : null,
                'updated_by' => $ticket->updatedBy ? [
                    'id' => $ticket->updatedBy->id,
                    'name' => $ticket->updatedBy->staff_name,
                ] : null,
            ];

            // Format activity logs for frontend
            $formattedLogs = $ticket->activityLogs->map(function ($log) {
                return [
                    'id' => $log->id,
                    'action' => $log->action,
                    'description' => $log->description,
                    'staff_name' => $log->staff ? $log->staff->staff_name : null,
                    'student_name' => $log->student ? $log->student->student_name : null,
                    'name' => $log->staff ? $log->staff->staff_name : ($log->student ? $log->student->student_name : 'System'),
                    'metadata' => $log->metadata,
                    'created_at' => $log->created_at->format('Y-m-d H:i:s'),
                    'time_ago' => $log->created_at->diffForHumans(),
                ];
            });

            return response()->json([
                'status' => true,
                'data' => [
                    'ticket' => $formattedTicket,
                    'activity_logs' => $formattedLogs
                ]
            ], 200);
        } catch (\Exception $e) {
            return response()->json([
                'status' => false,
                'message' => 'Failed to fetch ticket details',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Get tickets list with filters
     */
    public function ticketList(Request $request)
    {
        try {
            $user = $request->user();
            $query = StudentTicket::with(['student', 'category', 'assignedStaff'])
                ->where('branch_id', $user->branch_id);

            // Filter by status
            if ($request->has('status') && $request->status) {
                $query->where('status', $request->status);
            }

            // Filter by priority
            if ($request->has('priority_level') && $request->priority_level) {
                $query->where('priority_level', $request->priority_level);
            }

            // Filter by assigned staff
            if ($request->has('assigned_to') && $request->assigned_to) {
                $query->where('assigned_to', $request->assigned_to);
            }

            // Search filter
            if ($request->filled('search')) {
                $search = $request->search;
                $query->where(function ($q) use ($search) {
                    $q->where('description', 'like', "%{$search}%")
                        ->orWhereHas('student', function ($q2) use ($search) {
                            $q2->where('student_name', 'like', "%{$search}%")
                                ->orWhere('std_id', 'like', "%{$search}%")
                                ->orWhere('student_mobile', 'like', "%{$search}%");
                        });
                });
            }

            // Sorting
            $sortBy = $request->sort_by ?? 'created_at';
            $sortOrder = $request->sort_order ?? 'desc';
            $query->orderBy($sortBy, $sortOrder);

            // Using the helper method from User model
            if (!$user->hasPermission('studenttickets.global')) {
                $query = $query->where('assigned_to', $user->staff_id);
            }
            // Pagination
            $perPage = $request->per_page ?? 25;
            $tickets = $query->paginate($perPage);

            // Transform data
            $formattedTickets = collect($tickets->items())->map(function ($ticket) {
                return [
                    'id' => $ticket->id,
                    'student_id' => $ticket->student_id,
                    'category_id' => $ticket->category_id,
                    'priority_level' => $ticket->priority_level,
                    'priority_label' => $ticket->priority_label,
                    'priority_color' => $ticket->priority_color,
                    'support_type' => $ticket->support_type,
                    'support_type_label' => $ticket->support_type_label,
                    'description' => $ticket->description,
                    'status' => $ticket->status,
                    'status_label' => $ticket->status_label,
                    'status_color' => $ticket->status_color,
                    'created_at' => $ticket->created_at,
                    'updated_at' => $ticket->updated_at,
                    'student' => $ticket->student ? [
                        'id' => $ticket->student->id,
                        'name' => $ticket->student->student_name ?? $ticket->student->name,
                        'std_id' => $ticket->student->std_id,
                        'mobile' => $ticket->student->student_mobile ?? $ticket->student->mobile,
                        'email' => $ticket->student->email,
                    ] : null,
                    'category' => $ticket->category ? [
                        'id' => $ticket->category->id,
                        'name' => $ticket->category->name,
                    ] : null,
                    'assigned_to' => $ticket->assigned_to,
                    'assigned_staff' => $ticket->assignedStaff ? [
                        'id' => $ticket->assignedStaff->id,
                        'name' => $ticket->assignedStaff->staff_name,
                    ] : null,
                ];
            });

            return response()->json([
                'status' => true,
                'data' => $formattedTickets,
                'pagination' => [
                    'current_page' => $tickets->currentPage(),
                    'per_page' => $tickets->perPage(),
                    'total' => $tickets->total(),
                    'last_page' => $tickets->lastPage(),
                ]
            ], 200);
        } catch (\Exception $e) {
            return response()->json([
                'status' => false,
                'message' => 'Failed to fetch tickets',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Assign staff to ticket
     */
    public function assignStaff(Request $request, $id)
    {
        $validator = Validator::make($request->all(), [
            'staff_id' => 'required|exists:staffs,id',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'status' => false,
                'errors' => $validator->errors()
            ], 422);
        }

        try {
            $ticket = StudentTicket::find($id);

            if (!$ticket) {
                return response()->json([
                    'status' => false,
                    'message' => 'Ticket not found'
                ], 404);
            }

            $user = $request->user();
            $staff = Staff::find($request->staff_id);

            $ticket->update([
                'assigned_to' => $request->staff_id,
                'updated_by' => $user->staff_id ?? null,
            ]);

            // Create activity log
            TicketActivityLog::create([
                'ticket_id' => $ticket->id,
                'staff_id' => $request->staff_id,
                'action' => 'assigned',
                'description' => "Ticket assigned to {$staff->staff_name}",
                'metadata' => [
                    'assigned_to' => $request->staff_id,
                    'assigned_by' => $user->staff_id ?? null,
                    'assigned_by_name' => $user->staff_name ?? 'System',
                    'assigned_to_name' => $staff->staff_name,
                ]
            ]);

            $ticket->load(['student', 'category', 'assignedStaff']);

            return response()->json([
                'status' => true,
                'message' => 'Staff assigned successfully',
                'data' => $ticket
            ], 200);
        } catch (\Exception $e) {
            return response()->json([
                'status' => false,
                'message' => 'Failed to assign staff',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Update ticket status with activity logging
     */
    public function updateTicketStatus(Request $request, $id)
    {
        $validator = Validator::make($request->all(), [
            'status' => 'required|in:open,in_progress,resolved,closed',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'status' => false,
                'errors' => $validator->errors()
            ], 422);
        }

        try {
            $ticket = StudentTicket::find($id);

            if (!$ticket) {
                return response()->json([
                    'status' => false,
                    'message' => 'Ticket not found'
                ], 404);
            }

            $user = $request->user();
            $oldStatus = $ticket->status;
            $newStatus = $request->status;

            $ticket->update([
                'status' => $newStatus,
                'updated_by' => $user->staff_id ?? $user->id ?? null,
            ]);

            // Create activity log
            $action = $newStatus;
            $description = "Ticket status changed from {$oldStatus} to {$newStatus}";

            if ($newStatus === 'resolved') {
                $action = 'resolved';
                $description = "Ticket resolved by " . ($user->staff_name ?? $user->name ?? 'System');
            } elseif ($newStatus === 'closed') {
                $action = 'closed';
                $description = "Ticket closed by " . ($user->staff_name ?? $user->name ?? 'System');
            } elseif ($newStatus === 'in_progress') {
                $action = 'in_progress';
                $description = "Ticket is now in progress";
            }

            TicketActivityLog::create([
                'ticket_id' => $ticket->id,
                'staff_id' => $user->staff_id ?? null,
                'student_id' => $user->role === 'student' ? $user->id : null,
                'action' => $action,
                'description' => $description,
                'metadata' => [
                    'old_status' => $oldStatus,
                    'new_status' => $newStatus,
                    'changed_by' => $user->staff_id ?? $user->id ?? null,
                    'changed_by_name' => $user->staff_name ?? $user->name ?? 'System',
                ]
            ]);

            $ticket->load(['student', 'category', 'assignedStaff', 'activityLogs']);

            return response()->json([
                'status' => true,
                'message' => 'Ticket status updated successfully',
                'data' => $ticket
            ], 200);
        } catch (\Exception $e) {
            return response()->json([
                'status' => false,
                'message' => 'Failed to update ticket status',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Get staff by department for assignment
     */
    public function getStaffByDepartment(Request $request)
    {
        try {
            $departmentId = $request->department_id;
            $user = $request->user();

            $query = Staff::where('status', 0)->where('branch_ids', $user->branch_id);

            if ($departmentId) {
                $query->where('department_id', $departmentId);
            }

            $staff = $query->select('id', 'staff_name as name', 'department_id')
                ->get();

            return response()->json([
                'status' => true,
                'data' => $staff
            ], 200);
        } catch (\Exception $e) {
            return response()->json([
                'status' => false,
                'message' => 'Failed to fetch staff',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Get all departments for dropdown
     */
    public function getDepartments(Request $request)
    {
        try {
            $departments = Department::where('status', 0)
                ->select('id', 'name')
                ->get();

            return response()->json([
                'status' => true,
                'data' => $departments
            ], 200);
        } catch (\Exception $e) {
            return response()->json([
                'status' => false,
                'message' => 'Failed to fetch departments',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Get ticket statistics for dashboard
     */
    public function getStatistics(Request $request)
    {
        try {
            $user = $request->user();

            $query = StudentTicket::query();

            if ($request->has('student_id') && $request->student_id) {
                $query->where('student_id', $request->student_id);
            }
            if (!$user->hasPermission('studenttickets.global')) {
                $query = $query->where('assigned_to', $user->staff_id);
            }

            $stats = [
                'total' => (clone $query)->count(),
                'open' => (clone $query)->where('status', StudentTicket::STATUS_OPEN)->count(),
                'in_progress' => (clone $query)->where('status', StudentTicket::STATUS_IN_PROGRESS)->count(),
                'resolved' => (clone $query)->where('status', StudentTicket::STATUS_RESOLVED)->count(),
                'closed' => (clone $query)->where('status', StudentTicket::STATUS_CLOSED)->count(),
                'by_priority' => [
                    'high' => (clone $query)->where('priority_level', StudentTicket::PRIORITY_HIGH)->count(),
                    'medium' => (clone $query)->where('priority_level', StudentTicket::PRIORITY_MEDIUM)->count(),
                    'low' => (clone $query)->where('priority_level', StudentTicket::PRIORITY_LOW)->count(),
                ],
            ];

            return response()->json([
                'status' => true,
                'data' => $stats
            ], 200);
        } catch (\Exception $e) {
            return response()->json([
                'status' => false,
                'message' => 'Failed to fetch statistics',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Get ticket categories
     */
    public function getCategories(Request $request)
    {
        try {
            $categories = TicketCategory::active()->get();

            return response()->json([
                'status' => true,
                'data' => $categories
            ], 200);
        } catch (\Exception $e) {
            return response()->json([
                'status' => false,
                'message' => 'Failed to fetch categories',
                'error' => $e->getMessage()
            ], 500);
        }
    }
}
