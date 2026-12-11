<?php

namespace App\Http\Controllers\API\Training;

use App\Http\Controllers\Controller;
use Illuminate\Support\Facades\Validator;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use App\Models\Student;
use App\Models\StudentAttendance;
use App\Models\Batch;
use Carbon\Carbon;
use Carbon\CarbonPeriod;

class StudentAttendanceController extends Controller
{

    // public function listAttendance(Request $request)
    // {
    //     $user = $request->user();

    //     $query = StudentAttendance::with([
    //         'student:id,student_name,std_id,image',
    //         'batch:id,batch_name',
    //     ]);

    //     // Filter by batch
    //     if ($request->filled('batch_id')) {
    //         $query->where('batch_id', $request->batch_id);
    //     }

    //     // Filter by month/year
    //     if ($request->filled('month')) {
    //         $query->whereYear('date', Carbon::parse($request->month)->year)
    //               ->whereMonth('date', Carbon::parse($request->month)->month);
    //     }

    //     // Search by student name or ID
    //     if ($request->filled('search')) {
    //         $search = $request->search;
    //         $query->whereHas('student', function ($q) use ($search) {
    //             $q->where('student_name', 'like', "%{$search}%")
    //               ->orWhere('std_id', 'like', "%{$search}%");
    //         });
    //     }

    //     // PAGINATION
    //     $perPage = $request->per_page ?? 25;

    //     $attendances = $query
    //         ->select('id', 'branch_id', 'batch_id', 'schedule_id', 'student_id',
    //                 'date', 'attendance', 'remarks')
    //         ->whereHas('student', function ($q) use ($user) {
    //             $q->whereNotIn('status', [2])
    //               ->where('branch_id', $user->branch_id);
    //         })
    //         ->latest('date')
    //         ->paginate($perPage);

    //     // Get batches for filter dropdown
    //     $batches = Batch::where('branch_id', $user->branch_id)
    //         ->where('status', 0)
    //         ->select('id', 'batch_name')
    //         ->get();

    //     // Get attendance summary
    //     $summary = [
    //         'total_present' => StudentAttendance::whereHas('student', function ($q) use ($user) {
    //             $q->where('branch_id', $user->branch_id);
    //         })->where('attendance', 'present')->count(),
    //         'total_absent' => StudentAttendance::whereHas('student', function ($q) use ($user) {
    //             $q->where('branch_id', $user->branch_id);
    //         })->where('attendance', 'absent')->count(),
    //         'total_students' => Student::where('branch_id', $user->branch_id)
    //             ->whereNotIn('status', [2])->count(),
    //     ];

    //     // Transform attendance data by student
    //     $studentsAttendance = $this->groupAttendanceByStudent($attendances, $request->month ?? date('Y-m'));

    //     return response()->json([
    //         'status' => 200,
    //         'message' => 'Attendance list retrieved successfully',
    //         'data' => [
    //             'current_page' => $attendances->currentPage(),
    //             'last_page' => $attendances->lastPage(),
    //             'per_page' => $attendances->perPage(),
    //             'total' => $attendances->total(),
    //             'next_page_url' => $attendances->nextPageUrl(),
    //             'prev_page_url' => $attendances->previousPageUrl(),
    //             'items' => $studentsAttendance,
    //             'batches' => $batches,
    //             'summary' => $summary,
    //             'days_in_month' => $this->getDaysInMonth($request->month ?? date('Y-m'))
    //         ]
    //     ], 200);
    // }

    public function listAttendance(Request $request)
    {
        $user = $request->user();

        // ========================
        // STUDENT BASE QUERY
        // ========================
        $query = Student::with([
            'attendances' => function ($q) use ($request) {
                if ($request->filled('month')) {
                    $q->whereYear('date', Carbon::parse($request->month)->year)
                    ->whereMonth('date', Carbon::parse($request->month)->month);
                }


                $q->select('id', 'student_id', 'date', 'attendance', 'remarks','batch_id')
                ->latest('date');
            },
            //  FIXED ambiguous column issue
            'batch:batches.id,batch_name',
        ]);

        // ========================
        // FILTERS
        // ========================

        //  Correct batch filter
        if ($request->filled('batch_id')) {
            $query->whereHas('attendances', function ($q) use ($request) {
                $q->where('batch_id', $request->batch_id);
            });
        }

        // Search
        if ($request->filled('search')) {
            $search = $request->search;

            $query->where(function ($q) use ($search) {
                $q->where('student_name', 'like', "%{$search}%")
                ->orWhere('std_id', 'like', "%{$search}%");
            });
        }

        // Branch + active students
        $query->where('branch_id', $user->branch_id)
            ->whereNotIn('status', [2]);

        // ========================
        // PAGINATION
        // ========================
        $perPage = $request->per_page ?? 25;

        $students = $query
            ->select('id', 'student_name', 'student_mobile', 'std_id', 'image')
            ->paginate($perPage);

        // ========================
        // BATCH LIST
        // ========================
        $batches = Batch::where('branch_id', $user->branch_id)
            ->where('status', 0)
            ->select('id', 'batch_name')
            ->get();

        // ========================
        // SUMMARY
        // ========================
        $summary = [
            'total_present' => StudentAttendance::whereHas('student', function ($q) use ($user) {
                $q->where('branch_id', $user->branch_id);
            })->where('attendance', 'present')->count(),

            'total_absent' => StudentAttendance::whereHas('student', function ($q) use ($user) {
                $q->where('branch_id', $user->branch_id);
            })->where('attendance', 'absent')->count(),

            'total_students' => Student::where('branch_id', $user->branch_id)
                ->whereNotIn('status', [2])->count(),
        ];

        // ========================
        // TRANSFORM DATA
        // ========================
        $studentsAttendance = $this->groupAttendanceByStudent(
            $students,
            $request->month ?? date('Y-m')
        );

        // ========================
        // RESPONSE (UNCHANGED FORMAT)
        // ========================
        return response()->json([
            'status' => 200,
            'message' => 'Attendance list retrieved successfully',
            'data' => [
                'current_page' => $students->currentPage(),
                'last_page' => $students->lastPage(),
                'per_page' => $students->perPage(),
                'total' => $students->total(),
                'next_page_url' => $students->nextPageUrl(),
                'prev_page_url' => $students->previousPageUrl(),
                'items' => $studentsAttendance,
                'batches' => $batches,
                'summary' => $summary,
                'days_in_month' => $this->getDaysInMonth($request->month ?? date('Y-m'))
            ]
        ], 200);
    }

