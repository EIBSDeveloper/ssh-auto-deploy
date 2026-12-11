<?php

namespace App\Http\Controllers\API\Placement;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Facades\DB;
use Carbon\Carbon;
use App\Models\ScheduleInterview;
use App\Models\PlacedStudent;
use App\Models\Student;
use App\Models\Branch;

class PlacementController extends Controller
{
    /**
     * Get all scheduled interviews
     */
    public function getInterviews(Request $request)
    {
        try {
            $perPage = (int) $request->input('per_page', 25);
            $search = $request->input('search', '');
            $status = $request->input('status');
            $branchId = $request->input('branch_id', auth()->user()->branch_id);

            $query = ScheduleInterview::with([
                'branch:id,branch_name',
                'shortlistedStudents.student:id,student_name,student_email,student_mobile,image'
            ])
            ->where('branch_id', $branchId);

            // Apply search filter
            if (!empty($search)) {
                $query->where(function ($q) use ($search) {
                    $q->where('company_name', 'like', "%{$search}%")
                        ->orWhere('job_role', 'like', "%{$search}%")
                        ->orWhere('address', 'like', "%{$search}%");
                });
            }

            // Apply status filter
            if (!empty($status)) {
                $query->where('status', $status);
            }

            // Order by date
            $query->orderBy('date', 'desc');

            $interviews = $query->paginate($perPage);

            // Transform data
            $interviews->getCollection()->transform(function ($interview) {
                return [
                    'id' => $interview->id,
                    'company_name' => $interview->company_name,
                    'job_role' => $interview->job_role,
                    'date' => $interview->date->format('Y-m-d'),
                    'time' => $interview->formatted_time,
                    'package' => $interview->package,
                    'address' => $interview->address,
                    'description' => $interview->description,
                    'status' => $interview->status,
                    'status_text' => $interview->status_text,
                    'status_color' => $interview->status_color,
                    'shortlisted_count' => $interview->shortlistedStudents->count(),
                    'shortlisted_students' => $interview->shortlistedStudents->map(function ($placed) {
                        return [
                            'id' => $placed->student->id,
                            'name' => $placed->student->student_name,
                            'email' => $placed->student->student_email,
                            'phone' => $placed->student->student_mobile,
                            'avatar' => $placed->student->profile_pic_url,
                            'status' => $placed->status_text,
                            'selected_date' => $placed->selected_date
                        ];
                    })
                ];
            });

            return response()->json([
                'status' => true,
                'message' => 'Interviews retrieved successfully',
                'data' => $interviews
            ], 200);

        } catch (\Exception $e) {
            return response()->json([
                'status' => false,
                'message' => 'Failed to retrieve interviews',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Create a new interview schedule
     */
    public function createInterview(Request $request)
    {
        try {
            $validator = Validator::make($request->all(), [
                'company_name' => 'required|string|max:255',
                'job_role' => 'required|string|max:255',
                'date' => 'required',
                'time' => 'required',
                'package' => 'required|string|max:100',
                'address' => 'required|string',
                'description' => 'nullable|string'
            ]);

            if ($validator->fails()) {
                return response()->json([
                    'status' => false,
                    'message' => 'Validation failed',
                    'errors' => $validator->errors()
                ], 422);
            }
            $reminderDate = Carbon::parse($request->date)->toDateString();

            $reminderTime = Carbon::parse($request->time)->format('H:i');
            $interview = ScheduleInterview::create([
                'branch_id' => $request->input('branch_id', auth()->user()->branch_id),
                'company_name' => $request->company_name,
                'job_role' => $request->job_role,
                'date' => $reminderDate,
                'time' => $reminderTime,
                'package' => $request->package,
                'address' => $request->address,
                'description' => $request->description,
                'status' => ScheduleInterview::STATUS_UPCOMING,
                'created_by' => auth()->user()->staff_id
            ]);

            return response()->json([
                'status' => true,
                'message' => 'Interview scheduled successfully',
                'data' => $interview
            ], 201);

        } catch (\Exception $e) {
            return response()->json([
                'status' => false,
                'message' => 'Failed to schedule interview',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Update interview details
     */
    public function updateInterview(Request $request, $id)
    {
        try {
            $interview = ScheduleInterview::findOrFail($id);

            $validator = Validator::make($request->all(), [
                'company_name' => 'sometimes|string|max:255',
                'job_role' => 'sometimes|string|max:255',
                'date' => 'sometimes',
                'time' => 'sometimes',
                'package' => 'sometimes',
                'address' => 'sometimes|string',
                'description' => 'nullable|string',
                'status' => 'sometimes|in:1,2,3'
            ]);

            if ($validator->fails()) {
                return response()->json([
                    'status' => false,
                    'message' => 'Validation failed',
                    'errors' => $validator->errors()
                ], 422);
            }

            $updateData = $request->only([
                'company_name', 'job_role', 'package',
                'address', 'description', 'status'
            ]);

            if ($request->filled('date')) {
                $updateData['date'] = Carbon::parse($request->date)->toDateString();
            }

            if ($request->filled('time')) {
                $updateData['time'] = Carbon::parse($request->time)->format('H:i');
            }

            $updateData['updated_by'] = auth()->user()->staff_id;

            $interview->update($updateData);

            return response()->json([
                'status' => true,
                'message' => 'Interview updated successfully',
                'data' => $interview
            ], 200);

        } catch (\Exception $e) {
            return response()->json([
                'status' => false,
                'message' => 'Failed to update interview',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Delete interview
     */
    public function deleteInterview($id)
    {
        try {
            $interview = ScheduleInterview::findOrFail($id);
            $interview->delete();

            return response()->json([
                'status' => true,
                'message' => 'Interview deleted successfully'
            ], 200);

        } catch (\Exception $e) {
            return response()->json([
                'status' => false,
                'message' => 'Failed to delete interview',
                'error' => $e->getMessage()
            ], 500);
        }
    }



    /**
     * Get students for interview with shortlisting status
     */
    public function getStudentsForInterview(Request $request)
    {
        try {
            $branchId = $request->input('branch_id', auth()->user()->branch_id);
            $search = $request->input('search', '');
            $interviewId = $request->input('interview_id');

            // Get all active students
            $query = Student::where('branch_id', $branchId)
                ->where('status', 0) // Use 0 for active students
                ->select('id', 'student_name', 'student_email', 'student_mobile', 'image');

            // Apply search filter
            if (!empty($search)) {
                $query->where(function ($q) use ($search) {
                    $q->where('student_name', 'like', "%{$search}%")
                        ->orWhere('student_email', 'like', "%{$search}%")
                        ->orWhere('student_mobile', 'like', "%{$search}%");
                });
            }

            // Get all students who are already placed in ANY interview
            $placedStudentIds = PlacedStudent::whereIn('status', [1, 2, 3])
                ->pluck('student_id')
                ->unique()
                ->toArray();

            // Exclude students who are already placed
            if (!empty($placedStudentIds)) {
                $query->whereNotIn('id', $placedStudentIds);
            }

            $students = $query->get();

            // Get shortlisted students for the current interview
            $shortlistedMap = [];
            if ($interviewId) {
                $shortlistedStudents = PlacedStudent::where('interview_id', $interviewId)
                    ->get()
                    ->keyBy('student_id');

                foreach ($shortlistedStudents as $studentId => $placed) {
                    $shortlistedMap[$studentId] = [
                        'is_shortlisted' => true,
                        'selected_date' => $placed->selected_date,
                        'status' => $placed->status,
                        'package' => $placed->package,
                        'documents' => $placed->documents
                    ];
                }
            }

            $result = $students->map(function ($student) use ($shortlistedMap) {
                $isShortlisted = isset($shortlistedMap[$student->id]);

                return [
                    'id' => $student->id,
                    'name' => $student->student_name,
                    'email' => $student->student_email,
                    'phone' => $student->student_mobile,
                    'avatar' => $student->image ? asset('storage/' . $student->image) : null,
                    'checked' => $isShortlisted,
                    'date' => $isShortlisted ? $shortlistedMap[$student->id]['selected_date'] : null,
                    'package' => $isShortlisted ? $shortlistedMap[$student->id]['package'] : '',
                    'documents' => $isShortlisted ? $shortlistedMap[$student->id]['documents'] : null,
                    'is_shortlisted' => $isShortlisted,
                    'shortlist_status' => $isShortlisted ? $shortlistedMap[$student->id]['status'] : null
                ];
            });

            return response()->json([
                'status' => true,
                'data' => $result,
                'interview_id' => $interviewId,
                'excluded_count' => count($placedStudentIds)
            ], 200);

        } catch (\Exception $e) {
            return response()->json([
                'status' => false,
                'message' => 'Failed to fetch students',
                'error' => $e->getMessage()
            ], 500);
        }
    }


    /**
     * Shortlist students for interview with package and documents
     */
    public function shortlistStudents(Request $request)
    {
        try {
            $validator = Validator::make($request->all(), [
                'interview_id' => 'required|exists:schedule_interview,id',
                'students' => 'required|array',
                'students.*.id' => 'required|exists:students,id',
                'students.*.selected_date' => 'nullable|date',
                'students.*.package' => 'required|string|max:255',
                'students.*.document' => 'nullable|file' // 5MB max
            ]);

            if ($validator->fails()) {
                return response()->json([
                    'status' => false,
                    'message' => 'Validation failed',
                    'errors' => $validator->errors()
                ], 422);
            }

            DB::beginTransaction();
            $createdShortlists = [];

            foreach ($request->students as $studentData) {
                $documentPath = null;

                // Handle document upload if provided
                if (isset($studentData['document']) && $studentData['document'] instanceof \Illuminate\Http\UploadedFile) {
                    $documentPath = $studentData['document']->store('confirmation-letters', 'public');
                }

                $placedStudent = PlacedStudent::updateOrCreate(
                    [
                        'interview_id' => $request->interview_id,
                        'student_id' => $studentData['id']
                    ],
                    [
                        'branch_id' => auth()->user()->branch_id,
                        'package' => $studentData['package'],
                        'documents' => $documentPath,
                        'selected_date' => $studentData['selected_date'] ?? null,
                        'status' => PlacedStudent::STATUS_SHORTLISTED,
                        'created_by' => auth()->user()->staff_id,
                        'updated_by' => auth()->user()->staff_id
                    ]
                );

                $createdShortlists[] = $placedStudent;
            }

            DB::commit();

            return response()->json([
                'status' => true,
                'message' => count($createdShortlists) . ' student(s) shortlisted successfully',
                'data' => $createdShortlists
            ], 200);

        } catch (\Exception $e) {
            DB::rollBack();
            return response()->json([
                'status' => false,
                'message' => 'Failed to shortlist students',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Update student shortlist details (package, documents)
     */
    public function updateShortlistDetails(Request $request, $id)
    {
        try {
            $validator = Validator::make($request->all(), [
                'package' => 'required|string|max:255',
                'documents' => 'nullable|file|mimes:pdf,jpg,jpeg,png|max:2048',
                'selected_date' => 'nullable|date'
            ]);

            if ($validator->fails()) {
                return response()->json([
                    'status' => false,
                    'errors' => $validator->errors()
                ], 422);
            }

            $placedStudent = PlacedStudent::findOrFail($id);

            $updateData = [
                'package' => $request->package,
                'selected_date' => $request->selected_date,
                'updated_by' => auth()->user()->staff_id
            ];

            // Handle document upload
            if ($request->hasFile('documents')) {
                // Delete old document if exists
                if ($placedStudent->documents && \Storage::disk('public')->exists($placedStudent->documents)) {
                    \Storage::disk('public')->delete($placedStudent->documents);
                }
                $updateData['documents'] = $request->file('documents')->store('placement-documents', 'public');
            }

            $placedStudent->update($updateData);

            return response()->json([
                'status' => true,
                'message' => 'Shortlist details updated successfully',
                'data' => $placedStudent
            ], 200);

        } catch (\Exception $e) {
            return response()->json([
                'status' => false,
                'message' => 'Failed to update details',
                'error' => $e->getMessage()
            ], 500);
        }
    }


    /**
     * Update student placement status
     */
    public function updateStudentStatus(Request $request)
    {
        try {
            $validator = Validator::make($request->all(), [
                'placed_student_id' => 'required|exists:placed_students,id',
                'status' => 'required|in:1,2,3,4',
                'selected_date' => 'nullable|date'
            ]);

            if ($validator->fails()) {
                return response()->json([
                    'status' => false,
                    'message' => 'Validation failed',
                    'errors' => $validator->errors()
                ], 422);
            }

            $placedStudent = PlacedStudent::findOrFail($request->placed_student_id);
            $placedStudent->update([
                'status' => $request->status,
                'selected_date' => $request->selected_date ?? $placedStudent->selected_date,
                'updated_by' => auth()->user()->staff_id
            ]);

            return response()->json([
                'status' => true,
                'message' => 'Student status updated successfully',
                'data' => $placedStudent
            ], 200);

        } catch (\Exception $e) {
            return response()->json([
                'status' => false,
                'message' => 'Failed to update student status',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Get placed students list
     */


    public function getPlacedStudents(Request $request)
    {
        try {
            $perPage = (int) $request->input('per_page', 25);
            $search = $request->input('search', '');
            $branchId = $request->input('branch_id', auth()->user()->branch_id);
            $status = $request->input('status');

            $query = PlacedStudent::with([
                'student:id,student_name,student_email,student_mobile,image',
                'interview:id,company_name,job_role,package'
            ])
            ->where('branch_id', $branchId);

            if (!empty($search)) {
                $query->whereHas('student', function ($q) use ($search) {
                    $q->where('student_name', 'like', "%{$search}%")
                        ->orWhere('student_email', 'like', "%{$search}%");
                })->orWhereHas('interview', function ($q) use ($search) {
                    $q->where('company_name', 'like', "%{$search}%")
                        ->orWhere('job_role', 'like', "%{$search}%");
                });
            }

            if (!empty($status)) {
                $query->where('status', $status);
            }

            $placedStudents = $query->orderBy('created_at', 'desc')->paginate($perPage);

            $placedStudents->getCollection()->transform(function ($placed) {
                // Get status text and color
                $statusText = '';
                $statusColor = '';
                switch ($placed->status) {
                    case 1:
                        $statusText = 'Shortlisted';
                        $statusColor = 'bg-blue-100 text-blue-800';
                        break;
                    case 2:
                        $statusText = 'Selected';
                        $statusColor = 'bg-green-100 text-green-800';
                        break;
                    case 3:
                        $statusText = 'Joined';
                        $statusColor = 'bg-purple-100 text-purple-800';
                        break;
                    case 4:
                        $statusText = 'Rejected';
                        $statusColor = 'bg-red-100 text-red-800';
                        break;
                    default:
                        $statusText = 'Pending';
                        $statusColor = 'bg-gray-100 text-gray-800';
                }

                return [
                    'id' => $placed->id,
                    'student' => [
                        'id' => $placed->student->id,
                        'name' => $placed->student->student_name,
                        'email' => $placed->student->student_email,
                        'phone' => $placed->student->student_mobile,
                        'avatar' => $placed->student->profile_image_url
                    ],
                    'interview' => [
                        'id' => $placed->interview->id,
                        'company_name' => $placed->interview->company_name,
                        'job_role' => $placed->interview->job_role,
                        'interview_package' => $placed->interview->package
                    ],
                    'selected_date' => $placed->selected_date ? \Carbon\Carbon::parse($placed->selected_date)->toDateString() : null,
                    'package' => $placed->package, // Student's offered package
                    'documents' => $placed->documents, // Document path
                    'document_url' => $placed->documents ? asset('storage/' . $placed->documents) : null,
                    'status' => $placed->status,
                    'status_text' => $statusText,
                    'status_color' => $statusColor,
                    'created_at' => $placed->created_at->format('Y-m-d H:i:s')
                ];
            });

            return response()->json([
                'status' => true,
                'message' => 'Placed students retrieved successfully',
                'data' => $placedStudents
            ], 200);

        } catch (\Exception $e) {
            return response()->json([
                'status' => false,
                'message' => 'Failed to retrieve placed students',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Download confirmation letter
     */
    public function downloadConfirmationLetter(Request $request, $id)
    {
        try {
            $placedStudent = PlacedStudent::findOrFail($id);

            // Check permission
            $user = $request->user();
            if ($placedStudent->branch_id != $user->branch_id) {
                return response()->json([
                    'status' => false,
                    'message' => 'Unauthorized'
                ], 403);
            }

            if (!$placedStudent->documents || !\Storage::disk('public')->exists($placedStudent->documents)) {
                return response()->json([
                    'status' => false,
                    'message' => 'Document not found'
                ], 404);
            }

            $filePath = storage_path('app/public/' . $placedStudent->documents);
            $fileName = $placedStudent->student->student_name . '_confirmation_letter.' . pathinfo($filePath, PATHINFO_EXTENSION);

            return response()->download($filePath, $fileName, [
                'Content-Type' => mime_content_type($filePath),
                'Access-Control-Allow-Origin' => '*',
                'Access-Control-Allow-Methods' => 'GET, POST, PUT, DELETE, OPTIONS',
                'Access-Control-Allow-Headers' => 'Content-Type, Authorization, X-Requested-With'
            ]);

        } catch (\Exception $e) {
            return response()->json([
                'status' => false,
                'message' => 'Failed to download document: ' . $e->getMessage()
            ], 500);
        }
    }

    /**
     * View confirmation letter
     */
    public function viewConfirmationLetter(Request $request, $id)
    {
        try {
            $placedStudent = PlacedStudent::findOrFail($id);

            // Check permission
            $user = $request->user();
            if ($placedStudent->branch_id != $user->branch_id) {
                return response()->json([
                    'status' => false,
                    'message' => 'Unauthorized'
                ], 403);
            }

            if (!$placedStudent->documents || !\Storage::disk('public')->exists($placedStudent->documents)) {
                return response()->json([
                    'status' => false,
                    'message' => 'Document not found'
                ], 404);
            }

            $filePath = storage_path('app/public/' . $placedStudent->documents);
            $mimeType = mime_content_type($filePath);

            return response()->file($filePath, [
                'Content-Type' => $mimeType,
                'Access-Control-Allow-Origin' => '*'
            ]);

        } catch (\Exception $e) {
            return response()->json([
                'status' => false,
                'message' => 'Failed to view document: ' . $e->getMessage()
            ], 500);
        }
    }

    /**
     * Get Alumni Students (Students who have completed their courses)
     */
    public function getAlumniStudents(Request $request)
    {
        try {
            $perPage = (int) $request->input('per_page', 12);
            $search = $request->input('search', '');
            $branchId = $request->input('branch_id', auth()->user()->branch_id);
            $batchId = $request->input('batch_id');
            $courseId = $request->input('course_id');

            // Get students who have completed their courses
            $query = Student::where('branch_id', $branchId)
                ->where('status', 0) // Active students (change to 1 if 1 is active)
                ->whereHas('trainings', function ($q) {
                    // Check if student has completed training
                    $q->where('status', 'active'); // Assuming status 2 = completed
                })
                ->whereDoesntHave('placedStudents')
                ->with(['trainings.batch.course', 'placedStudents.interview'])
                ->select('id', 'student_name', 'student_email', 'student_mobile', 'image', 'created_at');

            // Apply search filter
            if (!empty($search)) {
                $query->where(function ($q) use ($search) {
                    $q->where('student_name', 'like', "%{$search}%")
                        ->orWhere('student_email', 'like', "%{$search}%")
                        ->orWhere('student_mobile', 'like', "%{$search}%");
                });
            }

            // Filter by batch through trainings
            if (!empty($batchId)) {
                $query->whereHas('trainings', function ($q) use ($batchId) {
                    $q->where('batch_id', $batchId);
                });
            }

            // Filter by course through trainings
            if (!empty($courseId)) {
                $query->whereHas('trainings.batch', function ($q) use ($courseId) {
                    $q->where('course_id', $courseId);
                });
            }

            $alumniStudents = $query->orderBy('created_at', 'desc')->paginate($perPage);

            $alumniStudents->getCollection()->transform(function ($student) {
                // Get the latest completed training
                $latestTraining = $student->trainings
                    // ->where('status', 2)
                    ->sortByDesc('created_at')
                    ->first();

                // Get placement information
                $placedStudent = $student->placedStudents
                    // ->whereIn('status', [2, 3]) // Selected (2) or Joined (3)
                    ->first();

                return [
                    'id' => $student->id,
                    'name' => $student->student_name,
                    'email' => $student->student_email,
                    'phone' => $student->student_mobile,
                    'avatar' => $student->profile_image_url,
                    'batch' => $latestTraining && $latestTraining->batch ? $latestTraining->batch->batch_name : 'N/A',
                    'batch_year' => $latestTraining && $latestTraining->batch && $latestTraining->batch->end_date
                        ? date('Y', strtotime($latestTraining->batch->end_date))
                        : 'N/A',
                    'course' => $latestTraining && $latestTraining->batch && $latestTraining->batch->course
                        ? $latestTraining->batch->course->course_name
                        : 'N/A',
                    'graduated_year' => $latestTraining && $latestTraining->batch && $latestTraining->batch->end_date
                        ? date('Y', strtotime($latestTraining->batch->end_date))
                        : 'N/A',
                    'placement' => $placedStudent && $placedStudent->interview ? [
                        'company' => $placedStudent->interview->company_name,
                        'job_role' => $placedStudent->interview->job_role,
                        'package' => $placedStudent->interview->package,
                        'status' => $placedStudent->status_text
                    ] : null,
                    'is_placed' => !is_null($placedStudent),
                    'created_at' => $student->created_at
                ];
            });

            return response()->json([
                'status' => true,
                'message' => 'Alumni students retrieved successfully',
                'data' => $alumniStudents
            ], 200);

        } catch (\Exception $e) {
            return response()->json([
                'status' => false,
                'message' => 'Failed to retrieve alumni students',
                'error' => $e->getMessage()
            ], 500);
        }
    }
}
// ALTER TABLE `placed_students` ADD `package` VARCHAR(50) NULL AFTER `selected_date`, ADD `documents` TEXT NULL DEFAULT NULL AFTER `package`;
