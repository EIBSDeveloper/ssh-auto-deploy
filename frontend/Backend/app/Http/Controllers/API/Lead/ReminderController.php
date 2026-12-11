<?php

namespace App\Http\Controllers\API\Lead;

use App\Http\Controllers\Controller;
use Illuminate\Support\Facades\Validator;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use App\Models\Lead;
use App\Models\Reminder;
use App\Models\LeadSource;
use App\Models\Staff;
use App\Models\Student;
use Carbon\Carbon;
use Maatwebsite\Excel\Facades\Excel;
use App\Traits\LogsLeadHistory;

class ReminderController extends Controller
{
    use LogsLeadHistory;

    // public function listReminders(Request $request)
    // {
    //     $user = $request->user();
    //     $query = Reminder::with([
    //         'lead:id,lead_name,lead_mobile,lead_email,lead_value,lead_priority,status',
    //         'assignedStaff:id,staff_name'
    //     ]);

    //     // Filter by status (All, Pending, Completed)
    //     if ($request->filled('status')) {
    //         if ($request->status === 'pending') {
    //             $query->where('status', 'pending');
    //         } elseif ($request->status === 'completed') {
    //             $query->where('status', 'completed');
    //         }
    //     }

    //     // Search
    //     if ($request->filled('search')) {
    //         $search = $request->search;
    //         $query->where(function ($q) use ($search) {
    //             $q->where('title', 'like', "%{$search}%")
    //                 ->orWhere('description', 'like', "%{$search}%")
    //                 ->orWhereHas('lead', function ($leadQuery) use ($search) {
    //                     $leadQuery->where('lead_name', 'like', "%{$search}%")
    //                         ->orWhere('lead_mobile', 'like', "%{$search}%");
    //                 });
    //         });
    //     }

    //     // Filter by priority
    //     if ($request->filled('priority')) {
    //         $query->where('priority', $request->priority);
    //     }

    //     // Filter by mode
    //     if ($request->filled('mode')) {
    //         $query->where('mode', $request->mode);
    //     }

    //     // Filter by date range
    //     if ($request->filled('date_from')) {
    //         $query->whereDate('reminder_date', '>=', $request->date_from);
    //     }
    //     if ($request->filled('date_to')) {
    //         $query->whereDate('reminder_date', '<=', $request->date_to);
    //     }

    //     // Sort
    //     $sortBy = $request->sort_by ?? 'reminder_date';
    //     $sortOrder = $request->sort_order ?? 'desc';
    //     $query->orderBy($sortBy, $sortOrder);

    //     // Pagination
    //     $perPage = $request->per_page ?? 10;
    //     $reminders = $query->latest()->paginate($perPage);

    //     // Add status counts
    //     $statusCounts = [
    //         'all' => Reminder::count(),
    //         'pending' => Reminder::where('status', 'pending')->count(),
    //         'completed' => Reminder::where('status', 'completed')->count(),
    //     ];

    //     return response()->json([
    //         'status' => true,
    //         'message' => 'Reminders retrieved successfully',
    //         'data' => $reminders,
    //         'status_counts' => $statusCounts
    //     ], 200);
    // }
    
     public function listReminders(Request $request)
    {
        $user = $request->user();
        $query = Reminder::with([
            'lead:id,lead_name,lead_mobile,lead_email,lead_value,lead_priority,status',
            'assignedStaff:id,staff_name,department_id'
        ]);
 
        // Filter by status (All, Pending, Completed)
        if ($request->filled('status')) {
            if ($request->status === 'pending') {
                $query->where('status', 'pending');
            } elseif ($request->status === 'completed') {
                $query->where('status', 'completed');
            }
        }
 
        // Search
        if ($request->filled('search')) {
            $search = $request->search;
            $query->where(function ($q) use ($search) {
                $q->where('title', 'like', "%{$search}%")
                    ->orWhere('description', 'like', "%{$search}%")
                    ->orWhereHas('lead', function ($leadQuery) use ($search) {
                        $leadQuery->where('lead_name', 'like', "%{$search}%")
                            ->orWhere('lead_mobile', 'like', "%{$search}%");
                    });
            });
        }
 
        // Filter by priority
        if ($request->filled('priority')) {
            $query->where('priority', $request->priority);
        }
 
        // Filter by mode
        if ($request->filled('mode')) {
            $query->where('mode', $request->mode);
        }
        if ($request->filled('department_id')) {
            $query->whereHas('assignedStaff', function ($q) use ($request) {
                $q->where('department_id', $request->department_id);
            });
        }
        if ($request->filled('staff_id')) {
            $query->where('assign_to', $request->staff_id);
        }
 
        // Filter by date range
        if ($request->filled('date_from')) {
            $query->whereDate('reminder_date', '>=', $request->date_from);
        }
        if ($request->filled('date_to')) {
            $query->whereDate('reminder_date', '<=', $request->date_to);
        }
 
        // Sort
        $sortBy = $request->sort_by ?? 'reminder_date';
        $sortOrder = $request->sort_order ?? 'desc';
        $query->orderBy($sortBy, $sortOrder);
 
        // Pagination
        $perPage = $request->per_page ?? 10;
        $reminders = $query->latest()->paginate($perPage);
 
        // Add status counts
        $statusCounts = [
            'all' => Reminder::count(),
            'pending' => Reminder::where('status', 'pending')->count(),
            'completed' => Reminder::where('status', 'completed')->count(),
        ];
 
        return response()->json([
            'status' => true,
            'message' => 'Reminders retrieved successfully',
            'data' => $reminders,
            'status_counts' => $statusCounts
        ], 200);
    }

