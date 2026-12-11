<?php

namespace App\Http\Controllers\API\Settings;

use App\Http\Controllers\Controller;
use Illuminate\Support\Facades\Validator;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Carbon\Carbon;
use Illuminate\Support\Facades\DB;
use App\Models\User;
use App\Models\ShiftTime;

class ShiftTimesController extends Controller
{
    public function listShiftTime()
    {
        $shiftTimes = ShiftTime::where('status', '!=', 2)
            ->select('name', 'id', 'status', 'description', 'start_time', 'end_time')
            ->get();

        if ($shiftTimes->isEmpty()) {
            return response()->json([
                'status' => false,
                'message' => 'Shift Times not found'
            ], 404);
        }

        return response()->json([
            'status' => true,
            'message' => 'Shift Times retrieved successfully',
            'data' => $shiftTimes
        ], 200);
    }

    public function addShiftTime(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'name' => 'required|string|min:3|max:255',
            'start_time' => 'required',
            'end_time' => 'required',
            'description' => 'nullable|string',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'status' => false,
                'errors' => $validator->errors()
            ], 422);
        }

        try {
            $user = $request->user();

            // Convert time using Carbon
            $startTime = Carbon::parse($request->start_time)->format('H:i');
            $endTime = Carbon::parse($request->end_time)->format('H:i');

            // Validate time range
            if ($endTime <= $startTime) {
                return response()->json([
                    'status' => false,
                    'message' => 'End time must be after start time',
                ], 422);
            }

            // Check duplicate name
            $existingShift = ShiftTime::where('name', $request->name)->where('status', '!=', 2)->first();

            if ($existingShift) {
                return response()->json([
                    'status' => false,
                    'message' => 'Shift time already exists with this name',
                ], 409);
            }

            // Check overlapping time slots
            $overlappingShift = ShiftTime::where('status', 1)
                ->where(function($query) use ($startTime, $endTime) {
                    $query->whereBetween('start_time', [$startTime, $endTime])
                          ->orWhereBetween('end_time', [$startTime, $endTime])
                          ->orWhere(function($q) use ($startTime, $endTime) {
                              $q->where('start_time', '<=', $startTime)
                                ->where('end_time', '>=', $endTime);
                          });
                })->first();

            if ($overlappingShift) {
                return response()->json([
                    'status' => false,
                    'message' => 'Shift time overlaps with existing shift: ' . $overlappingShift->name,
                ], 409);
            }

            $shiftTime = ShiftTime::create([
                'name' => ucfirst($request->name),
                'start_time' => $startTime,
                'end_time' => $endTime,
                'description' => $request->description,
                'created_by' => $user->staff_id ?? 0,
            ]);

            return response()->json([
                'status' => true,
                'message' => 'Shift time created successfully',
                'data' => $shiftTime
            ], 200);

        } catch (\Exception $e) {
            return response()->json([
                'status' => false,
                'message' => 'Failed to create shift time',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    public function updateShiftTime(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'id' => 'required|exists:shift_times,id',
            'name' => 'required|string|min:3|max:255',
            'start_time' => 'required',
            'end_time' => 'required',
            'description' => 'nullable|string',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'status' => false,
                'errors' => $validator->errors()
            ], 422);
        }

        try {
            $user = $request->user();
            $id = $request->id;

            // Convert time using Carbon
            $startTime = Carbon::parse($request->start_time)->format('H:i');
            $endTime = Carbon::parse($request->end_time)->format('H:i');

            // Validate time range
            if ($endTime <= $startTime) {
                return response()->json([
                    'status' => false,
                    'message' => 'End time must be after start time',
                ], 422);
            }

            // Find shift time
            $shiftTime = ShiftTime::find($id);

            if (!$shiftTime) {
                return response()->json([
                    'status' => false,
                    'message' => 'Shift time not found'
                ], 404);
            }

            // Check duplicate name (exclude current)
            $existingShift = ShiftTime::where('name', $request->name)
                ->where('id', '!=', $id)
                ->first();

            if ($existingShift) {
                return response()->json([
                    'status' => false,
                    'message' => 'Another shift time already exists with this name',
                ], 409);
            }

            // Check overlapping time slots (exclude current)
            $overlappingShift = ShiftTime::where('status', 1)
                ->where('id', '!=', $id)
                ->where(function($query) use ($startTime, $endTime) {
                    $query->whereBetween('start_time', [$startTime, $endTime])
                          ->orWhereBetween('end_time', [$startTime, $endTime])
                          ->orWhere(function($q) use ($startTime, $endTime) {
                              $q->where('start_time', '<=', $startTime)
                                ->where('end_time', '>=', $endTime);
                          });
                })->first();

            if ($overlappingShift) {
                return response()->json([
                    'status' => false,
                    'message' => 'Shift time overlaps with existing shift: ' . $overlappingShift->name,
                ], 409);
            }

            // Update shift time
            $shiftTime->update([
                'name' => ucfirst($request->name),
                'start_time' => $startTime,
                'end_time' => $endTime,
                'description' => $request->description,
                'updated_by' => $user->staff_id ?? 0,
            ]);

            return response()->json([
                'status' => true,
                'message' => 'Shift time updated successfully',
                'data' => $shiftTime
            ], 200);

        } catch (\Exception $e) {
            return response()->json([
                'status' => false,
                'message' => 'Failed to update shift time',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    public function deleteShiftTime($id)
    {
        $shiftTime = ShiftTime::find($id);

        if (!$shiftTime) {
            return response()->json([
                'status' => false,
                'message' => 'Shift time not found'
            ], 404);
        }

        DB::beginTransaction();

        try {
            // Soft delete - set status to 2
            $shiftTime->status = 2;
            $shiftTime->save();

            DB::commit();

            return response()->json([
                'status' => true,
                'message' => 'Shift time deleted successfully'
            ], 200);

        } catch (\Exception $e) {
            DB::rollback();
            return response()->json([
                'status' => false,
                'message' => 'Failed to delete shift time: ' . $e->getMessage()
            ], 500);
        }
    }

    public function updateShiftTimeStatus(Request $request, $id)
    {
        $validator = Validator::make($request->all(), [
            'status' => 'required|in:0,1'
        ]);

        if ($validator->fails()) {
            return response()->json([
                'status' => false,
                'errors' => $validator->errors()
            ], 422);
        }

        $shiftTime = ShiftTime::find($id);

        if (!$shiftTime) {
            return response()->json([
                'status' => false,
                'message' => 'Shift time not found'
            ], 404);
        }

        $user = $request->user();

        $shiftTime->update([
            'status' => $request->status,
            'updated_by' => $user->staff_id ?? 1
        ]);

        return response()->json([
            'status' => true,
            'message' => 'Shift time status updated successfully',
            'data' => $shiftTime
        ], 200);
    }

    public function getActiveShiftTimes()
    {
        try {
            $shiftTimes = ShiftTime::where('status', 1)
                ->select('id', 'name', 'start_time', 'end_time')
                ->orderBy('start_time', 'asc')
                ->get();

            if ($shiftTimes->isEmpty()) {
                return response()->json([
                    'status' => false,
                    'message' => 'No active shift times found',
                    'data' => []
                ], 404);
            }

            return response()->json([
                'status' => true,
                'message' => 'Active shift times retrieved successfully',
                'data' => $shiftTimes
            ], 200);

        } catch (\Exception $e) {
            return response()->json([
                'status' => false,
                'message' => $e->getMessage()
            ], 500);
        }
    }

    public function getShiftTimeById($id)
    {
        try {
            $shiftTime = ShiftTime::where('id', $id)
                ->select('id', 'name', 'start_time', 'end_time', 'description', 'status')
                ->first();

            if (!$shiftTime) {
                return response()->json([
                    'status' => false,
                    'message' => 'Shift time not found',
                ], 404);
            }

            return response()->json([
                'status' => true,
                'message' => 'Shift time retrieved successfully',
                'data' => $shiftTime
            ], 200);

        } catch (\Exception $e) {
            return response()->json([
                'status' => false,
                'message' => $e->getMessage()
            ], 500);
        }
    }
}
