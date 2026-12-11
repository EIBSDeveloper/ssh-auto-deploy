<?php

namespace App\Http\Controllers\API\Inventory;

use App\Http\Controllers\Controller;
use Illuminate\Support\Facades\Validator;
use Illuminate\Http\Request;
use App\Models\Ticket;
use App\Models\Asset;

class TicketController extends Controller
{
    public function listTickets(Request $request)
    {
        $user = $request->user();

        $query = Ticket::where('branch_id', $user->branch_id)
            ->with(['assignedToStaff', 'staff','asset']); // Add relationships if needed

        // Apply search filter
        if ($request->filled('search')) {
            $search = $request->search;
            $query->where(function ($q) use ($search) {
                $q->where('ticket_name', 'like', "%{$search}%")
                ->orWhere('reason', 'like', "%{$search}%")
                ->orWhere('type', 'like', "%{$search}%");
            });
        }

        // Filter by status (convert string status to integer)
        if ($request->filled('status')) {
            $statusMap = [
                'Raised' => 0,
                'Assigned' => 1,
                'Inprogress' => 3,
                'Resolved' => 4
            ];

            $statusValue = $statusMap[$request->status] ?? null;

            if ($statusValue !== null) {
                $query->where('status', $statusValue);
            }
        }

        // Filter by type/category
        if ($request->filled('category')) {
            $query->where('type', $request->category);
        }

        // Filter by assigned staff
        if ($request->filled('assigned_to')) {
            $query->where('assigned_to', $request->assigned_to);
        }

        // Filter by date range
        if ($request->filled('from_date')) {
            $query->whereDate('created_at', '>=', $request->from_date);
        }

        if ($request->filled('to_date')) {
            $query->whereDate('created_at', '<=', $request->to_date);
        }

        // PAGINATION
        $perPage = $request->per_page ?? 25;

        // Validate per_page to prevent abuse
        $perPage = min(max($perPage, 1), 100); // Between 1 and 100

        $tickets = $query
            ->orderBy('created_at', 'desc')
            ->paginate($perPage);

        // Transform the data to match frontend expectations
        // Fix: Convert items array to collection using collect()
        $transformedItems = collect($tickets->items())->map(function($ticket) {
            return [
                'id' => $ticket->id,
                'ticket_name' => $ticket->ticket_name,
                'ticket' => $ticket->ticket_name, // For compatibility
                'type' => $ticket->type,
                'reason' => $ticket->reason,
                'status' => $this->getStatusString($ticket->status),
                'assigned_to' => $ticket->assigned_to ? optional($ticket->assignedToStaff)->staff_name : null,
                'staff_pic' => $ticket->assigned_to ? optional($ticket->assignedToStaff)->staff_pic : null,
                'created_by' => optional($ticket->createdByStaff)->name,
                'created_at' => $ticket->created_at ? $ticket->created_at->toDateString() : null,
                'date' => $ticket->created_at ? $ticket->created_at->toDateString() : null, // For compatibility
                'asset' => $ticket->asset_id ? 'Asset #' . $ticket->asset_id : null,
                'staff_name' => $ticket->staff_id ? optional($ticket->staff)->staff_name : null,
                'asset_name' => $ticket->asset_id ? optional($ticket->asset)->asset_name : null,
            ];
        });

        return response()->json([
            'status' => 200,
            'message' => 'Tickets list retrieved successfully',
            'data' => [
                'current_page' => $tickets->currentPage(),
                'last_page' => $tickets->lastPage(),
                'per_page' => $tickets->perPage(),
                'total' => $tickets->total(),
                'next_page_url' => $tickets->nextPageUrl(),
                'prev_page_url' => $tickets->previousPageUrl(),
                'items' => $transformedItems
            ]
        ], 200);
    }

