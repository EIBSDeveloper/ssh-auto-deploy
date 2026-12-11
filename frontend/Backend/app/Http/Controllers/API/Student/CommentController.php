<?php
// app/Http/Controllers/API/Student/CommentController.php

namespace App\Http\Controllers\API\Student;

use App\Http\Controllers\Controller;
use App\Models\StudentComment;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Facades\Auth;

class CommentController extends Controller
{
    // Get all comments for a student
    public function index($studentId)
    {
        try {
            $comments = StudentComment::with(['createdBy' => function($query) {
                $query->select('id', 'staff_name', 'staff_pic');
            }])
            ->where('student_id', $studentId)
            ->where('status', 1)
            ->orderBy('created_at', 'desc')
            ->get();

            return response()->json([
                'status' => 200,
                'message' => 'Comments retrieved successfully',
                'data' => $comments
            ]);
        } catch (\Exception $e) {
            return response()->json([
                'status' => 500,
                'message' => 'Failed to retrieve comments',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    // Create a new comment
    public function store(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'student_id' => 'required|exists:students,id',
            'comment' => 'required|string|max:5000',
            'is_task_check' => 'boolean'
        ]);

        if ($validator->fails()) {
            return response()->json([
                'status' => 422,
                'errors' => $validator->errors()
            ], 422);
        }

        try {
            $user = Auth::user();

            $comment = StudentComment::create([
                'student_id' => $request->student_id,
                'comment' => $request->comment,
                'is_task_check' => $request->is_task_check ?? false,
                'created_by' => $user->staff_id ?? null,
                'status' => 1
            ]);

            $comment->load(['createdBy' => function($query) {
                $query->select('id', 'staff_name', 'staff_pic');
            }]);

            // If task check is enabled, create a task
            if ($request->is_task_check && $request->task_data) {
                // You can create a task here using your existing task creation logic
                // $this->createTaskFromComment($comment, $request->task_data);
            }

            return response()->json([
                'status' => 201,
                'message' => 'Comment created successfully',
                'data' => $comment
            ], 201);
        } catch (\Exception $e) {
            return response()->json([
                'status' => 500,
                'message' => 'Failed to create comment',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    // Update a comment
    public function update(Request $request, $id)
    {
        $validator = Validator::make($request->all(), [
            'comment' => 'required|string|max:5000',
            'is_task_check' => 'boolean'
        ]);

        if ($validator->fails()) {
            return response()->json([
                'status' => 422,
                'errors' => $validator->errors()
            ], 422);
        }

        try {
            $comment = StudentComment::findOrFail($id);

            $comment->update([
                'comment' => $request->comment,
                'is_edited' => true,
                'is_task_check' => $request->is_task_check ?? false,
                'updated_by' => Auth::user()->staff_id ?? null
            ]);

            $comment->load(['createdBy' => function($query) {
                $query->select('id', 'staff_name', 'staff_pic');
            }]);

            return response()->json([
                'status' => 200,
                'message' => 'Comment updated successfully',
                'data' => $comment
            ]);
        } catch (\Exception $e) {
            return response()->json([
                'status' => 500,
                'message' => 'Failed to update comment',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    // Delete a comment (soft delete or status change)
    public function destroy($id)
    {
        try {
            $comment = StudentComment::findOrFail($id);
            $comment->update(['status' => 0]);

            return response()->json([
                'status' => 200,
                'message' => 'Comment deleted successfully'
            ]);
        } catch (\Exception $e) {
            return response()->json([
                'status' => 500,
                'message' => 'Failed to delete comment',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    // Toggle task check status
    public function toggleTaskCheck(Request $request, $id)
    {
        try {
            $comment = StudentComment::findOrFail($id);

            $comment->update([
                'is_task_check' => $request->is_task_check ?? !$comment->is_task_check,
                'updated_by' => Auth::user()->staff_id ?? null
            ]);

            // If task check is enabled and task data is provided, create task
            if ($comment->is_task_check && $request->task_data) {
                // $this->createTaskFromComment($comment, $request->task_data);
            }

            return response()->json([
                'status' => 200,
                'message' => 'Task check status updated',
                'data' => $comment
            ]);
        } catch (\Exception $e) {
            return response()->json([
                'status' => 500,
                'message' => 'Failed to update task check',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    // Private method to create task from comment
    private function createTaskFromComment($comment, $taskData)
    {
        // Use your existing task creation logic here
        // This will be called when is_task_check is true
    }
}
