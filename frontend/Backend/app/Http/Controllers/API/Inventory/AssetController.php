<?php

namespace App\Http\Controllers\API\Inventory;

use App\Http\Controllers\Controller;
use Illuminate\Support\Facades\Validator;
use Illuminate\Http\Request;
use App\Models\Asset;
use App\Models\Room;
use App\Models\Department;
use App\Models\Staff;
use App\Models\MaintenanceHistory;
use App\Traits\MaintenanceAssetHistory;
use Carbon\Carbon;

class AssetController extends Controller
{
    use MaintenanceAssetHistory;

    public function listAssets(Request $request)
    {
        $user = $request->user();

        $query = Asset::with(['room', 'assignedStaff'])
            ->where('branch_id', $user->branch_id)
            ->where('status', '!=', 2); // Exclude deleted

        if ($request->filled('search')) {
            $search = $request->search;
            $query->where(function ($q) use ($search) {
                $q->where('asset_name', 'like', "%{$search}%")
                ->orWhere('category', 'like', "%{$search}%")
                ->orWhereHas('room', function ($roomQuery) use ($search) {
                    $roomQuery->where('name', 'like', "%{$search}%");
                });
            });
        }

        if ($request->filled('status')) {
            $statusMap = [
                'Working' => 0,
                'UnderMaintenance' => 1,
                'Scrapped' => 3
            ];
            $statusValue = $statusMap[$request->status] ?? null;
            if ($statusValue !== null) {
                $query->where('status', $statusValue);
            }
        }

        if ($request->filled('category')) {
            $query->where('category', $request->category);
        }

        // ✅ Calculate total purchase value (excluding scrapped assets)
        $totalPurchaseValue = Asset::where('branch_id', $user->branch_id)
            ->where('status', '!=', 2)
            ->where('status', '!=', 3) // Exclude scrapped assets
            ->sum('purchase_value');

        // ✅ Calculate total purchase value for scrapped assets (status = 3)
        $scrappedPurchaseValue = Asset::where('branch_id', $user->branch_id)
            ->where('status', '!=', 2)
            ->where('status', 3) // Only scrapped assets
            ->sum('purchase_value');

        // ✅ Calculate count of assets by status
        $statusCounts = [
            'total' => Asset::where('branch_id', $user->branch_id)
                ->where('status', '!=', 2)
                ->count(),
            'working' => Asset::where('branch_id', $user->branch_id)
                ->where('status', 0)
                ->where('status', '!=', 2)
                ->count(),
            'under_maintenance' => Asset::where('branch_id', $user->branch_id)
                ->where('status', 1)
                ->where('status', '!=', 2)
                ->count(),
            'scrapped' => Asset::where('branch_id', $user->branch_id)
                ->where('status', 3)
                ->where('status', '!=', 2)
                ->count(),
        ];

        $perPage = $request->per_page ?? 25;

        $assets = $query
            ->orderBy('created_at', 'desc')
            ->paginate($perPage);

        $transformedItems = $assets->map(function ($asset) {
            return [
                'id' => (string)$asset->id,
                'asset_name' => $asset->asset_name,
                'category' => $asset->category,
                'room' => $asset->room ? $asset->room->name : 'N/A',
                'room_id' => (string)$asset->room_id,
                'purchase_date' => $asset->purchase_date,
                'status' => $asset->status,
                'status_text' => $this->getStatusText($asset->status),
                'purchase_value' => $asset->purchase_value,
                'warranty' => $asset->warranty,
                'description' => $asset->description,
                'assigned_to' => $asset->assignedStaff?->staff_name ?? 'Not Assigned',
                'created_at' => $asset->created_at,
                'updated_at' => $asset->updated_at
            ];
        });

        return response()->json([
            'status' => 200,
            'message' => 'Assets list retrieved successfully',
            'data' => [
                'current_page' => $assets->currentPage(),
                'last_page' => $assets->lastPage(),
                'per_page' => $assets->perPage(),
                'total' => $assets->total(),
                'next_page_url' => $assets->nextPageUrl(),
                'prev_page_url' => $assets->previousPageUrl(),
                'items' => $transformedItems,
                // ✅ Add summary data
                'summary' => [
                    'total_purchase_value' => (float)$totalPurchaseValue,
                    'scrapped_purchase_value' => (float)$scrappedPurchaseValue,
                    'active_purchase_value' => (float)($totalPurchaseValue - $scrappedPurchaseValue),
                    'status_counts' => $statusCounts,
                ]
            ]
        ], 200);
    }