    // Helper method to convert status integer to string
    private function getStatusString($status)
    {
        $statusMap = [
            0 => 'Raised',
            1 => 'Assigned',
            2 => 'Deleted',
            3 => 'Inprogress',
            4 => 'Resolved'
        ];

        return $statusMap[$status] ?? 'Unknown';
    }

    // Get ticket statistics
     public function getTicketStats(Request $request)
    {
        $user = $request->user();

        $stats = [
            'total' => Ticket::where('branch_id', $user->branch_id)
                ->where('status', '!=', 2) // Exclude deleted
                ->count(),
            'raised' => Ticket::where('branch_id', $user->branch_id)
                ->where('status', 0)
                ->count(),
            'assigned' => Ticket::where('branch_id', $user->branch_id)
                ->where('status', 1)
                ->count(),
            'inprogress' => Ticket::where('branch_id', $user->branch_id)
                ->where('status', 3)
                ->count(),
            'resolved' => Ticket::where('branch_id', $user->branch_id)
                ->where('status', 4)
                ->count(),
        ];

        return response()->json([
            'status' => 200,
            'message' => 'Ticket statistics retrieved successfully',
            'data' => $stats
        ], 200);
    }

    // Update ticket status
    public function updateTicketStatus(Request $request, $id)
    {
        $validator = Validator::make($request->all(), [
            'status' => 'required|string|in:Raised,Assigned,Inprogress,Resolved'
        ]);

        if ($validator->fails()) {
            return response()->json([
                'status' => 422,
                'message' => 'Validation failed',
                'errors' => $validator->errors()
            ], 422);
        }

        $ticket = Ticket::where('id', $id)->first();

        if (!$ticket) {
            return response()->json([
                'status' => 404,
                'message' => 'Ticket not found'
            ], 404);
        }

        $statusMap = [
            'Raised' => 0,
            'Assigned' => 1,
            'Inprogress' => 3,
            'Resolved' => 4
        ];

        $newStatus = $statusMap[$request->status];
        $ticket->status = $newStatus;
        $ticket->save();

        return response()->json([
            'status' => 200,
            'message' => 'Ticket status updated successfully',
            'data' => [
                'id' => $ticket->id,
                'status' => $request->status
            ]
        ], 200);
    }

    // Improved assignTo method
    public function assignTo(Request $request, $id)
    {
        $validator = Validator::make($request->all(), [
            'staff_id' => 'required|exists:staffs,id',
            'department' => 'nullable|string'
        ]);

        if ($validator->fails()) {
            return response()->json([
                'status' => 422,
                'message' => 'Validation failed',
                'errors' => $validator->errors()
            ], 422);
        }

        $ticket = Ticket::find($id);

        if (!$ticket) {
            return response()->json([
                'status' => 404,
                'message' => 'Ticket not found'
            ], 404);
        }

        $ticket->assigned_to = $request->staff_id;
        $ticket->status = 1; // Set to Assigned status
        $ticket->updated_at = now();
        $ticket->save();

        return response()->json([
            'status' => 200,
            'message' => 'Ticket assigned successfully',
            'data' => [
                'id' => $ticket->id,
                'assigned_to' => $ticket->assigned_to,
                'status' => 'Assigned'
            ]
        ], 200);
    }

    // Improved createTicket method
    public function createTicket(Request $request)
    {
        $user = $request->user();

        $validator = Validator::make($request->all(), [
            'ticket_name' => 'required|string|max:255',
            'type' => 'required|string|in:staff,damaged_assets',
            'asset_id' => 'nullable|exists:assets,id',
            'staff_id' => 'nullable|exists:staff,id',
            'reason' => 'required|string|min:10|max:1000',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'status' => 422,
                'message' => 'Validation failed',
                'errors' => $validator->errors()
            ], 422);
        }

        // Ensure either asset_id or staff_id is provided based on type
        if ($request->type === 'damaged_assets' && !$request->asset_id) {
            return response()->json([
                'status' => 422,
                'message' => 'Asset ID is required for damaged assets type'
            ], 422);
        }