    private function groupAttendanceByStudent($students, $month)
    {
        $result = [];

        foreach ($students as $student) {

            $attendanceMap = [];

            if (!empty($student->attendances)) {
                foreach ($student->attendances as $att) {
                    $attendanceMap[$att->date] = $att->attendance;
                }
            }

            $result[] = [
                'id' => $student->id,
                'student_name' => $student->student_name,
                'student_mobile' => $student->student_mobile,
                'std_id' => $student->std_id,
                'image' => $student->image,
                'course' => $student->batch->batch_name ?? 'N/A',
                'attendance' => $attendanceMap, // even empty
            ];
        }

        return $result;
    }

    public function getAttendanceByBatch(Request $request, $batchId)
    {
        $user = $request->user();

        $month = $request->month ?? date('Y-m');

        $students = Student::where('branch_id', $user->branch_id)
            ->where('batch_id', $batchId)
            ->whereNotIn('status', [2])
            ->select('id', 'student_name', 'std_id', 'image')
            ->get();

        $attendanceData = [];

        foreach ($students as $student) {
            $attendanceRecords = StudentAttendance::where('student_id', $student->id)
                ->whereYear('date', Carbon::parse($month)->year)
                ->whereMonth('date', Carbon::parse($month)->month)
                ->get()
                ->keyBy(function ($item) {
                    return Carbon::parse($item->date)->format('Y-m-d');
                });

            $attendanceData[] = [
                'id' => $student->id,
                'student_name' => $student->student_name,
                'std_id' => $student->std_id,
                'image' => $student->image,
                'attendance' => $attendanceRecords
            ];
        }

        return response()->json([
            'status' => 200,
            'message' => 'Attendance by batch retrieved successfully',
            'data' => [
                'students' => $attendanceData,
                'days_in_month' => $this->getDaysInMonth($month)
            ]
        ], 200);
    }

    public function updateAttendance(Request $request)
    {
        $user = $request->user();

        $validator = Validator::make($request->all(), [
            'student_id' => 'required|exists:students,id',
            'date' => 'required|date',
            'attendance' => 'required|in:present,absent',
            'remarks' => 'nullable|string'
        ]);

        if ($validator->fails()) {
            return response()->json([
                'status' => 422,
                'message' => 'Validation failed',
                'errors' => $validator->errors()
            ], 422);
        }

        $attendance = StudentAttendance::updateOrCreate(
            [
                'student_id' => $request->student_id,
                'date' => Carbon::parse($request->date)->format('Y-m-d'),
                'branch_id' => $user->branch_id
            ],
            [
                'attendance' => $request->attendance,
                'remarks' => $request->remarks,
                'updated_by' => $user->staff_id
            ]
        );

        return response()->json([
            'status' => 200,
            'message' => 'Attendance updated successfully',
            'data' => $attendance
        ], 200);
    }

    public function bulkUpdateAttendance(Request $request)
    {
        $user = $request->user();

        $validator = Validator::make($request->all(), [
            'attendances' => 'required|array',
            'attendances.*.student_id' => 'required|exists:students,id',
            'attendances.*.date' => 'required|date',
            'attendances.*.attendance' => 'required|in:present,absent'
        ]);

        if ($validator->fails()) {
            return response()->json([
                'status' => 422,
                'message' => 'Validation failed',
                'errors' => $validator->errors()
            ], 422);
        }

        $updated = [];
        foreach ($request->attendances as $attendanceData) {
            $attendance = StudentAttendance::updateOrCreate(
                [
                    'student_id' => $attendanceData['student_id'],
                    'date' => Carbon::parse($attendanceData['date'])->format('Y-m-d'),
                    'branch_id' => $user->branch_id
                ],
                [
                    'attendance' => $attendanceData['attendance'],
                    'remarks' => $attendanceData['remarks'] ?? null,
                    'updated_by' => $user->staff_id
                ]
            );
            $updated[] = $attendance;
        }

        return response()->json([
            'status' => 200,
            'message' => 'Bulk attendance updated successfully',
            'data' => $updated
        ], 200);
    }


    private function getDaysInMonth($month)
    {
        $date = Carbon::parse($month);
        $daysInMonth = $date->daysInMonth;
        $days = [];

        for ($i = 1; $i <= $daysInMonth; $i++) {
            $currentDate = Carbon::parse($month)->setDay($i);
            $days[] = [
                'day' => $i,
                'date' => $currentDate->format('Y-m-d'),
                'is_weekend' => $currentDate->isWeekend(),
                'day_name' => $currentDate->format('D')
            ];
        }

        return $days;
    }
}