    public function createAsset(Request $request)
    {
        try {
            $user = $request->user();

            $validator = Validator::make($request->all(), [
                'asset_name' => 'required|string|max:255',
                'category' => 'required|string',
                'room_id' => 'required|exists:rooms,id',
                'purchase_date' => 'required|date',
                'warranty' => 'nullable|numeric|min:0',
                'description' => 'nullable|string'
            ]);

            if ($validator->fails()) {
                return response()->json([
                    'status' => 422,
                    'message' => 'Validation failed',
                    'errors' => $validator->errors()
                ], 422);
            }

            // Parse date
            $purchaseDate = Carbon::parse($request->purchase_date)->format('Y-m-d');

            // Create asset
            $asset = Asset::create([
                'asset_name' => $request->asset_name,
                'category' => $request->category,
                'room_id' => $request->room_id,
                'purchase_date' => $purchaseDate,
                'purchase_value' => $request->purchase_value ?? null,
                'warranty' => $request->warranty ?? null,
                'description' => $request->description ?? null,
                'branch_id' => $user->branch_id,
                'created_by' => $user->staff_id,
            ]);

            // Log creation
            if (method_exists($this, 'addMaintenanceHistory')) {
                $this->addMaintenanceHistory(
                    $asset->id,
                    'Asset Created',
                    null,
                    null,
                    null,
                    "Asset '{$asset->asset_name}' was created"
                );
            }

            $asset->load('room');

            return response()->json([
                'status' => 200,
                'message' => 'Asset created successfully',
                'data' => [
                    'id' => (string)$asset->id,
                    'asset_name' => $asset->asset_name,
                    'category' => $asset->category,
                    'room' => $asset->room ? $asset->room->name : 'N/A',
                    'room_id' => (string)$asset->room_id,
                    'purchase_date' => $asset->purchase_date,
                    'purchase_value' => $asset->purchase_value,
                    'status' => $asset->status,
                    'status_text' => $this->getStatusText($asset->status),
                    'warranty' => $asset->warranty,
                    'description' => $asset->description
                ]
            ], 200);

        } catch (\Exception $e) {

            return response()->json([
                'status' => 500,
                'message' => 'Failed to create asset: ' . $e->getMessage()
            ], 500);
        }
    }

