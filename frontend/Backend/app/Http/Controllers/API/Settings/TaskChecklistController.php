<?php

namespace App\Http\Controllers\API\Settings;

use App\Http\Controllers\Controller;
use Illuminate\Support\Facades\Validator;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Carbon\Carbon;
use Illuminate\Support\Facades\DB;
use App\Models\User;
use App\Models\TaskChecklist;
use Nette\Schema\Elements\Structure;

class TaskChecklistController extends Controller
{
    /**
     * List all active task checklists
     */
     public function listTaskChecklist()
    {
        $taskChecklists = TaskChecklist::where('status', '!=', 2)
            ->with('department:id,name') // Eager load department with specific fields
            ->select('id', 'name', 'department_id', 'status', 'description')
            ->get()
            ->map(function ($checklist) {
                return [
                    'id' => $checklist->id,
                    'name' => $checklist->name,
                    'department_id' => $checklist->department_id,
                    'department_name' => $checklist->department ? $checklist->department->name : null,
                    'status' => $checklist->status,
                    'description' => $checklist->description,
                ];
            });

        if ($taskChecklists->isEmpty()) {
            return response()->json([
                'status' => false,
                'message' => 'Task Checklists not found'
            ], 404);
        }

        return response()->json([
            'status' => 200,
            'message' => 'Task Checklists retrieved successfully',
            'data' => $taskChecklists
        ], 200);
    }


    /**
     * Add a new task checklist
     */
    public function addTaskChecklist(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'name' => 'required|string|min:3|max:255',
            'department_id' => 'required|integer',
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
            $existingChecklist = TaskChecklist::where('name', $request->name)
                ->where('status', '!=', 2)
                ->first();

            if ($existingChecklist) {
                return response()->json([
                    'status' => 409,
                    'message' => 'Task checklist already exists with this name',
                ], 409);
            }

            $taskChecklist = TaskChecklist::create([
                'name' => ucfirst($request->name),
                'department_id' => $request->department_id,
                'description' => $request->description,
                'created_by' => $user->staff_id ?? 0,
            ]);

            return response()->json([
                'status' => 200,
                'message' => 'Task checklist created successfully',
                'data' => $taskChecklist
            ], 200);

        } catch (\Exception $e) {
            return response()->json([
                'status' => false,
                'message' => 'Failed to create task checklist',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Update an existing task checklist
     */
    public function updateTaskChecklist(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'id' => 'required|integer|exists:task_checklists,id',
            'name' => 'required|string|min:3|max:255',
            'department_id' => 'required|integer',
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

            // Find task checklist
            $taskChecklist = TaskChecklist::find($id);

            if (!$taskChecklist) {
                return response()->json([
                    'status' => 404,
                    'message' => 'Task checklist not found'
                ], 404);
            }

            // Check duplicate name (exclude current record)
            $existingChecklist = TaskChecklist::where('name', $request->name)
                ->where('id', '!=', $id)
                ->where('status', '!=', 2)
                ->first();

            if ($existingChecklist) {
                return response()->json([
                    'status' => 409,
                    'message' => 'Another task checklist already exists with this name',
                ], 409);
            }

            // Update task checklist
            $taskChecklist->update([
                'name' => ucfirst($request->name),
                'department_id' => $request->department_id,
                'description' => $request->description,
                'updated_by' => $user->staff_id ?? 0,
            ]);

            return response()->json([
                'status' => 200,
                'message' => 'Task checklist updated successfully',
                'data' => $taskChecklist
            ], 200);

        } catch (\Exception $e) {
            return response()->json([
                'status' => false,
                'message' => 'Failed to update task checklist',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Delete (soft delete) a task checklist
     */
    public function deleteTaskChecklist(Request $request, $id)
    {
        $taskChecklist = TaskChecklist::find($id);

        if (!$taskChecklist) {
            return response()->json([
                'status' => false,
                'message' => 'Task checklist not found'
            ], 404);
        }

        try {
            $user = $request->user();

            // Soft delete by updating status
            $taskChecklist->status = 2;
            $taskChecklist->updated_by = $user->staff_id ?? 1;
            $taskChecklist->save();

            return response()->json([
                'status' => true,
                'message' => 'Task checklist deleted successfully'
            ], 200);

        } catch (\Exception $e) {
            return response()->json([
                'status' => false,
                'message' => 'Failed to delete task checklist: ' . $e->getMessage()
            ], 500);
        }
    }

    /**
     * Update task checklist status
     */
    public function updateTaskChecklistStatus(Request $request, $id)
    {
        $request->validate([
            'status' => 'required|in:0,1'
        ]);

        $taskChecklist = TaskChecklist::find($id);
        $user = $request->user();

        if (!$taskChecklist) {
            return response()->json([
                'status' => false,
                'message' => 'Task checklist not found'
            ], 404);
        }

        $taskChecklist->update([
            'status' => $request->status,
            'updated_by' => $user->staff_id ?? 1
        ]);

        return response()->json([
            'status' => true,
            'message' => 'Task checklist status updated successfully',
            'data' => $taskChecklist
        ], 200);
    }

    /**
     * List active task checklists for dropdown/selection
     */
    public function taskChecklistList()
    {
        $taskChecklists = TaskChecklist::where('status', 0)
            ->select('name', 'id')
            ->get();

        if (!$taskChecklists) {
            return response()->json([
                'status' => false,
                'message' => 'Task checklists not found'
            ], 401);
        }

        return response()->json([
            'status' => 200,
            'message' => 'Task checklists retrieved successfully',
            'data' => $taskChecklists
        ], 200);
    }
}
