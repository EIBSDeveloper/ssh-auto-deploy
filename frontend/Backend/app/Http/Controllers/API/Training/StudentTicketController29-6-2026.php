<?php

namespace App\Http\Controllers\API\Training;

use App\Http\Controllers\Controller;
use App\Models\StudentTicket;
use App\Models\TicketCategory;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Facades\DB;

class StudentTicketController extends Controller
{

    /**
     * Get tickets list with filters
     */
    public function ticketList(Request $request)
    {
        try {
            $user = $request->user();
            $query = StudentTicket::with(['student', 'category'])->where('branch_id', $user->branch_id);

            // Filter by status
            if ($request->has('status') && $request->status) {
                $query->where('status', $request->status);
            }

            // Filter by priority
            if ($request->has('priority_level') && $request->priority_level) {
                $query->where('priority_level', $request->priority_level);
            }

            // Filter by support type
            if ($request->has('support_type') && $request->support_type) {
                $query->where('support_type', $request->support_type);
            }

            // Filter by category
            if ($request->has('category_id') && $request->category_id) {
                $query->where('category_id', $request->category_id);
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

            // Date range filter
            if ($request->has('from_date') && $request->from_date) {
                $query->whereDate('created_at', '>=', $request->from_date);
            }
            if ($request->has('to_date') && $request->to_date) {
                $query->whereDate('created_at', '<=', $request->to_date);
            }

            // Sorting
            $sortBy = $request->sort_by ?? 'created_at';
            $sortOrder = $request->sort_order ?? 'desc';
            $query->orderBy($sortBy, $sortOrder);

            // Pagination
            $perPage = $request->per_page ?? 25;
            $tickets = $query->paginate($perPage);

            //  Transform the data to include formatted labels
            $formattedTickets = collect($tickets->items())->map(function ($ticket) {
                return [
                    'id' => $ticket->id,
                    'student_id' => $ticket->student_id,
                    'category_id' => $ticket->category_id,
                    'priority_level' => $ticket->priority_level,
                    'priority_label' => $ticket->priority_label, //  Accessor
                    'priority_color' => $ticket->priority_color, //  Accessor
                    'support_type' => $ticket->support_type,
                    'support_type_label' => $ticket->support_type_label, //  Accessor
                    'description' => $ticket->description,
                    'status' => $ticket->status,
                    'status_label' => $ticket->status_label, //  Accessor
                    'status_color' => $ticket->status_color, //  Accessor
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
                ];
            });

            // Get statistics
            $stats = [
                'total' => StudentTicket::count(),
                'open' => StudentTicket::where('status', StudentTicket::STATUS_OPEN)->count(),
                'in_progress' => StudentTicket::where('status', StudentTicket::STATUS_IN_PROGRESS)->count(),
                'resolved' => StudentTicket::where('status', StudentTicket::STATUS_RESOLVED)->count(),
                'closed' => StudentTicket::where('status', StudentTicket::STATUS_CLOSED)->count(),
                'high_priority' => StudentTicket::where('priority_level', StudentTicket::PRIORITY_HIGH)->count(),
            ];

            return response()->json([
                'status' => true,
                'data' => $formattedTickets,
                'pagination' => [
                    'current_page' => $tickets->currentPage(),
                    'per_page' => $tickets->perPage(),
                    'total' => $tickets->total(),
                    'last_page' => $tickets->lastPage(),
                ],
                'statistics' => $stats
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
     * Get ticket details by ID
     */
    public function ticketDetails(Request $request, $id)
    {
        try {
            $ticket = StudentTicket::with(['student', 'category', 'createdBy', 'updatedBy'])
                ->find($id);

            if (!$ticket) {
                return response()->json([
                    'status' => false,
                    'message' => 'Ticket not found'
                ], 404);
            }

            return response()->json([
                'status' => true,
                'data' => $ticket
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
     * Update ticket status (Open, In Progress, Resolved, Closed)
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
 
            $ticket->update([
                'status' => $request->status,
                'verified_by' => $user->staff_id ?? null,
            ]);
 
            $ticket->load(['student', 'category']);
 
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

    /**
     * Get ticket statistics for dashboard
     */
    public function getStatistics(Request $request)
    {
        try {
            $user = $request->user();

            // Base query for all tickets (or filter by branch if needed)
            $query = StudentTicket::query();

            // If staff has branch restriction
            // $query->where('branch_id', $user->branch_id);

            // If student_id is provided, filter by student
            if ($request->has('student_id') && $request->student_id) {
                $query->where('student_id', $request->student_id);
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
                'by_support_type' => [
                    'call_back' => (clone $query)->where('support_type', StudentTicket::SUPPORT_CALL_BACK)->count(),
                    'whatsapp' => (clone $query)->where('support_type', StudentTicket::SUPPORT_WHATSAPP)->count(),
                    'in_person_meeting' => (clone $query)->where('support_type', StudentTicket::SUPPORT_IN_PERSON)->count(),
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
}

// CREATE TABLE `student_tickets` (
//     `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
//     `student_id` BIGINT UNSIGNED NOT NULL,
//     `branch_id` BIGINT UNSIGNED NOT NULL,
//     `category_id` BIGINT UNSIGNED NOT NULL,
//     `priority_level` ENUM('high', 'medium', 'low') NOT NULL DEFAULT 'medium',
//     `support_type` ENUM('call_back', 'whatsapp', 'in_person_meeting') NOT NULL,
//     `description` TEXT NOT NULL,
//     `status` ENUM('open', 'in_progress', 'resolved', 'closed') NOT NULL DEFAULT 'open',
//     `created_by` BIGINT UNSIGNED NULL,
//     `updated_by` BIGINT UNSIGNED NULL,
//     `created_at` TIMESTAMP NULL DEFAULT NULL,
//     `updated_at` TIMESTAMP NULL DEFAULT NULL,
//     PRIMARY KEY (`id`),
//     INDEX `student_tickets_student_id_index` (`student_id`),
//     INDEX `student_tickets_category_id_index` (`category_id`),
//     INDEX `student_tickets_status_index` (`status`),
//     CONSTRAINT `student_tickets_student_id_foreign` FOREIGN KEY (`student_id`) REFERENCES `students`(`id`) ON DELETE CASCADE,
//     CONSTRAINT `student_tickets_category_id_foreign` FOREIGN KEY (`category_id`) REFERENCES `ticket_categories`(`id`) ON DELETE CASCADE
// ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
