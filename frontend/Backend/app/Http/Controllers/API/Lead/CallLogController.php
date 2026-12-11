<?php

namespace App\Http\Controllers\API\Lead;

use App\Http\Controllers\Controller;
use Illuminate\Support\Facades\Validator;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use App\Models\Lead;
use App\Models\CallLog;
use Illuminate\Support\Facades\Hash;
use App\Models\LeadSource;
use Carbon\Carbon;

class CallLogController extends Controller
{
    // public function listCallLog(Request $request)
    // {
    //     $user = $request->user();
 
    //     // Base query for dashboard (no call_type filter)
    //     $dashboardQuery = CallLog::with([
    //         'leads:id,lead_name,lead_mobile',
    //         'staffs:id,staff_name,staff_mobile,department_id',
    //     ])
    //     ->where('branch_id', $user->branch_id)
    //     // ->where('staff_id', $user->staff_id)
    //      ->whereNotIn('status', [2]);
 
    //     // Get dashboard statistics from base query (unfiltered by call_type)
    //     $dashboardStats = $this->getDashboardStats(clone $dashboardQuery);
 
    //     // Query for list with filters
    //     $listQuery = CallLog::with([
    //         'leads:id,lead_name,lead_mobile',
    //     ])
    //     ->where('branch_id', $user->branch_id)
    //     // ->where('staff_id', $user->staff_id)
    //     ->where('status', '!=', 2);
 
    //     // Apply call_type filter ONLY to the list, not to dashboard
    //     if ($request->filled('call_type') && $request->call_type !== 'all') {
    //         $callType = $request->call_type;
 
    //         // Validate call type to only allow valid values
    //         $validCallTypes = ['outgoing', 'incoming', 'missed', 'rejected', 'not_answered'];
    //         if (in_array($callType, $validCallTypes)) {
    //             $listQuery->where('call_type', $callType);
    //         }
    //     }
    //     if ($request->filled('department_id')) {
    //         $listQuery->whereHas('staffs', function ($q) use ($request) {
    //             $q->where('department_id', $request->department_id);
    //         });
    //     }
 
    //     if ($request->filled('staff_id')) {
    //         $listQuery->where('staff_id', $request->staff_id);
    //     }
 
    //      // Filter by date range
    //     if ($request->filled('date_from')) {
    //         $listQuery->whereDate('call_startdate', '>=', $request->date_from);
    //     }
    //     if ($request->filled('date_to')) {
    //         $listQuery->whereDate('call_startdate', '<=', $request->date_to);
    //     }
 
 
    //     // Apply search filter to list only
    //     if ($request->filled('search')) {
    //         $search = $request->search;
 
    //         $listQuery->where(function ($q) use ($search) {
 
    //             $q->where('call_number', 'like', "%{$search}%")
 
    //             ->orWhereHas('leads', function ($s) use ($search) {
    //                 $s->where('lead_mobile', 'like', "%{$search}%")
    //                 ->orWhere('lead_name', 'like', "%{$search}%");
    //             })
 
    //             ->orWhereHas('staffs', function ($s) use ($search) {
    //                 $s->where('staff_name', 'like', "%{$search}%")
    //                 ->orWhere('staff_mobile', 'like', "%{$search}%");
    //             });
 
    //         });
    //     }
 
    //     // PAGINATION for list
    //     $perPage = $request->per_page ?? 25;
 
    //     $callLogs = $listQuery
    //         ->select(
    //             'id',
    //             'staff_id',
    //             'lead_id',
    //             'country_code',
    //             'call_number',
    //             'call_enddate',
    //             'call_duration',
    //             'call_type',
    //             'status',
    //             'branch_id',
    //         )
    //         ->latest()
    //         ->paginate($perPage);
 
    //     // Transform the data
    //     $transformedLeads = $callLogs->map(function ($callLog) {
    //         return [
    //             'id' => $callLog->id,
    //             'lead_id' => $callLog->lead_id,
    //             'lead_name' => $callLog->leads->lead_name ?? $callLog->lead_name ?? "Unknown",
    //             'lead_mobile' => $callLog->leads->lead_mobile ?? $callLog->lead_mobile ?? $callLog->call_number ?? "Unknown",
    //             'call_date' => $callLog->call_enddate ? date('d-M-Y', strtotime($callLog->call_enddate)) : 00,
    //             'call_duration' => $this->formatDuration($callLog->call_duration),
    //             'call_type' => $callLog->call_type ?? "Unknown",
    //             'status' => $callLog->status,
    //             'call_number' => $callLog->call_number,
    //             'staff_name' => $callLog->staffs->staff_name ?? "N/A", // Add this line
    //         ];
    //     });
 