        if ($request->type === 'staff' && !$request->staff_id) {
            return response()->json([
                'status' => 422,
                'message' => 'Staff ID is required for staff type'
            ], 422);
        }

        $ticket = Ticket::create([
            'branch_id' => $user->branch_id,
            'type' => $request->type,
            'asset_id' => $request->asset_id,
            'staff_id' => $request->staff_id,
            'ticket_name' => $request->ticket_name,
            'reason' => $request->reason,
            'created_by' => $user->staff_id,
            'created_at' => now()
        ]);

        return response()->json([
            'status' => 201,
            'message' => 'Ticket created successfully',
            'data' => [
                'id' => $ticket->id,
                'ticket_name' => $ticket->ticket_name,
                'status' => 'Raised'
            ]
        ], 201);
    }

    // Add this function to your TicketController or appropriate controller

    public function getTicketsByAsset($assetId, Request $request)
    {
        $user = $request->user();

        // Verify the asset exists and belongs to the branch
        $asset = Asset::where('branch_id', $user->branch_id)
            ->where('id', $assetId)
            ->first();

        if (!$asset) {
            return response()->json([
                'status' => 404,
                'message' => 'Asset not found'
            ], 404);
        }

        // Get tickets associated with this asset
        $query = Ticket::where('branch_id', $user->branch_id)
            ->where('asset_id', $assetId)
            ->with(['assignedToStaff', 'staff', 'asset'])
            ->orderBy('created_at', 'desc');

        // Optional: Filter by status
        if ($request->filled('status')) {
            $statusMap = [
                'Raised' => 0,
                'Assigned' => 1,
                'Inprogress' => 3,
                'Resolved' => 4
            ];

            $statusValue = $statusMap[$request->status] ?? null;
            if ($statusValue !== null) {
                $query->where('status', $statusValue);
            }
        }

        // Pagination
        $perPage = $request->per_page ?? 25;
        $perPage = min(max($perPage, 1), 100);

        $tickets = $query->paginate($perPage);

        // Transform the data
        $transformedItems = collect($tickets->items())->map(function($ticket) {
            return [
                'id' => $ticket->id,
                'ticket_no' => $ticket->ticket_no ?? $ticket->id,
                'ticket_name' => $ticket->ticket_name,
                'ticket' => $ticket->ticket_name,
                'type' => $ticket->type,
                'category' => $ticket->type,
                'reason' => $ticket->reason,
                'description' => $ticket->reason,
                'status' => $this->getStatusString($ticket->status),
                'assigned_to' => $ticket->assigned_to ? optional($ticket->assignedToStaff)->staff_name : null,
                'assigned_to_name' => $ticket->assigned_to ? optional($ticket->assignedToStaff)->staff_name : null,
                'staff_pic' => $ticket->assigned_to ? optional($ticket->assignedToStaff)->staff_pic : null,
                'raised_by' => optional($ticket->staff)->staff_name ?? optional($ticket->createdByStaff)->staff_name,
                'created_by' => optional($ticket->staff)->staff_name ?? optional($ticket->createdByStaff)->staff_name,
                'created_at' => $ticket->created_at ? $ticket->created_at->toISOString() : null,
                'date' => $ticket->created_at ? $ticket->created_at->toDateString() : null,
                'asset_id' => $ticket->asset_id,
                'asset_name' => optional($ticket->asset)->asset_name,
                'staff_name' => $ticket->staff_id ? optional($ticket->staff)->staff_name : null,
            ];
        });

        return response()->json([
            'status' => 200,
            'message' => 'Tickets retrieved successfully for asset',
            'data' => [
                'current_page' => $tickets->currentPage(),
                'last_page' => $tickets->lastPage(),
                'per_page' => $tickets->perPage(),
                'total' => $tickets->total(),
                'items' => $transformedItems
            ]
        ], 200);
    }



}
