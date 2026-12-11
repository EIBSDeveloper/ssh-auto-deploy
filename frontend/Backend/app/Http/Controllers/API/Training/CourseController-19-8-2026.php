<?php

namespace App\Http\Controllers\API\Training;

use App\Http\Controllers\Controller;
use Illuminate\Support\Facades\Validator;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use App\Models\Marketing;
use App\Models\Student;
use App\Models\CourseCategeory;
use App\Models\Course;
use App\Models\Training;
use Carbon\Carbon;

class CourseController extends Controller
{


    public function listCourse(Request $request)
    {
        $query = Course::with([
            'courseCategeory:id,name',
            'modules' => function($q) {
                $q->select('id', 'course_id', 'module_title', 'duration')
                ->orderBy('order')
                ->limit(3); // Limit to 3 modules for preview
            }
        ]);

        // SEARCH
        if ($request->filled('search')) {
            $search = $request->search;
            $query->where(function ($q) use ($search) {
                $q->where('course_name', 'like', "%{$search}%")
                    ->orWhere('fees', 'like', "%{$search}%")
                    ->orWhereHas('courseCategeory', function ($s) use ($search) {
                        $s->where('name', 'like', "%{$search}%");
                    });
            });
        }

        // Filter by status
        if ($request->filled('status')) {
            $query->where('status', $request->status);
        }

        // Filter by course category
        if ($request->filled('course_category_id')) {
            $query->where('course_category_id', $request->course_category_id);
        }

        // PAGINATION
        $perPage = $request->per_page ?? 25;

        $courses = $query
            ->select('id', 'course_name', 'course_category_id', 'course_code', 'skills', 'duration',
                    'fees', 'leave_limit', 'description', 'status', 'created_by',
                    'created_at', 'updated_at')
            ->where('status', '!=', 2) // Exclude deleted
            ->latest()
            ->paginate($perPage);

        // Add student counts to each course
        $courses->getCollection()->transform(function ($course) {
            // Count active students enrolled in this course
            $course->active_students_count = Training::where('course_id', $course->id)
                // ->where('status', "cancelled") // Exclude dropped/completed
                ->distinct('student_id')
                ->count('student_id');

            // Count total students ever enrolled
            $course->total_students_count = Training::where('course_id', $course->id)
                ->distinct('student_id')
                ->count('student_id');

            // Count completed students
            $course->completed_students_count = Training::where('course_id', $course->id)
                ->where('status', 2) // Assuming 2 means completed
                ->distinct('student_id')
                ->count('student_id');

            return $course;
        });

        return response()->json([
            'status' => true,
            'message' => 'Course list retrieved successfully',
            'data' => $courses,
        ], 200);
    }