    //     return response()->json([
    //         'status' => 200,
    //         'message' => 'Call Log list fetched successfully',
    //         'data' => [
    //             'current_page' => $callLogs->currentPage(),
    //             'last_page' => $callLogs->lastPage(),
    //             'per_page' => $callLogs->perPage(),
    //             'total' => $callLogs->total(),
    //             'next_page' => $callLogs->nextPageUrl(),
    //             'prev_page' => $callLogs->previousPageUrl(),
    //             'leads' => $transformedLeads,
    //             'dashboard' => $dashboardStats, // This shows ALL data, not filtered
    //         ]
    //     ], 200);
    // }
    
    public function listCallLog(Request $request)
    {
        $user = $request->user();
 
        // Base query for dashboard (no call_type filter)
        $dashboardQuery = CallLog::with([
            'leads:id,lead_name,lead_mobile',
            'staffs:id,staff_name,staff_mobile,department_id',
        ])
        ->where('branch_id', $user->branch_id)
        ->whereNotIn('status', [2]);
 
        // Query for list with filters
        $listQuery = CallLog::with([
            'leads:id,lead_name,lead_mobile',
        ])
        ->where('branch_id', $user->branch_id)
        ->where('status', '!=', 2);
 
        // Apply call_type filter ONLY to the list, not to dashboard
        if ($request->filled('call_type') && $request->call_type !== 'all') {
            $callType = $request->call_type;
            $validCallTypes = ['outgoing', 'incoming', 'missed', 'rejected', 'not_answered'];
            if (in_array($callType, $validCallTypes)) {
                $listQuery->where('call_type', $callType);
            }
        }
 
        if ($request->filled('department_id')) {
            $listQuery->whereHas('staffs', function ($q) use ($request) {
                $q->where('department_id', $request->department_id);
            });
        }
 
        if ($request->filled('staff_id')) {
            $listQuery->where('staff_id', $request->staff_id);
        }
 
        // Filter by date range
        if ($request->filled('date_from')) {
            $listQuery->whereDate('call_startdate', '>=', $request->date_from);
        }
        if ($request->filled('date_to')) {
            $listQuery->whereDate('call_startdate', '<=', $request->date_to);
        }
 
        // Apply search filter to list only
        if ($request->filled('search')) {
            $search = $request->search;
            $listQuery->where(function ($q) use ($search) {
                $q->where('call_number', 'like', "%{$search}%")
                    ->orWhereHas('leads', function ($s) use ($search) {
                        $s->where('lead_mobile', 'like', "%{$search}%")
                            ->orWhere('lead_name', 'like', "%{$search}%");
                    })
                    ->orWhereHas('staffs', function ($s) use ($search) {
                        $s->where('staff_name', 'like', "%{$search}%")
                            ->orWhere('staff_mobile', 'like', "%{$search}%");
                    });
            });
        }
 
        // FIX: Apply all filters EXCEPT call_type to dashboard as well
        $dashboardQuery = clone $listQuery; // Copy the filtered query
 
        // Remove call_type filter from dashboard if it was applied
        // Since we want dashboard to show ALL call types
        if ($request->filled('call_type') && $request->call_type !== 'all') {
            // We need to remove the call_type filter from dashboard
            // Since we cloned $listQuery, we need to rebuild the dashboard query without call_type filter
            $dashboardQuery = CallLog::with([
                'leads:id,lead_name,lead_mobile',
                'staffs:id,staff_name,staff_mobile,department_id',
            ])
            ->where('branch_id', $user->branch_id)
            ->where('status', '!=', 2);
 
            // Apply ALL filters to dashboard EXCEPT call_type
            if ($request->filled('department_id')) {
                $dashboardQuery->whereHas('staffs', function ($q) use ($request) {
                    $q->where('department_id', $request->department_id);
                });
            }
 
            if ($request->filled('staff_id')) {
                $dashboardQuery->where('staff_id', $request->staff_id);
            }
 
            if ($request->filled('date_from')) {
                $dashboardQuery->whereDate('call_startdate', '>=', $request->date_from);
            }
            if ($request->filled('date_to')) {
                $dashboardQuery->whereDate('call_startdate', '<=', $request->date_to);
            }
 
            // Don't apply call_type filter to dashboard
            // Don't apply search filter to dashboard
        }
 
        // Get dashboard statistics from dashboard query (filtered by everything EXCEPT call_type)
        $dashboardStats = $this->getDashboardStats($dashboardQuery);
 
        // PAGINATION for list
        $perPage = $request->per_page ?? 25;
 
        $callLogs = $listQuery
            ->select(
                'id',
                'staff_id',
                'lead_id',
                'country_code',
                'call_number',
                'call_enddate',
                'created_at',
                'call_duration',
                'call_type',
                'status',
                'branch_id',
            )
            ->latest()
            ->paginate($perPage);
 
        // Transform the data
        $transformedLeads = $callLogs->map(function ($callLog) {
            return [
                'id' => $callLog->id,
                'lead_id' => $callLog->lead_id,
                'lead_name' => $callLog->leads->lead_name ?? $callLog->lead_name ?? "Unknown",
                'lead_mobile' => $callLog->leads->lead_mobile ?? $callLog->lead_mobile ?? $callLog->call_number ?? "Unknown",
                // 'call_date' => $callLog->call_enddate ? date('d-M-Y H:i:s', strtotime($callLog->call_enddate)) : '00-00-0000 00:00:00', // Fixed: Now includes date and time
                'call_date' => $callLog->created_at
                        ? date('d-M-Y h:i A', strtotime($callLog->created_at))
                        : '00-00-0000 00:00 AM',
                'call_duration' => $this->formatDuration($callLog->call_duration),
                'call_type' => $callLog->call_type ?? "Unknown",
                'status' => $callLog->status,
                'call_number' => $callLog->call_number,
                'staff_name' => $callLog->staffs->staff_name ?? "N/A",
            ];
        });
 
        return response()->json([
            'status' => 200,
            'message' => 'Call Log list fetched successfully',
            'data' => [
                'current_page' => $callLogs->currentPage(),
                'last_page' => $callLogs->lastPage(),
                'per_page' => $callLogs->perPage(),
                'total' => $callLogs->total(),
                'next_page' => $callLogs->nextPageUrl(),
                'prev_page' => $callLogs->previousPageUrl(),
                'leads' => $transformedLeads,
                'dashboard' => $dashboardStats, // Now this will update based on filters (except call_type)
            ]
        ], 200);
    }
    
    
     private function getDashboardStats($query)
    {
        $stats = (clone $query)->selectRaw("
            COUNT(*) as total_calls,
            SUM(CASE WHEN call_type = 'outgoing' THEN 1 ELSE 0 END) as total_outgoing,
            SUM(CASE WHEN call_type = 'incoming' THEN 1 ELSE 0 END) as total_incoming,
            SUM(CASE WHEN call_type = 'missed' THEN 1 ELSE 0 END) as total_missed,
            SUM(CASE WHEN call_type = 'rejected' THEN 1 ELSE 0 END) as total_rejected,
            SUM(CASE WHEN call_type = 'not_answered' THEN 1 ELSE 0 END) as total_not_answered
        ")->first();

        return [
            'total' => (int)($stats->total_calls ?? 0),
            'outgoing' => (int)($stats->total_outgoing ?? 0),
            'incoming' => (int)($stats->total_incoming ?? 0),
            'missed' => (int)($stats->total_missed ?? 0),
            'rejected' => (int)($stats->total_rejected ?? 0),
            'not_answered' => (int)($stats->total_not_answered ?? 0)
        ];
    }

    private function formatDuration($seconds)
    {
        if (!$seconds) return "0 sec";

        $minutes = floor($seconds / 60);
        $remainingSeconds = $seconds % 60;

        $parts = [];
        if ($minutes > 0) {
            $parts[] = $minutes . " min" . ($minutes > 1 ? "s" : "");
        }
        if ($remainingSeconds > 0) {
            $parts[] = $remainingSeconds . " sec" . ($remainingSeconds > 1 ? "s" : "");
        }

        return implode(" ", $parts);
    }
    // Add this method to your CallLogController.php

    public function getPreviousCallHistory(Request $request)
    {
        $user = $request->user();
        $leadId = $request->lead_id;
        $limit = $request->limit ?? 5;

        $previousCalls = CallLog::with(['leads:id,lead_name,lead_mobile'])
            ->where('branch_id', $user->branch_id)
            ->where('staff_id', $user->staff_id)
            ->where('lead_id', $leadId)
            ->whereNotIn('status', [2])
            ->orderBy('call_enddate', 'desc')
            ->limit($limit)
            ->get()
            ->map(function ($callLog) {
                return [
                    'id' => $callLog->id,
                    'lead_name' => $callLog->leads->lead_name ?? "Unknown",
                    'lead_mobile' => $callLog->leads->lead_mobile ?? $callLog->call_number,
                    'call_date' => $callLog->call_enddate ? date('d-M-Y h:i A', strtotime($callLog->call_enddate)) : null,
                    'call_duration' => $this->formatDuration($callLog->call_duration),
                    'call_type' => $callLog->call_type ?? "Unknown",
                    'status' => $callLog->status,
                    'call_number' => $callLog->call_number,
                ];
            });

        return response()->json([
            'status' => 200,
            'message' => 'Previous call history fetched successfully',
            'data' => $previousCalls
        ], 200);
    }
}