    public function updateAsset(Request $request, $id)
    {
        $asset = Asset::find($id);

        if (!$asset) {
            return response()->json([
                'status' => 404,
                'message' => 'Asset not found'
            ], 404);
        }

        $validator = Validator::make($request->all(), [
            'asset_name' => 'sometimes|string|max:255',
            'category' => 'sometimes|string',
            'room_id' => 'sometimes|exists:rooms,id',
            'purchase_date' => 'sometimes|date',
            'status' => 'sometimes|in:0,1,2,3',
            'warranty' => 'nullable|numeric|min:0',
            'description' => 'nullable|string'
        ]);

        if ($validator->fails()) {
            return response()->json([
                'status' => 422,
                'message' => 'Validation failed',
                'errors' => $validator->errors()
            ], 422);
        }

        // Track changes and update asset
        $updateData = [];

        // Handle asset_name
        if ($request->has('asset_name') && $request->asset_name != $asset->asset_name) {
            $this->logFieldUpdate(
                $asset->id,
                'asset_name',
                $asset->asset_name,
                $request->asset_name
            );
            $updateData['asset_name'] = $request->asset_name;
        }

        // Handle category
        if ($request->has('category') && $request->category != $asset->category) {
            $this->logFieldUpdate(
                $asset->id,
                'category',
                $asset->category,
                $request->category
            );
            $updateData['category'] = $request->category;
        }

        // Handle room_id
        if ($request->has('room_id') && $request->room_id != $asset->room_id) {
            $oldRoom = Room::find($asset->room_id);
            $newRoom = Room::find($request->room_id);
            $this->logFieldUpdate(
                $asset->id,
                'room',
                $oldRoom ? $oldRoom->name : 'N/A',
                $newRoom ? $newRoom->name : 'N/A'
            );
            $updateData['room_id'] = $request->room_id;
        }

        // Handle purchase_date - FIXED VERSION
        if ($request->has('purchase_date')) {
            try {
                // Parse and format the date correctly
                $newDate = Carbon::parse($request->purchase_date)->format('Y-m-d');
                $oldDate = $asset->purchase_date
                    ? Carbon::parse($asset->purchase_date)->format('Y-m-d')
                    : null;

                if ($newDate !== $oldDate) {
                    $this->logFieldUpdate(
                        $asset->id,
                        'purchase_date',
                        $oldDate,
                        $newDate
                    );
                }

                // IMPORTANT: Update the asset with formatted date
                $updateData['purchase_date'] = $newDate;

            } catch (\Exception $e) {

                return response()->json([
                    'status' => 422,
                    'message' => 'Invalid date format',
                    'error' => $e->getMessage()
                ], 422);
            }
        }
         // Handle purchase_value
        if ($request->has('purchase_value') && $request->purchase_value != $asset->purchase_value) {
            $this->logFieldUpdate(
                $asset->id,
                'purchase_value',
                $asset->purchase_value,
                $request->purchase_value
            );
            $updateData['purchase_value'] = $request->purchase_value;
        }

        // Handle warranty
        if ($request->has('warranty') && $request->warranty != $asset->warranty) {
            $this->logFieldUpdate(
                $asset->id,
                'warranty',
                $asset->warranty,
                $request->warranty
            );
            $updateData['warranty'] = $request->warranty;
        }

        // Handle description
        if ($request->has('description') && $request->description != $asset->description) {
            $this->logFieldUpdate(
                $asset->id,
                'description',
                $asset->description,
                $request->description
            );
            $updateData['description'] = $request->description;
        }

        // Handle status change
        if ($request->has('status') && $request->status != $asset->status) {
            $this->logStatusChange(
                $asset->id,
                $asset->status,
                $request->status,
                $request->maintenance_reason ?? 'Status updated'
            );
            $updateData['status'] = $request->status;
        }

        // Apply all updates
        if (!empty($updateData)) {
            $asset->update($updateData);
        }

        $asset->load('room');

        return response()->json([
            'status' => 200,
            'message' => 'Asset updated successfully',
            'data' => [
                'id' => (string)$asset->id,
                'asset_name' => $asset->asset_name,
                'category' => $asset->category,
                'room' => $asset->room ? $asset->room->name : 'N/A',
                'room_id' => (string)$asset->room_id,
                'purchase_date' => $asset->purchase_date,
                'status' => $asset->status,
                'status_text' => $this->getStatusText($asset->status),
                'warranty' => $asset->warranty,
                'description' => $asset->description
            ]
        ], 200);
    }

