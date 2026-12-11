<?php

namespace App\Http\Controllers\API\Student;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Facades\Storage;
use App\Models\StudentAssignment;
use App\Models\Student;
use App\Models\Training;
use Carbon\Carbon;

class AssignmentController extends Controller
{
    /**
     * Get all assignments for a student
     */
    public function getStudentAssignments(Request $request, $studentId)
    {
        try {
            $perPage = (int) $request->input('per_page', 25);
            $status = $request->input('status');
            $type = $request->input('type');

            $query = StudentAssignment::with(['student', 'creator:id,staff_name'])
                ->where('student_id', $studentId);

            if ($status) {
                $query->where('status', $status);
            }

            if ($type) {
                $query->where('type', $type);
            }

            $assignments = $query->orderBy('created_at', 'desc')->paginate($perPage);

            // Transform data for frontend
            $assignments->getCollection()->transform(function ($assignment) {
                return [
                    'id' => $assignment->id,
                    'type' => $assignment->type,
                    'type_text' => $assignment->type_text,
                    'type_badge_color' => $assignment->type_badge_color,
                    'title' => $assignment->title,
                    'description' => $assignment->description,
                    'due_date' => $assignment->due_date ? $assignment->due_date->format('Y-m-d') : '',
                    'status' => $assignment->status,
                    'status_text' => $assignment->status_text,
                    'status_badge_color' => $assignment->status_badge_color,
                    'files' => $assignment->files,
                    'submission_text' => $assignment->submission_text,
                    'submission_files' => $assignment->submission_files,
                    'submitted_at' => $assignment->submitted_at ? $assignment->submitted_at->format('Y-m-d H:i:s') : '',
                    'feedback' => $assignment->feedback,
                    'score' => $assignment->score,
                    'staff_name' => $assignment->creator ? $assignment->creator->staff_name : '',
                    'created_at' => $assignment->created_at->format('Y-m-d H:i:s'),
                    'updated_at' => $assignment->updated_at->format('Y-m-d H:i:s')
                ];
            });

            return response()->json([
                'status' => true,
                'message' => 'Assignments retrieved successfully',
                'data' => $assignments
            ], 200);

        } catch (\Exception $e) {
            return response()->json([
                'status' => false,
                'message' => 'Failed to retrieve assignments',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Create a new assignment
     */
    public function createAssignment(Request $request)
    {
        try {
            $validator = Validator::make($request->all(), [
                'student_id' => 'required|exists:students,id',
                'type' => 'required|in:test,project',
                'title' => 'required|string|max:255',
                'description' => 'nullable|string',
                'due_date' => 'nullable|date|after_or_equal:today',
                'file' => 'nullable|file|max:10240|mimes:pdf,doc,docx,xlsx,xls,csv,jpg,jpeg,png'
            ]);

            if ($validator->fails()) {
                return response()->json([
                    'status' => false,
                    'message' => 'Validation failed',
                    'errors' => $validator->errors()
                ], 422);
            }

            $students = Training::where('student_id', $request->student_id)
                ->where('status', 'active')
                ->first();
            $data = [
                'student_id' => $request->student_id,
                'batch_id' => $students->batch_id,
                'branch_id' => auth()->user()->branch_id ?? null,
                'type' => $request->type,
                'title' => $request->title,
                'description' => $request->description,
                'due_date' => $request->due_date,
                'status' => StudentAssignment::STATUS_ASSIGNED,
                'created_by' => auth()->id(),
                'updated_by' => auth()->id()
            ];

            // Handle file upload
            if ($request->hasFile('file')) {
                $file = $request->file('file');
                $originalName = $file->getClientOriginalName();
                $fileName = time() . '_' . uniqid() . '_' . $originalName;
                $filePath = $file->storeAs('assignments/' . $request->student_id, $fileName, 'public');

                $data['files'] = json_encode([[
                    'name' => $originalName,
                    'path' => $filePath,
                    'size' => $file->getSize(),
                    'mime_type' => $file->getMimeType()
                ]]);
            }

            $assignment = StudentAssignment::create($data);

            return response()->json([
                'status' => true,
                'message' => 'Assignment created successfully',
                'data' => $assignment
            ], 201);

        } catch (\Exception $e) {
            return response()->json([
                'status' => false,
                'message' => 'Failed to create assignment',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Update an assignment
     */
    public function updateAssignment(Request $request, $id)
    {
        try {
            $assignment = StudentAssignment::findOrFail($id);

            $validator = Validator::make($request->all(), [
                'type' => 'sometimes|in:test,project',
                'title' => 'sometimes|string|max:255',
                'description' => 'nullable|string',
                'due_date' => 'nullable|date|after_or_equal:today',
                'status' => 'sometimes|in:assigned,submitted,verified,rejected',
                'file' => 'nullable|file|max:10240|mimes:pdf,doc,docx,xlsx,xls,csv,jpg,jpeg,png'
            ]);

            if ($validator->fails()) {
                return response()->json([
                    'status' => false,
                    'message' => 'Validation failed',
                    'errors' => $validator->errors()
                ], 422);
            }

            $updateData = $request->only(['type', 'title', 'description', 'due_date', 'status']);
            $updateData['updated_by'] = auth()->id();

            // Handle new file upload
            if ($request->hasFile('file')) {
                $file = $request->file('file');
                $originalName = $file->getClientOriginalName();
                $fileName = time() . '_' . uniqid() . '_' . $originalName;
                $filePath = $file->storeAs('assignments/' . $assignment->student_id, $fileName, 'public');

                $existingFiles = $assignment->files ? json_decode($assignment->files, true) : [];
                $existingFiles[] = [
                    'name' => $originalName,
                    'path' => $filePath,
                    'size' => $file->getSize(),
                    'mime_type' => $file->getMimeType()
                ];

                $updateData['files'] = json_encode($existingFiles);
            }

            $assignment->update($updateData);

            return response()->json([
                'status' => true,
                'message' => 'Assignment updated successfully',
                'data' => $assignment
            ], 200);

        } catch (\Exception $e) {
            return response()->json([
                'status' => false,
                'message' => 'Failed to update assignment',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Delete an assignment
     */
    public function deleteAssignment($id)
    {
        try {
            $assignment = StudentAssignment::findOrFail($id);

            // Delete associated files
            if ($assignment->files) {
                $files = json_decode($assignment->files, true);
                foreach ($files as $file) {
                    if (isset($file['path']) && Storage::disk('public')->exists($file['path'])) {
                        Storage::disk('public')->delete($file['path']);
                    }
                }
            }

            $assignment->delete();

            return response()->json([
                'status' => true,
                'message' => 'Assignment deleted successfully'
            ], 200);

        } catch (\Exception $e) {
            return response()->json([
                'status' => false,
                'message' => 'Failed to delete assignment',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Download assignment file
     */
    public function downloadFile($filePath)
    {
        try {
            $fullPath = 'public/' . $filePath;

            if (!Storage::exists($fullPath)) {
                return response()->json([
                    'status' => false,
                    'message' => 'File not found'
                ], 404);
            }

            $file = Storage::get($fullPath);
            $mimeType = Storage::mimeType($fullPath);
            $fileName = basename($filePath);

            return response($file, 200)
                ->header('Content-Type', $mimeType)
                ->header('Content-Disposition', 'attachment; filename="' . $fileName . '"');

        } catch (\Exception $e) {
            return response()->json([
                'status' => false,
                'message' => 'Failed to download file',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Submit assignment (student submission)
     */
    public function submitAssignment(Request $request, $id)
    {
        try {
            $assignment = StudentAssignment::findOrFail($id);

            $validator = Validator::make($request->all(), [
                'submission_text' => 'nullable|string',
                'files' => 'nullable|array',
                'files.*' => 'file|max:10240|mimes:pdf,doc,docx,xlsx,xls,csv,jpg,jpeg,png'
            ]);

            if ($validator->fails()) {
                return response()->json([
                    'status' => false,
                    'message' => 'Validation failed',
                    'errors' => $validator->errors()
                ], 422);
            }

            $submissionFiles = [];

            // Handle multiple file uploads
            if ($request->hasFile('files')) {
                foreach ($request->file('files') as $file) {
                    $originalName = $file->getClientOriginalName();
                    $fileName = time() . '_' . uniqid() . '_' . $originalName;
                    $filePath = $file->storeAs('submissions/' . $assignment->student_id . '/' . $assignment->id, $fileName, 'public');

                    $submissionFiles[] = [
                        'name' => $originalName,
                        'path' => $filePath,
                        'size' => $file->getSize(),
                        'mime_type' => $file->getMimeType()
                    ];
                }
            }

            $assignment->update([
                'submission_text' => $request->submission_text,
                'submission_files' => json_encode($submissionFiles),
                'submitted_at' => Carbon::now(),
                'status' => StudentAssignment::STATUS_SUBMITTED,
                'updated_by' => auth()->id()
            ]);

            return response()->json([
                'status' => true,
                'message' => 'Assignment submitted successfully',
                'data' => $assignment
            ], 200);

        } catch (\Exception $e) {
            return response()->json([
                'status' => false,
                'message' => 'Failed to submit assignment',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Verify/grade assignment (staff action)
     */
    public function verifyAssignment(Request $request, $id)
    {
        try {
            $assignment = StudentAssignment::findOrFail($id);

            $validator = Validator::make($request->all(), [
                'status' => 'required|in:verified,rejected',
                'feedback' => 'nullable|string',
                'score' => 'nullable|integer|min:0|max:100'
            ]);

            if ($validator->fails()) {
                return response()->json([
                    'status' => false,
                    'message' => 'Validation failed',
                    'errors' => $validator->errors()
                ], 422);
            }

            $assignment->update([
                'status' => $request->status,
                'feedback' => $request->feedback,
                'score' => $request->score,
                'updated_by' => auth()->id()
            ]);

            return response()->json([
                'status' => true,
                'message' => 'Assignment verified successfully',
                'data' => $assignment
            ], 200);

        } catch (\Exception $e) {
            return response()->json([
                'status' => false,
                'message' => 'Failed to verify assignment',
                'error' => $e->getMessage()
            ], 500);
        }
    }
}