    public function addReminder(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'title' => 'required|string|min:2|max:255',
            'lead_id' => 'required|exists:leads,id',
            'priority' => 'required|in:low,medium,high',
            'mode' => 'required|in:Call,WhatsApp,Visit,Email',
            'reminder_date' => 'required',
            'reminder_time' => 'required',
            'description' => 'nullable|string|max:1000',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'status' => false,
                'errors' => $validator->errors()
            ], 422);
        }

        try {
            $user = $request->user();

            $reminderDate = Carbon::parse($request->reminder_date)->toDateString();

            $reminderTime = Carbon::parse($request->reminder_time)->format('H:i');

            $reminder = Reminder::create([
                'title' => $request->title,
                'lead_id' => $request->lead_id,
                'priority' => $request->priority,
                'mode' => $request->mode,
                'reminder_date' => $reminderDate,
                'reminder_time' => $reminderTime,
                'description' => $request->description,
                'assign_to' => $user->staff_id ?? 0,
                'status' => 'pending',
                'created_by' => $user->staff_id ?? 1,
                'branch_id' => $user->branch_id ?? 1,
            ]);

            // Log reminder creation
            $this->logLeadHistory(
                $request->lead_id,
                'reminder_created',
                'reminder',
                null,
                null,
                ['reminder_id' => $reminder->id, 'title' => $reminder->title],
                "Reminder created: {$reminder->title}"
            );

            return response()->json([
                'status' => true,
                'message' => 'Reminder created successfully',
                'data' => $reminder->load('lead', 'assignedStaff')
            ], 201);

        } catch (\Exception $e) {
            return response()->json([
                'status' => false,
                'message' => 'Failed to create reminder: ' . $e->getMessage()
            ], 500);
        }
    }

    public function updateReminder(Request $request, $id)
    {
        $reminder = Reminder::find($id);

        if (!$reminder) {
            return response()->json([
                'status' => false,
                'message' => 'Reminder not found'
            ], 404);
        }

        $validator = Validator::make($request->all(), [
            'title' => 'sometimes|string|min:2|max:255',
            'priority' => 'sometimes|in:low,medium,high',
            'mode' => 'sometimes|in:Call,WhatsApp,Visit,Email',
            'reminder_date' => 'sometimes|date',
            'reminder_time' => 'sometimes|date_format:H:i',
            'description' => 'nullable|string|max:1000',
            'assign_to' => 'nullable|exists:staffs,id',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'status' => false,
                'errors' => $validator->errors()
            ], 422);
        }

        try {
            $user = $request->user();
            $updateData = [];

            if ($request->has('title')) $updateData['title'] = $request->title;
            if ($request->has('priority')) $updateData['priority'] = $request->priority;
            if ($request->has('mode')) $updateData['mode'] = $request->mode;
            if ($request->has('reminder_date')) $updateData['reminder_date'] = $request->reminder_date;
            if ($request->has('reminder_time')) $updateData['reminder_time'] = $request->reminder_time;
            if ($request->has('description')) $updateData['description'] = $request->description;
            if ($request->has('assign_to')) $updateData['assign_to'] = $user->staff_id ?? 0;

            $updateData['updated_by'] = $user->staff_id ?? 1;

            $reminder->update($updateData);

            return response()->json([
                'status' => true,
                'message' => 'Reminder updated successfully',
                'data' => $reminder->load('lead', 'assignedStaff')
            ], 200);

        } catch (\Exception $e) {
            return response()->json([
                'status' => false,
                'message' => 'Failed to update reminder: ' . $e->getMessage()
            ], 500);
        }
    }

    public function updateReminderStatus(Request $request, $id)
    {
        $validator = Validator::make($request->all(), [
            'status' => 'required|in:pending,completed,cancelled',
            'outcomes' => 'required_if:status,completed|string|nullable',
            'comments' => 'nullable|string',
            'schedule_next' => 'boolean',
            'next_title' => 'required_if:schedule_next,true|string|nullable',
            'next_mode' => 'required_if:schedule_next,true|string|in:Call,WhatsApp,Visit,Email|nullable',
            'next_description' => 'nullable|string',
            'next_date_time' => 'required_if:schedule_next,true|date|nullable',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'status' => false,
                'errors' => $validator->errors()
            ], 422);
        }

        $reminder = Reminder::find($id);

        if (!$reminder) {
            return response()->json([
                'status' => false,
                'message' => 'Reminder not found'
            ], 404);
        }

        try {
            DB::beginTransaction();

            $user = $request->user();
            $oldStatus = $reminder->status;

            $updateData = [
                'status' => $request->status,
                'updated_by' => $user->staff_id ?? 1,
            ];

            // Add outcomes and comments only for completed status
            if ($request->status === 'completed') {
                $updateData['outcomes'] = $request->outcomes;
                $updateData['comments'] = $request->comments;
                $updateData['completed_at'] = now();
            }

            $reminder->update($updateData);

            // Create next reminder if schedule_next is true
            $nextReminder = null;
            if ($request->schedule_next && $request->status === 'completed') {
                $nextDateTime = Carbon::parse($request->next_date_time);
                $nextReminderDate = $nextDateTime->toDateString();
                $nextReminderTime = $nextDateTime->format('H:i');

                $nextReminder = Reminder::create([
                    'title' => $request->next_title,
                    'lead_id' => $reminder->lead_id,
                    'priority' => $request->next_priority ?? $reminder->priority,
                    'mode' => $request->next_mode,
                    'reminder_date' => $nextReminderDate,
                    'reminder_time' => $nextReminderTime,
                    'description' => $request->next_description,
                    'assign_to' => $request->next_assign_to ?? $reminder->assign_to,
                    'status' => 'pending',
                    'created_by' => $user->staff_id ?? 1,
                    'branch_id' => $user->branch_id ?? $reminder->branch_id,
                ]);

                // Log next reminder creation
                $this->logLeadHistory(
                    $reminder->lead_id,
                    'reminder_created',
                    'reminder',
                    null,
                    null,
                    [
                        'reminder_id' => $nextReminder->id,
                        'title' => $nextReminder->title,
                        'parent_reminder_id' => $reminder->id
                    ],
                    "Next follow-up reminder created: {$nextReminder->title}"
                );
            }

            // Log status change
            $this->logLeadHistory(
                $reminder->lead_id,
                'reminder_status_changed',
                'reminder',
                $oldStatus,
                $request->status,
                [
                    'reminder_id' => $reminder->id,
                    'outcomes' => $request->outcomes,
                    'comments' => $request->comments,
                    'next_reminder_id' => $nextReminder?->id
                ],
                "Reminder status changed from {$oldStatus} to {$request->status}"
            );

            DB::commit();

            $statusText = [
                'pending' => 'Pending',
                'completed' => 'Completed',
                'cancelled' => 'Cancelled'
            ];

            $responseData = [
                'reminder' => $reminder,
                'status_text' => $statusText[$request->status] ?? 'Unknown'
            ];

            if ($nextReminder) {
                $responseData['next_reminder'] = $nextReminder;
                $responseData['message'] = 'Reminder completed and next follow-up scheduled successfully';
            } else {
                $responseData['message'] = 'Reminder status updated to ' . ($statusText[$request->status] ?? 'Unknown');
            }

            return response()->json([
                'status' => true,
                'message' => $responseData['message'],
                'data' => $responseData
            ], 200);

        } catch (\Exception $e) {
            DB::rollBack();

            return response()->json([
                'status' => false,
                'message' => 'Failed to update status: ' . $e->getMessage()
            ], 500);
        }
    }

    public function deleteReminder($id)
    {
        $reminder = Reminder::find($id);

        if (!$reminder) {
            return response()->json([
                'status' => false,
                'message' => 'Reminder not found'
            ], 404);
        }

        try {
            $reminder->delete();

            return response()->json([
                'status' => true,
                'message' => 'Reminder deleted successfully'
            ], 200);

        } catch (\Exception $e) {
            return response()->json([
                'status' => false,
                'message' => 'Failed to delete reminder: ' . $e->getMessage()
            ], 500);
        }
    }

    public function getReminder($id)
    {
        $reminder = Reminder::with(['lead', 'assignedStaff'])->find($id);

        if (!$reminder) {
            return response()->json([
                'status' => false,
                'message' => 'Reminder not found'
            ], 404);
        }

        return response()->json([
            'status' => true,
            'data' => $reminder
        ], 200);
    }
}
