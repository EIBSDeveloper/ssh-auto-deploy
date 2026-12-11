<?php

namespace App\Http\Controllers\API\Settings;

use App\Http\Controllers\Controller;
use Illuminate\Support\Facades\Validator;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use App\Models\LeadStatus;

class LeadStatusController extends Controller
{
    public function listLeadStatus()
    {
        $leadStatuses = LeadStatus::where('status', '!=', 2)
            ->select('id', 'name', 'bg_color', 'text_color', 'status', 'description')
            ->get();

        return response()->json([
            'status' => 200,
            'message' => 'Lead Status List successful',
            'data' => $leadStatuses
        ], 200);
    }

    public function addLeadStatus(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'name' => 'required|string|min:2|max:255',
            'bg_color' => 'nullable|string|max:20',
            'text_color' => 'nullable|string|max:20',
            'description' => 'nullable|string',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'status' => 422,
                'errors' => $validator->errors()
            ], 422);
        }

        try {
            $user = $request->user();

            // Check duplicate name
            $existingStatus = LeadStatus::where('name', $request->name)->where('status', '!=', 2)->first();

            if ($existingStatus) {
                return response()->json([
                    'status' => 409,
                    'message' => 'Lead Status already exists with this name',
                ], 409);
            }

            $leadStatus = LeadStatus::create([
                'name' => ucfirst($request->name),
                'bg_color' => $request->bg_color ?? '#FFFFFF',
                'text_color' => $request->text_color ?? '#000000',
                'description' => $request->description,
                'status' => 1,
                'created_by' => $user->staff_id ?? 0,
            ]);

            return response()->json([
                'status' => 200,
                'message' => 'Lead Status created successfully',
                'data' => $leadStatus
            ], 200);

        } catch (\Exception $e) {
            return response()->json([
                'status' => false,
                'message' => 'Failed to create Lead Status',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    public function updateLeadStatus(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'id' => 'required|exists:lead_statuses,id',
            'name' => 'required|string|min:2|max:255',
            'bg_color' => 'nullable|string|max:20',
            'text_color' => 'nullable|string|max:20',
            'description' => 'nullable|string',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'status' => 422,
                'errors' => $validator->errors()
            ], 422);
        }

        try {
            $user = $request->user();
            $id = $request->id;

            $leadStatus = LeadStatus::find($id);

            if (!$leadStatus) {
                return response()->json([
                    'status' => 404,
                    'message' => 'Lead Status not found'
                ], 404);
            }

            // Check duplicate name (exclude current)
            $existingStatus = LeadStatus::where('name', $request->name)
                ->where('id', '!=', $id)
                ->first();

            if ($existingStatus) {
                return response()->json([
                    'status' => 409,
                    'message' => 'Another Lead Status already exists with this name',
                ], 409);
            }

            $leadStatus->update([
                'name' => ucfirst($request->name),
                'bg_color' => $request->bg_color ?? $leadStatus->bg_color,
                'text_color' => $request->text_color ?? $leadStatus->text_color,
                'description' => $request->description,
                'updated_by' => $user->staff_id ?? 0,
            ]);

            return response()->json([
                'status' => 200,
                'message' => 'Lead Status updated successfully',
                'data' => $leadStatus
            ], 200);

        } catch (\Exception $e) {
            return response()->json([
                'status' => false,
                'message' => 'Failed to update Lead Status',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    public function deleteLeadStatus(Request $request, $id)
    {
        $leadStatus = LeadStatus::find($id);

        if (!$leadStatus) {
            return response()->json([
                'status' => false,
                'message' => 'Lead Status not found'
            ], 404);
        }

        DB::beginTransaction();

        try {
            $user = $request->user();

            $leadStatus->status = 2;
            $leadStatus->updated_by = $user->staff_id ?? 1;
            $leadStatus->save();

            DB::commit();

            return response()->json([
                'status' => true,
                'message' => 'Lead Status deleted successfully'
            ], 200);

        } catch (\Exception $e) {
            DB::rollback();
            return response()->json([
                'status' => false,
                'message' => 'Failed to delete Lead Status: ' . $e->getMessage()
            ], 500);
        }
    }

    public function updateLeadStatusStatus(Request $request, $id)
    {
        $request->validate([
            'status' => 'required|in:0,1'
        ]);

        $leadStatus = LeadStatus::find($id);
        $user = $request->user();

        if (!$leadStatus) {
            return response()->json([
                'status' => false,
                'message' => 'Lead Status not found'
            ], 404);
        }

        $leadStatus->update([
            'status' => $request->status,
            'updated_by' => $user->staff_id ?? 1
        ]);

        return response()->json([
            'status' => true,
            'message' => 'Lead Status updated successfully',
            'data' => $leadStatus
        ], 200);
    }

    public function activeLeadStatusList()
    {
        $leadStatuses = LeadStatus::where('status', 1)
            ->select('id', 'name', 'bg_color', 'text_color')
            ->get();

        return response()->json([
            'status' => 200,
            'message' => 'Active Lead Status List successful',
            'data' => $leadStatuses
        ], 200);
    }
}