    public function getMaintenanceHistoryById(Request $request, $id)
    {
        $user = $request->user();

        $asset = Asset::where('branch_id', $user->branch_id)
            ->where('id', $id)
            ->first();

        if (!$asset) {
            return response()->json([
                'status' => 404,
                'message' => 'Asset not found'
            ], 404);
        }

        $history = MaintenanceHistory::with('changedBy')
            ->where('asset_id', $id)
            ->where('branch_id', $user->branch_id)
            ->orderBy('created_at', 'desc')
            ->get();

        $formattedHistory = $history->map(function ($item) {
            return [
                'id' => $item->id,
                'asset_id' => (string)$item->asset_id,
                'changed_by' => $item->changed_by,
                'changed_by_name' => $item->changedBy ? $item->changedBy->staff_name : 'System',
                'action' => $item->action,
                'field_name' => $item->field_name,
                'old_value' => $item->old_value,
                'new_value' => $item->new_value,
                'reason' => $item->reason,
                'created_at' => $item->created_at,
                'formatted_date' => $item->created_at ? Carbon::parse($item->created_at)->format('d M Y') : null,
                'formatted_time' => $item->created_at ? Carbon::parse($item->created_at)->format('h:i A') : null,
                'formatted_datetime' => $item->created_at ? Carbon::parse($item->created_at)->format('d M Y h:i A') : null
            ];
        });

        return response()->json([
            'status' => 200,
            'message' => 'Maintenance history retrieved successfully',
            'data' => [
                'asset' => [
                    'id' => (string)$asset->id,
                    'asset_name' => $asset->asset_name,
                    'category' => $asset->category,
                    'status' => $asset->status,
                    'status_text' => $this->getStatusText($asset->status)
                ],
                'history' => $formattedHistory
            ]
        ], 200);
    }

    private function getStatusText($status)
    {
        switch ($status) {
            case 0: return 'Working';
            case 1: return 'UnderMaintenance';
            case 2: return 'Deleted';
            case 3: return 'Scrapped';
            default: return 'Unknown';
        }
    }

    public function assignAsset(Request $request, $id)
    {
        $user = $request->user();

        $asset = Asset::find($id);

        if (!$asset) {
            return response()->json([
                'status' => 404,
                'message' => 'Asset not found'
            ], 404);
        }

        $validator = Validator::make($request->all(), [
            'staff_id' => 'required|exists:staffs,id',
            'department_id' => 'required|exists:departments,id'
        ]);

        if ($validator->fails()) {
            return response()->json([
                'status' => 422,
                'message' => 'Validation failed',
                'errors' => $validator->errors()
            ], 422);
        }

        $oldStaff = $asset->staff_id;
        $asset->staff_id = $request->staff_id;
        $asset->department_id = $request->department_id;
        $asset->assigned_date = Carbon::now();
        $asset->save();

        // Get staff name for logging
        $staff = Staff::find($request->staff_id);
        $staffName = $staff ? $staff->staff_name : 'Unknown';

        // Log assignment
        if (method_exists($this, 'addMaintenanceHistory')) {
            $this->addMaintenanceHistory(
                $asset->id,
                'Asset Assigned',
                'staff_id',
                $oldStaff,
                $request->staff_id,
                "Asset '{$asset->asset_name}' was assigned to {$staffName}"
            );
        }

        return response()->json([
            'status' => 200,
            'message' => 'Asset assigned successfully',
            'data' => [
                'id' => (string)$asset->id,
                'asset_name' => $asset->asset_name,
                'staff_id' => (string)$asset->staff_id,
                'department_id' => (string)$asset->department_id,
                'assigned_date' => $asset->assigned_date
            ]
        ], 200);
    }

     public function departmentList(Request $request)
    {
        $user = $request->user();

        $departments = Department::where('status', 0)
            ->select('id', 'name')
            ->get();

        if ($departments->isEmpty()) {
            return response()->json([
                'status' => 200,
                'message' => 'No departments found',
                'data' => []
            ], 200);
        }

        return response()->json([
            'status' => 200,
            'message' => 'Department list retrieved successfully',
            'data' => $departments
        ], 200);
    }

     public function staffListByDepartment(Request $request, $departmentId)
    {
        $user = $request->user();

         $staff = Staff::where('status', 0)
            ->where('branch_ids', $user->branch_id)
            ->where('department_id', $departmentId)
            ->select('id', 'staff_name', 'staff_mobile')
            ->get();



        return response()->json([
            'status' => 200,
            'message' => 'Staff list retrieved successfully',
            'data' => [
                'items' => $staff,
            ]
        ], 200);
    }
}