     public function addCourse(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'course_name' => 'required|string|min:3|max:255',
            'course_category_id' => 'required|exists:course_category,id',
            'fees' => 'required|numeric|min:0',
            'leave_limit' => 'required|integer|min:0',
            'duration' => 'required|string',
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

            $course = Course::create([
                'course_name' => $request->course_name,
                'course_category_id' => $request->course_category_id,
                'fees' => $request->fees,
                'leave_limit' => $request->leave_limit,
                'duration' => $request->duration,
                'course_code' => $request->course_code,
                'skills' => $request->skills,
                'description' => $request->description ?? '',
                'created_by' => $user->staff_id ?? 1,
                'updated_by' => $user->staff_id ?? 1,
            ]);

            return response()->json([
                'status' => true,
                'message' => 'Course created successfully',
                'data' => $course->load('courseCategeory')
            ], 201);

        } catch (\Exception $e) {
            return response()->json([
                'status' => false,
                'message' => 'Failed to create course: ' . $e->getMessage()
            ], 500);
        }
    }


    public function updateCourse(Request $request, $id)
    {
        $course = Course::find($id);

        if (!$course) {
            return response()->json([
                'status' => false,
                'message' => 'Course not found'
            ], 404);
        }

        $validator = Validator::make($request->all(), [
            'course_name' => 'sometimes|string|min:3|max:255',
            'course_category_id' => 'sometimes|exists:course_category,id',
            'fees' => 'sometimes|numeric|min:0',
            'leave_limit' => 'sometimes|integer|min:0',
            'duration' => 'sometimes',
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
            $course->update([
                'course_name' => $request->course_name ?? $course->course_name,
                'course_category_id' => $request->course_category_id ?? $course->course_category_id,
                'fees' => $request->fees ?? $course->fees,
                'leave_limit' => $request->leave_limit ?? $course->leave_limit,
                'course_code' => $request->course_code,
                'skills' => $request->skills,
                'duration' => $request->duration ?? $course->duration,
                'description' => $request->description ?? $course->description,
                'updated_by' => $user->staff_id ?? 1
            ]);

            return response()->json([
                'status' => true,
                'message' => 'Course updated successfully',
                'data' => $course->load('courseCategeory')
            ], 200);

        } catch (\Exception $e) {
            return response()->json([
                'status' => false,
                'message' => 'Failed to update course: ' . $e->getMessage()
            ], 500);
        }
    }

    public function deleteCourse($id)
    {
        $course = Course::find($id);

        if (!$course) {
            return response()->json([
                'status' => false,
                'message' => 'Course not found'
            ], 404);
        }

        try {
            $course->status = 2; // Soft delete
            $course->save();

            return response()->json([
                'status' => true,
                'message' => 'Course deleted successfully'
            ], 200);

        } catch (\Exception $e) {
            return response()->json([
                'status' => false,
                'message' => 'Failed to delete course: ' . $e->getMessage()
            ], 500);
        }
    }

    public function updateCourseStatus(Request $request, $id)
    {
        $request->validate([
            'status' => 'required|in:0,1'
        ]);

        $course = Course::find($id);

        if (!$course) {
            return response()->json([
                'status' => false,
                'message' => 'Course not found'
            ], 404);
        }

        $user = $request->user();

        $course->update([
            'status' => $request->status,
            'updated_by' => $user->staff_id ?? 1
        ]);

        return response()->json([
            'status' => true,
            'message' => 'Course status updated successfully',
            'data' => $course
        ], 200);
    }

    public function getCourseById($id)
    {
        $course = Course::with('courseCategeory')->find($id);

        if (!$course) {
            return response()->json([
                'status' => false,
                'message' => 'Course not found'
            ], 404);
        }

        return response()->json([
            'status' => true,
            'message' => 'Course retrieved successfully',
            'data' => $course
        ], 200);
    }

        public function getCourse($id)
    {
        $course = Course::with([
            'courseCategeory:id,name',
            'modules' => function ($q) {
                $q->orderBy('order');
            },
            'modules.topics' => function ($q) {
                $q->orderBy('order');
            }
        ])->find($id);

        if (!$course) {
            return response()->json([
                'status' => false,
                'message' => 'Course not found'
            ], 404);
        }

        //  Add counts directly (no transform)
        $course->active_students_count = Training::where('course_id', $course->id)
            ->distinct('student_id')
            ->count('student_id');

        $course->total_students_count = Training::where('course_id', $course->id)
            ->distinct('student_id')
            ->count('student_id');

        $course->completed_students_count = Training::where('course_id', $course->id)
            ->where('status', 2)
            ->distinct('student_id')
            ->count('student_id');

        return response()->json([
            'status' => true,
            'message' => 'Course retrieved successfully',
            'data' => $course
        ], 200);
    }



    // Get students enrolled in a specific course
    public function getCourseStudents(Request $request, $id)
    {
        $course = Course::find($id);

        if (!$course) {
            return response()->json([
                'status' => false,
                'message' => 'Course not found'
            ], 404);
        }

        $user = $request->user();

        // Get students who have trainings for this specific course
        $students = Student::whereHas('trainings', function($query) use ($id, $user) {
            $query->where('course_id', $id)
                ->where('branch_id', $user->branch_id);
                // ->where('status', '!=', 2); // Exclude dropped/completed status
        })
        ->with(['trainings' => function($query) use ($id, $user) {
            $query->where('course_id', $id)
                ->where('branch_id', $user->branch_id)
                ->select(
                    'id',
                    'student_id',
                    'course_id',
                    'total_fees',
                    'fees_paid',
                    'balance_amount',
                    'enrollment_date',
                    'status',
                    'branch_id'
                );
        }])
        ->select([
            'id',
            'student_name',
            'student_mobile',
            'student_email',
            'std_id',
            'status'
        ])
        ->get();

        // Transform data to include only relevant training
        $students = $students->map(function($student) {
            $studentData = $student->toArray();

            // Get only the first matching training (should be one per course per student)
            $studentData['training'] = $student->trainings->first();

            // Remove the trainings collection
            unset($studentData['trainings']);

            return $studentData;
        });

        return response()->json([
            'status' => true,
            'message' => 'Students retrieved successfully',
            'data' => $students
        ], 200);
    }

       public function Courselist(Request $request)
    {
        $batches = Course::where('status', 0)->select('course_name','id','duration')
            ->orderBy('id', 'desc')
            ->get();

        return response()->json([
            'status' => true,
            'data' => $batches
        ]);
    }

}
