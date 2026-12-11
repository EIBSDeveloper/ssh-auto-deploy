<?php

namespace App\Http\Controllers\API\MobileApp;

use App\Http\Controllers\Controller;
use Illuminate\Support\Facades\Validator;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Cookie;
use Illuminate\Support\Facades\Hash;
use Carbon\Carbon;
use Illuminate\Support\Facades\DB;
use App\Models\Student;
use App\Models\Schedule;
use App\Models\FeeManagement;
use App\Models\Transaction;
use App\Models\Topic;
use App\Models\Subtopic;
use App\Models\CourseModule;
use App\Models\Batch;
use App\Models\StudentAttendance;
use App\Models\Training;
use App\Models\ScheduleInterview;
use App\Models\Notifications;
use App\Models\ExtendedBatch;
use App\Models\StudentAssignment;
use App\Models\JobSave;
use App\Models\StudentFeedback;
use App\Models\PlacedStudent;
use App\Models\MaterialAssign;
use App\Models\StudentTicket;
use App\Models\TicketCategory;
use Illuminate\Support\Str;
use Illuminate\Support\Facades\Storage;
use App\Traits\NotifiableTrait;

class StudentAppController extends Controller
{
    use NotifiableTrait;

    public function studentLogin(Request $request)
    {
     $validator = Validator::make($request->all(), [
            'user_name' => 'required',
            'password' => 'required|min:4',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'status' => 422,
                'message' => 'Validation error',
                'errors' => $validator->errors()
            ], 422);
        }

        $student = Student::where('user_name', $request->user_name)->first();

        if (!$student) {
            return response()->json([
                'status' => 401,
                'message' => 'Invalid credentials'
            ], 401);
        }

        if ($student->status != 0) {
            return response()->json([
                'status' => 403,
                'message' => 'Account inactive. Contact admin.'
            ], 403);
        }

        if (!Hash::check($request->password, $student->password)) {
            return response()->json([
                'status' => 401,
                'message' => 'Invalid credentials'
            ], 401);
        }

        // create token
        $token = $student->createToken('student_token')->plainTextToken;

        return response()->json([
            'status' => 200,
            'message' => 'Login successful',
            'data' => [
                'student' => $student,
                'token'   => $token
            ]
        ], 200);
    }

    public function profile(Request $request)
    {
        $user = $request->user();

        $student = Student::with([
            'branch',
            'latestTraining.batch.course',
            'latestTraining.batch.schedules',
            'feeManagement' => function($query) {
                $query->where('installment_status', 'pending');
            }
        ])->where('id', $user->id)->first();

        if (!$student) {
            return response()->json([
                'status' => 401,
                'message' => 'Student Not found'
            ], 401);
        }

        // Get latest training
        $latestTraining = $student->latestTraining;

        // Calculate attendance percentage
        $attendancePercentage = 0;
        $classProgress = 0;
        $courseName = '';
        $courseCategory = '';

        if ($latestTraining && $latestTraining->batch) {
            $batch = $latestTraining->batch;

            // Get course details
            if ($batch->course) {
                $courseName = $batch->course->course_name;
                $courseCategory = $batch->course->category ?? 'General';
            }

            // Calculate attendance percentage
            $totalSchedules = Schedule::where('batch_id', $batch->id)->count();
            $presentSchedules = StudentAttendance::where('student_id', $student->id)
                ->whereIn('schedule_id', function($query) use ($batch) {
                    $query->select('id')
                        ->from('schedules')
                        ->where('batch_id', $batch->id);
                })
                ->where('attendance', 'present')
                ->count();

            $attendancePercentage = $totalSchedules > 0
                ? round(($presentSchedules / $totalSchedules) * 100)
                : 0;

            // Calculate class progress based on completed schedules
            $completedSchedules = Schedule::where('batch_id', $batch->id)
                ->where('date', '<', Carbon::today())
                ->count();

            $classProgress = $totalSchedules > 0
                ? round(($completedSchedules / $totalSchedules) * 100)
                : 0;
        }

        // Calculate payment pending
        $paymentPending = 0;
        if ($student->feeManagement) {
            $paymentPending = $student->feeManagement->sum('amount');
        }

        // Format DOB
        $formattedDob = $student->dob ? Carbon::parse($student->dob)->format('d M Y') : null;
        // Get ALL paid transactions (actual payments made)
        $transactions = Transaction::where('student_id', $student->id)
            ->where('status', 'completed')
            ->where('type', 'credit')
            ->orderBy('transaction_date', 'desc') // Descending to get latest first
            ->get();

        $studentData = Training::where('student_id', $student->id)
                ->first();

        $feeQuery = FeeManagement::where('student_id', $student->id);


        $paidTotal = $transactions->sum('total');
        if($student->schedule == 1){
           // Calculate totals
             $totalFee = (clone $feeQuery)
            ->whereNull('parent_id')
            ->sum('total_amount');

            // $pendingTotal = $totalFee - $paidTotal;
            $pendingTotal = number_format($totalFee - $paidTotal, 2, '.', '');
        }else{
            // Calculate totals
           $totalFee = $studentData->total_fees;
           $pendingTotal = $studentData->balance_amount;
        }

        return response()->json([
            'status' => 200,
            'message' => 'Profile retrieved successfully',
            'data' => [
                'details' => [
                    [
                        'student_id'    => $student->id ?? " ",
                        'student_name'    => $student->student_name ?? " ",
                        'student_image'   => $student->profile_image_url ?? " ",
                        'student_code'    => $student->std_id ?? " ",
                        'student_email'   => $student->student_email ?? " ",
                        'student_mobile'  => $student->student_mobile ?? " ",
                        'student_dob'     => $formattedDob ?? " ",
                        'student_address' => $student->address ?? " ",
                        'course_category' => $courseCategory ?? " ",
                        'course_name'     => $courseName ?? " ",
                        'attendance_percentage' => $attendancePercentage ?? " ",
                        'payment_pending' => $pendingTotal ?? " ",
                        'class_progress'  => $classProgress ?? " ",
                        'latitude' => $student->branch->latitude,
                        'longitude' => $student->branch->longitude,
                        'instagram_url' => $student->branch->instagram_url,
                        'facebook_url' => $student->branch->facebook_url,
                        'x_url' => $student->branch->x_url,
                        'youtube_url' => $student->branch->youtube_url,
                    ]
                ]
            ]
        ], 200);
    }

    public function termUpdate(Request $request)
    {
        $student = $request->user();

        // Validate input
        $request->validate([
        'terms' => 'required|boolean'
        ]);

        $student->update([
        'terms' => $request->terms ? 1 : 0,
        ]);

        return response()->json([
        'status'  => 200,
        'message' => 'Student Terms confirmed.',
        'data'    => [
                'terms' => (bool) $student->terms
            ]
        ], 200);
    }

     public function logout(Request $request)
    {
        $student = auth()->user();
        $today = Carbon::today()->toDateString();
        $now   = Carbon::now();

        // revoke token
        $request->user()->currentAccessToken()->delete();

        return response()->json([
            'status' => 200,
            'message' => 'Logout successful'
        ], 200);
    }


    public function getAttendace(Request $request)
    {
        $user = $request->user();

        // 1. Get training
        $training = Training::where('student_id', $user->id)->first();

        if (!$training) {
            return response()->json([
                'status' => 404,
                'message' => 'Student not found'
            ], 404);
        }

        // 2. Validate batch (IMPORTANT)
        $batch = Batch::with('course')->find($training->batch_id);

        if (!$batch) {
            return response()->json([
                'status' => 404,
                'message' => 'Batch not found for this student'
            ], 404);
        }

        // 3. Get attendance (NO error if empty)
        $attendance = StudentAttendance::where('branch_id', $user->branch_id)
            ->where('student_id', $user->id)
            ->where('batch_id', $training->batch_id)
            ->select('id', 'date', 'attendance', 'branch_id', 'batch_id')
            ->orderBy('date', 'asc')
            ->get();

        // 4. Date calculations
        $start = Carbon::parse($batch->start_date);
        $end   = Carbon::parse($batch->end_date);
        //old
        // $totalDays = $start->diffInDays($end) + 1;

        //  $totalDays = Schedule::where('batch_id', $batch->id)
        //     // ->where('staff_id', $batch->staff_id)
        //     ->count();
        $totalDays = StudentAttendance::where('student_id', $user->id)
            ->where('batch_id', $batch->id)
            ->count();

        // 5. Attendance counts
        $present = $attendance->where('attendance', 'present')->count();
        $absent  = $attendance->where('attendance', 'absent')->count();

        // 6. Percentage
        $percentage = $totalDays > 0
            ? round(($present / $totalDays) * 100)
            : 0;

        // 7. Format attendance list
        $attendanceList = $attendance->map(function ($a) {
            return [
                'id' => $a->id,
                'date' => $a->date,
                'attendance' => $a->attendance,
            ];
        });

        // 8. Response
        return response()->json([
            'status' => 200,
            'message' => 'Attendance retrieved successfully',
            'data' => [
                'details' => [
                    [
                        'student_name' => $user->student_name ?? "",
                        'student_mobile' => $user->mobile ?? "", //  added
                        'student_url' => $user->profile_image_url ?? "",
                        'course_name' => $batch->course->course_name ?? "",
                        'overall_percentage' => $percentage,
                        'total_days' => $totalDays,
                        'total_present' => $present,
                        'total_absent' => $absent,
                        'start_date' => $batch->start_date,
                        'end_date' => $batch->end_date,
                    ]
                ],
                'attendance' => $attendanceList,
                'has_attendance' => !$attendance->isEmpty() //  optional flag
            ]
        ], 200);
    }

    public function getPayments(Request $request)
    {
        $user = $request->user();

        // Get student by user_id
        $student = Student::where('id', $user->id)->first();

        if (!$student) {
            return response()->json([
                'status' => 404,
                'message' => 'Student not found'
            ], 404);
        }

        // Get ALL paid transactions (actual payments made)
        $transactions = Transaction::where('student_id', $student->id)
            ->where('status', 'completed')
            ->where('type', 'credit')
            ->orderBy('transaction_date', 'desc') // Descending to get latest first
            ->get();

        // Get ALL fee schedules (installments)
        $allFees = FeeManagement::where('student_id', $student->id)
            ->where('type', 'installment')
            ->where('installment_status', '!=','paid')
            ->orderBy('due_date', 'asc')
            ->get();

        $studentData = Training::where('student_id', $student->id)
                ->first();


        $paidFeeIds = [];

        $feeQuery = FeeManagement::where('student_id', $student->id)->where('installment_status', '!=','paid');


        $paidTotal = $transactions->sum('total');
        if($student->schedule == 1){
           // Calculate totals
             $totalFee = (clone $feeQuery)
            ->whereNull('parent_id')
            ->sum('total_amount');

            // $pendingTotal = $totalFee - $paidTotal;
            $pendingTotal = number_format($totalFee - $paidTotal, 2, '.', '');
        }else{
            // Calculate totals
           $totalFee = $studentData->total_fees;
           $pendingTotal = $studentData->balance_amount;
        }



        $percentage = $totalFee > 0 ? round(($paidTotal / $totalFee) * 100) : 0;

        // Find next due date from pending fee schedules (not overdue)
        $nextDue = $allFees->first(function ($fee) use ($paidFeeIds) {
            return !in_array($fee->id, $paidFeeIds) && $fee->due_date->format('Y-m-d') >= now()->format('Y-m-d');
        });
        $nextDueDate = $nextDue ? $nextDue->due_date->format('Y-m-d') : null;

        // Build fees_schedules array
        $feesSchedules = [];

        // Add paid records from transactions (latest first)
        foreach ($transactions as $transaction) {
            $feesSchedules[] = [
                'id' => $transaction->id,
                'date' => $transaction->transaction_date->format('Y-m-d'),
                'amount' => (float) $transaction->total,
                'status' => 'paid'
            ];
        }

        // Add pending records from fee_management (sorted by due date)
        foreach ($allFees as $fee) {
            // Skip if this fee schedule is already fully paid
            if (in_array($fee->id, $paidFeeIds)) {
                continue;
            }

            // Determine status: overdue if due date is past today
            $today = now()->format('Y-m-d');
            $dueDate = $fee->due_date->format('Y-m-d');
            $status = $dueDate < $today ? 'overdue' : 'pending';

            $feesSchedules[] = [
                'id' => $fee->id,
                'date' => $fee->due_date->format('Y-m-d'),
                'amount' => (float) $fee->amount,
                'status' => $status
            ];
        }

        // Sort: paid records first (already in desc order), then pending/overdue by due date
        $paidRecords = array_filter($feesSchedules, function($item) {
            return $item['status'] === 'paid';
        });

        $unpaidRecords = array_filter($feesSchedules, function($item) {
            return $item['status'] !== 'paid';
        });

        // Sort unpaid records by due date (ascending)
        usort($unpaidRecords, function($a, $b) {
            return strtotime($a['date']) - strtotime($b['date']);
        });

        // Merge: paid first (already in correct order), then unpaid sorted by date
        $feesSchedules = array_merge(array_values($paidRecords), array_values($unpaidRecords));

        return response()->json([
            'status' => 200,
            'message' => 'Payments retrieved successfully',
            'data' => [
                'details' => [
                    [
                        'total_fee' =>  $totalFee,
                        'next_due_date' => $nextDueDate,
                        'percentage' => $percentage,
                        'paid_payments' =>  (string) $paidTotal,
                        'pending_payments' =>  $pendingTotal
                    ]
                ],
                'fees_schedules' => $feesSchedules
            ]
        ], 200);
    }

    //  public function getBatchDetails(Request $request)
    // {
    //     $user = $request->user();
    //     $batch_id = $request->batch_id;

    //     $student = Student::where('id', $user->id)->first();

    //     if (!$student) {
    //         return response()->json([
    //             'status' => false,
    //             'message' => 'Student not found'
    //         ], 401);
    //     }

    //     // Check if student is enrolled in this batch
    //     $isEnrolled = Training::where('student_id', $student->id)->where('batch_id', $batch_id)
    //         ->where('status', 'active')
    //         ->first();

    //     if (!$isEnrolled) {
    //         return response()->json([
    //             'status' => 403,
    //             'message' => 'You are not enrolled in this batch'
    //         ], 403);
    //     }

    //     $batch = Batch::with([
    //         'trainer:id,staff_name',
    //         'course:id,course_name,course_category_id',
    //         'schedules' => function($query) {
    //             $query->orderBy('date', 'asc')
    //                 ->orderBy('start_time', 'asc');
    //         }
    //     ])
    //     ->where('id', $isEnrolled->batch_id)
    //     ->where('status', 0)
    //     ->first();

    //     if (!$batch) {
    //         return response()->json([
    //             'status' => 404,
    //             'message' => 'Batch not found'
    //         ], 404);
    //     }

    //     // Get student count for this batch
    //     $studentCount = Training::where('batch_id', $batch->id)
    //         ->where('status', 'Active')
    //         ->count();

    //     // Calculate duration and progress
    //     $startDate = Carbon::parse($batch->start_date);
    //     $endDate = Carbon::parse($batch->end_date);
    //     $today = Carbon::today();

    //     if ($endDate->lt($startDate)) {
    //         $durationText = 'Invalid date';
    //         $progress = 0;
    //     } else {
    //         // Duration calculation
    //         $months = round($startDate->floatDiffInMonths($endDate));
    //         $years = floor($months / 12);
    //         $remainingMonths = $months % 12;

    //         if ($years > 0) {
    //             $durationText = $years . ' Month' . ($years > 1 ? 's ' : ' ');
    //             if ($remainingMonths > 0) {
    //                 $durationText .= $remainingMonths . ' Month' . ($remainingMonths > 1 ? 's' : '');
    //             }
    //         } else {
    //             $durationText = $months . ' Month' . ($months > 1 ? 's' : '');
    //         }

    //         // Progress calculation
    //         if ($today->lt($startDate)) {
    //             $progress = 0;
    //         } elseif ($today->gt($endDate)) {
    //             $progress = 100;
    //         } else {
    //             $totalDays = $startDate->diffInDays($endDate);
    //             $completedDays = $startDate->diffInDays($today);
    //             $progress = $totalDays > 0 ? round(($completedDays / $totalDays) * 100) : 0;
    //         }
    //     }

    //     // Hours per day calculation
    //     $startTime = Carbon::parse($batch->start_time);
    //     $endTime = Carbon::parse($batch->end_time);
    //     $minutes = $startTime->diffInMinutes($endTime);
    //     $hours = floor($minutes / 60);
    //     $remainingMinutes = $minutes % 60;

    //     if ($hours > 0) {
    //         $hoursText = $hours . ' Hour' . ($hours > 1 ? 's' : '');
    //         if ($remainingMinutes > 0) {
    //             $hoursText .= ' ' . $remainingMinutes . ' Min';
    //         }
    //     } else {
    //         $hoursText = $minutes . ' Min';
    //     }

    //     // Get total modules count
    //     $totalModules = CourseModule::where('course_id', $batch->course_id)->count();

    //     // Transform sessions
    //     $sessions = [];
    //     foreach ($batch->schedules as $schedule) {
    //         // Get the title
    //         $title = null;

    //         if ($schedule->subtopic_id) {
    //             $subtopic = Subtopic::find($schedule->subtopic_id);
    //             $title = $subtopic ? $subtopic->name : null;
    //         }

    //         if (!$title && $schedule->topic_id) {
    //             $topic = Topic::find($schedule->topic_id);
    //             $title = $topic ? $topic->name : null;
    //         }

    //         if (!$title && $schedule->module_id) {
    //             $module = CourseModule::find($schedule->module_id);
    //             $title = $module ? $module->module_title : null;
    //         }

    //         // Determine session status (0 = pending, 1 = completed, 2 = ongoing)
    //         $sessionDate = Carbon::parse($schedule->date);
    //         $sessionStatus = 0; // pending

    //         if ($sessionDate->lt($today)) {
    //             $sessionStatus = 1; // completed
    //         } elseif ($sessionDate->eq($today)) {
    //             $sessionStatus = 2; // ongoing/today
    //         }

    //         $sessions[] = [
    //             'id' => $schedule->id,
    //             'module_id' => $schedule->module_id,
    //             'date' => Carbon::parse($schedule->date)->format('d-M-Y'),
    //             'duration' => $schedule->duration ?? $hours,
    //             'title' => $title ?? 'Session ' . $schedule->id,
    //             'status' => $sessionStatus
    //         ];
    //     }

    //     // Transform materials (course modules with files)
    //     $materials = [];
    //     $courseModules = CourseModule::where('course_id', $batch->course_id)
    //         ->orderBy('order', 'asc')
    //         ->get();

    //     foreach ($courseModules as $module) {
    //         // Get materials for this module (topics and subtopics)
    //         $topics = Topic::where('module_id', $module->id)->get();

    //         foreach ($topics as $topic) {
    //             if ($topic->file_path) {
    //                 $materials[] = [
    //                     'id' => $topic->id,
    //                     'title' => $topic->name,
    //                     'file_path' => $topic->file_path,
    //                     'type' => 'topic',
    //                     'module_id' => $module->id
    //                 ];
    //             }

    //             // Get subtopics under this topic
    //             $subtopics = Subtopic::where('topic_id', $topic->id)->get();
    //             foreach ($subtopics as $subtopic) {
    //                 if ($subtopic->file_path) {
    //                     $materials[] = [
    //                         'id' => $subtopic->id,
    //                         'title' => $subtopic->name,
    //                         'file_path' => $subtopic->file_path,
    //                         'type' => 'subtopic',
    //                         'module_id' => $module->id,
    //                         'topic_id' => $topic->id
    //                     ];
    //                 }
    //             }
    //         }

    //         // Also include module-level files
    //         if ($module->file_path) {
    //             $materials[] = [
    //                 'id' => $module->id,
    //                 'title' => $module->module_title,
    //                 'file_path' => $module->file_path,
    //                 'type' => 'module',
    //                 'module_id' => $module->id
    //             ];
    //         }
    //     }

    //     $all_materials = [];
    //      // Get materials assigned to student
    //         $materialsAssigned = MaterialAssign::with([
    //         'material',
    //         'materialStock',
    //         'createdBy:staff_name,id'
    //         ])
    //         ->where('student_id', $user->id)
    //         ->orderBy('created_at', 'desc')
    //         ->get();

    //     $studyMaterials = [];
    //     $materialStocks = [];

    //     foreach ($materialsAssigned as $item) {

    //         //  Study Material
    //         if ($item->material) {
    //             $studyMaterials[] = [
    //                 'id' => $item->id,
    //                 'type' => 'study_material',
    //                 'name' => $item->material->name,
    //                 'items' => json_decode($item->material->items, true),
    //                 'total_qty' => $item->material->total_qty,
    //                 'item_types' => $item->material->item_types,
    //                 'created_at' => $item->created_at,
    //                 'created_by' => $item->createdBy?->staff_name
    //             ];
    //         }

    //         //  Material Stock
    //         if ($item->materialStock) {
    //             $materialStocks[] = [
    //                 'id' => $item->id,
    //                 'type' => 'material_stock',
    //                 'name' => $item->materialStock->name,
    //                 'quantity' => $item->materialStock->quantity,
    //                 'stock_count' => $item->materialStock->stock_count,
    //                 'cost' => $item->materialStock->cost,
    //                 'created_at' => $item->created_at,
    //                 'created_by' => $item->createdBy?->staff_name
    //             ];
    //         }
    //     }

    //     $all_materials = [
    //         'study_material' => array_values($studyMaterials),
    //         'material_stock' => array_values($materialStocks),
    //     ];

    //     $totalDays = Schedule::where('batch_id', $batch->id)
    //         // ->where('staff_id', $batch->staff_id)
    //         ->count();

    //     $completeDays = Schedule::where('batch_id', $batch->id)
    //         // ->where('staff_id', $batch->staff_id)
    //         ->where('status', 2)
    //         ->count();

    //     $progress = ($totalDays > 0)
    //         ? round(($completeDays / $totalDays) * 100)
    //         : 0;
    //     // Prepare final response
    //     $batchData = [
    //         'id' => $batch->id,
    //         'batch_name' => $batch->batch_name,
    //         'batch_code' => $batch->batch_code,
    //         'course' => [
    //             'id' => $batch->course->id,
    //             'name' => $batch->course->course_name,
    //             'image' => $batch->course->course_image_url
    //         ],
    //         'trainer' => [
    //             'id' => $batch->trainer->id,
    //             'name' => $batch->trainer->staff_name
    //         ],
    //         'duration' => trim($durationText),
    //         'start_date' => Carbon::parse($batch->start_date)->format('d-M-Y'),
    //         'end_date' => Carbon::parse($batch->end_date)->format('d-M-Y'),
    //         'student_count' => $studentCount,
    //         'hours_per_day' => $hoursText,
    //         'progress'      => $progress,
    //         'total_days'    => $totalDays,
    //         'complete_days' => $completeDays,
    //         'total_modules' => $totalModules,
    //         'total_sessions' => count($sessions)
    //     ];

    //     return response()->json([
    //         'status' => 200,
    //         'message' => 'Batch data fetched successfully',
    //         'data' => [
    //             'batch' => $batchData,
    //             'sessions' => $sessions,
    //             'materials' => $materials,
    //             'all_materials' => $all_materials
    //         ]
    //     ], 200);
    // }

    public function getBatchDetails(Request $request)
    {
        $user = $request->user();
        $batch_id = $request->batch_id;

        $student = Student::where('id', $user->id)->first();

        if (!$student) {
            return response()->json([
                'status' => false,
                'message' => 'Student not found'
            ], 401);
        }

        // Check if student is enrolled in this batch
        $isEnrolled = Training::where('student_id', $student->id)
            ->where('batch_id', $batch_id)
            ->where('status', 'active')
            ->first();

        if (!$isEnrolled) {
            return response()->json([
                'status' => 403,
                'message' => 'You are not enrolled in this batch'
            ], 403);
        }

        $batch = Batch::with([
            'trainer:id,staff_name',
            'course:id,course_name,course_category_id',
            'schedules' => function($query) {
                $query->where('status', 2)  // Only get schedules with status 2 completed
                    ->orderBy('date', 'asc')
                    ->orderBy('start_time', 'asc');
            }
        ])
        ->where('id', $isEnrolled->batch_id)
        ->where('status', 0)
        ->first();

        if (!$batch) {
            return response()->json([
                'status' => 404,
                'message' => 'Batch not found'
            ], 404);
        }

        $today = Carbon::today();
        $batchEndDate = Carbon::parse($batch->end_date);

        // ========== CHECK FOR EXTENDED BATCHES ==========
        // Check if student has active extended batches for this batch with future date
        $hasActiveExtendedBatch = ExtendedBatch::where('batch_id', $batch->id)
            ->where('student_id', $student->id)
            ->where('date', '>=', $today)
            ->where('status', 1) // Active
            ->exists();

        // Get extended batches for this student (for display)
        $extendedBatches = ExtendedBatch::where('batch_id', $batch->id)
            ->where('student_id', $student->id)
            ->where('status', 1)
            ->orderBy('date', 'asc')
            ->get();

        $hasExtendedSessions = $extendedBatches->count() > 0;

        // Format extended sessions for response
        $extendedSessionsList = $extendedBatches->map(function($extended) {
            $originalSchedule = Schedule::find($extended->schedule_id);

            return [
                'id' => $extended->id,
                'schedule_id' => $extended->schedule_id,
                'date' => $originalSchedule ? Carbon::parse($originalSchedule->date)->format('d-M-Y') : null,
                'duration' => $extended->duration ?? 0,
                'title' => $title ?? 'Session ' . $extended->id,
                'has_extended' =>true,
                'status' => $extended->status
            ];
        });

        // Get student count for this batch
        $studentCount = Training::where('batch_id', $batch->id)
            ->where('status', 'Active')
            ->count();

        // Calculate duration and progress
        $startDate = Carbon::parse($batch->start_date);
        $endDate = Carbon::parse($batch->end_date);

        if ($endDate->lt($startDate)) {
            $durationText = 'Invalid date';
            $progress = 0;
        } else {
            // Duration calculation
            $months = round($startDate->floatDiffInMonths($endDate));
            $years = floor($months / 12);
            $remainingMonths = $months % 12;

            if ($years > 0) {
                $durationText = $years . ' Year' . ($years > 1 ? 's ' : ' ');
                if ($remainingMonths > 0) {
                    $durationText .= $remainingMonths . ' Month' . ($remainingMonths > 1 ? 's' : '');
                }
            } else {
                $durationText = $months . ' Month' . ($months > 1 ? 's' : '');
            }

            // Progress calculation
            if ($today->lt($startDate)) {
                $progress = 0;
            } elseif ($today->gt($endDate)) {
                $progress = 100;
            } else {
                $totalDays = $startDate->diffInDays($endDate);
                $completedDays = $startDate->diffInDays($today);
                $progress = $totalDays > 0 ? round(($completedDays / $totalDays) * 100) : 0;
            }
        }

        // Hours per day calculation
        $startTime = Carbon::parse($batch->start_time);
        $endTime = Carbon::parse($batch->end_time);
        $minutes = $startTime->diffInMinutes($endTime);
        $hours = floor($minutes / 60);
        $remainingMinutes = $minutes % 60;

        if ($hours > 0) {
            $hoursText = $hours . ' Hour' . ($hours > 1 ? 's' : '');
            if ($remainingMinutes > 0) {
                $hoursText .= ' ' . $remainingMinutes . ' Min';
            }
        } else {
            $hoursText = $minutes . ' Min';
        }

        // Get total modules count
        $totalModules = CourseModule::where('course_id', $batch->course_id)->count();

        // Transform sessions (only show future or today's sessions)
        $sessions = [];
        foreach ($batch->schedules as $schedule) {
            $scheduleDate = Carbon::parse($schedule->date);

            // Skip past sessions unless they have extended batches
            // if ($scheduleDate->lt($today)) {
            //     $hasExtended = $extendedBatches->where('schedule_id', $schedule->id)->isNotEmpty();
            //     if (!$hasExtended) {
            //         continue;
            //     }
            // }

            // Get the title
            $title = null;

            if ($schedule->subtopic_id) {
                $subtopic = Subtopic::find($schedule->subtopic_id);
                $title = $subtopic ? $subtopic->name : null;
            }

            if (!$title && $schedule->topic_id) {
                $topic = Topic::find($schedule->topic_id);
                $title = $topic ? $topic->name : null;
            }

            if (!$title && $schedule->module_id) {
                $module = CourseModule::find($schedule->module_id);
                $title = $module ? $module->module_title : null;
            }

            // Determine session status (0 = pending, 1 = completed, 2 = ongoing/today)
            $sessionStatus = 0;
            if ($scheduleDate->lt($today)) {
                $sessionStatus = 1; // completed
            } elseif ($scheduleDate->eq($today)) {
                $sessionStatus = 2; // ongoing/today
            }

            // Check if this session has an extended batch
            $hasExtendedForSession = $extendedBatches->where('schedule_id', $schedule->id)->isNotEmpty();
            $extendedSessionData = $extendedBatches->where('schedule_id', $schedule->id)->first();

            $sessions[] = [
                'id' => $schedule->id,
                'module_id' => $schedule->module_id,
                'date' => Carbon::parse($schedule->date)->format('d-M-Y'),
                'duration' => $schedule->duration ?? $hours,
                'title' => $title ?? 'Session ' . $schedule->id,
                'status' => $sessionStatus,
                'has_extended' => $hasExtendedForSession,
            ];
        }

        // Transform materials (course modules with files)
        $materials = [];
        $courseModules = CourseModule::where('course_id', $batch->course_id)
            ->orderBy('order', 'asc')
            ->get();

        foreach ($courseModules as $module) {
            // Get topics under this module
            $topics = Topic::where('module_id', $module->id)->get();

            foreach ($topics as $topic) {
                if ($topic->file_path) {
                    $materials[] = [
                        'id' => $topic->id,
                        'title' => $topic->name,
                        'file_path' => url($topic->file_path),
                        'type' => 'topic',
                        'module_id' => $module->id
                    ];
                }

                // Get subtopics under this topic
                $subtopics = Subtopic::where('topic_id', $topic->id)->get();
                foreach ($subtopics as $subtopic) {
                    if ($subtopic->file_path) {
                        $materials[] = [
                            'id' => $subtopic->id,
                            'title' => $subtopic->name,
                            'file_path' => url($subtopic->file_path),
                            'type' => 'subtopic',
                            'module_id' => $module->id,
                            'topic_id' => $topic->id
                        ];
                    }
                }
            }

            // Also include module-level files
            if ($module->file_path) {
                $materials[] = [
                    'id' => $module->id,
                    'title' => $module->module_title,
                    'file_path' => url($module->file_path),
                    'type' => 'module',
                    'module_id' => $module->id
                ];
            }
        }

        // ========== GET ASSIGNED MATERIALS (Study Material & Material Stock) ==========
        
        // $materialsAssigned = MaterialAssign::with([
        //     'material',
        //     'materialStock',
        //     'createdBy:staff_name,id'
        // ])
        // ->where('student_id', $user->id)
        // ->orderBy('created_at', 'desc')
        // ->get();

        // $studyMaterials = [];
        // $materialStocks = [];

        // foreach ($materialsAssigned as $item) {
        //     // Study Material
        //     if ($item->material) {
        //         $studyMaterials[] = [
        //             'id' => $item->id,
        //             'type' => 'study_material',
        //             'name' => $item->material->name,
        //             'items' => json_decode($item->material->items, true),
        //             'total_qty' => $item->material->total_qty,
        //             'item_types' => $item->material->item_types,
        //             'created_at' => $item->created_at,
        //             'created_by' => $item->createdBy?->staff_name
        //         ];
        //     }

        //     // Material Stock
        //     if ($item->materialStock) {
        //         $materialStocks[] = [
        //             'id' => $item->id,
        //             'type' => 'material_stock',
        //             'name' => $item->materialStock->name,
        //             'quantity' => strval((int)$item->materialStock->quantity),
        //             'stock_count' => $item->materialStock->stock_count,
        //             'cost' => $item->materialStock->cost,
        //             'created_at' => $item->created_at,
        //             'created_by' => $item->createdBy?->staff_name
        //         ];
        //     }
        // }

        
        $materialsAssigned = MaterialAssign::with([
            'material',
            'materialStock',
            'materialStock.unit:id,name',
            'createdBy:staff_name,id'
        ])
        ->where('student_id', $user->id)
        ->orderBy('created_at', 'desc')
        ->get();
 
        $studyMaterials = [];
        $materialStocks = [];
 
        foreach ($materialsAssigned as $item) {
            // Study Material
            if ($item->material) {
                $studyMaterials[] = [
                    'id' => $item->id,
                    'type' => 'study_material',
                    'name' => $item->material->name,
                    'items' => json_decode($item->material->items, true),
                    'total_qty' => $item->material->total_qty,
                    'item_types' => $item->material->item_types,
                    'created_at' => $item->created_at,
                    'created_by' => $item->createdBy?->staff_name
                ];
            }
 
            // Material Stock
            if ($item->materialStock) {
                $materialStocks[] = [
                    'id' => $item->id,
                    'type' => 'material_stock',
                    'name' => $item->materialStock->name,
                    'quantity' => trim(
                        (int)$item->materialStock->quantity . ' ' . ($item->materialStock->unit->name ?? '')
                    ),
                    'stock_count' => $item->materialStock->stock_count,
                    'cost' => $item->materialStock->cost,
                    'created_at' => $item->created_at,
                    'created_by' => $item->createdBy?->staff_name
                ];
            }
        }
        
        $all_materials = [
            'study_material' => array_values($studyMaterials),
            'material_stock' => array_values($materialStocks),
        ];

        $totalDays = Schedule::where('batch_id', $batch->id)->count();
        $completeDays = Schedule::where('batch_id', $batch->id)
            ->where('status', 2)
            ->count();

        $progressCalc = ($totalDays > 0) ? round(($completeDays / $totalDays) * 100) : 0;

        // Prepare final response
        $batchData = [
            'id' => $batch->id,
            'batch_name' => $batch->batch_name,
            'batch_code' => $batch->batch_code,
            'course' => [
                'id' => $batch->course->id,
                'name' => $batch->course->course_name,
                'image' => $batch->course->course_image_url
            ],
            'trainer' => [
                'id' => $batch->trainer->id,
                'name' => $batch->trainer->staff_name
            ],
            'duration' => trim($durationText),
            'start_date' => Carbon::parse($batch->start_date)->format('d-M-Y'),
            'end_date' => Carbon::parse($batch->end_date)->format('d-M-Y'),
            'student_count' => $studentCount,
            'hours_per_day' => $hoursText,
            'progress' => $progressCalc,
            'total_days' => $totalDays,
            'complete_days' => $completeDays,
            'total_modules' => $totalModules,
            'total_sessions' => count($sessions),
            'has_extended_sessions' => $hasExtendedSessions,
            'is_batch_ended' => $today->gt($batchEndDate),
            'has_active_extended' => $hasActiveExtendedBatch
        ];

        return response()->json([
            'status' => 200,
            'message' => 'Batch data fetched successfully',
            'data' => [
                'batch' => $batchData,
                'sessions' => $sessions,
                'extended_sessions' => $extendedSessionsList,
                'materials' => $materials,
                'all_materials' => $all_materials
            ]
        ], 200);
    }

     public function getStudentSessionId(Request $request)
    {
        $user = $request->user();
       $scheduleId = $request->schedule_id;

        // Get the schedule/session with all relationships
        $session = Schedule::with([
            'batch:id,batch_name,start_date,end_date,start_time,end_time',
            'course:id,course_name',
            'module:id,module_title,duration,description',
            'module.topics:id,module_id,topic_title',
        ])
        ->where('id', $scheduleId)
        ->where('status', 2)
        ->first();

        if (!$session) {
            return response()->json([
                'status' => 404,
                'message' => 'Session not found'
            ], 404);
        }

        // Verify that this session belongs to a batch assigned to this trainer
        $batch = Batch::where('id', $session->batch_id)
            ->where('status', 0)
            ->first();

        if (!$batch) {
            return response()->json([
                'status' => 403,
                'message' => 'You do not have access to this session'
            ], 403);
        }

        // Calculate batch duration and progress
        $startDate = Carbon::parse($batch->start_date);
        $endDate = Carbon::parse($batch->end_date);
        $today = Carbon::today();

        // Duration calculation
        if ($endDate->lt($startDate)) {
            $durationText = 'Invalid date';
            $progress = 0;
        } else {
            $months = round($startDate->floatDiffInMonths($endDate));
            $years = floor($months / 12);
            $remainingMonths = $months % 12;

            if ($years > 0) {
                $durationText = $years . ' Month' . ($years > 1 ? 's ' : ' ');
                if ($remainingMonths > 0) {
                    $durationText .= $remainingMonths . ' Month' . ($remainingMonths > 1 ? 's' : '');
                }
            } else {
                $durationText = $months . ' Month' . ($months > 1 ? 's' : '');
            }

            // Progress calculation
            if ($today->lt($startDate)) {
                $progress = 0;
            } elseif ($today->gt($endDate)) {
                $progress = 100;
            } else {
                $totalDays = $startDate->diffInDays($endDate);
                $completedDays = $startDate->diffInDays($today);
                $progress = $totalDays > 0 ? round(($completedDays / $totalDays) * 100) : 0;
            }
        }

        // Hours per day calculation
        $startTime = Carbon::parse($batch->start_time);
        $endTime = Carbon::parse($batch->end_time);
        $minutes = $startTime->diffInMinutes($endTime);
        $hours = floor($minutes / 60);
        $remainingMinutes = $minutes % 60;

        if ($hours > 0) {
            $hoursText = $hours . ' Hour' . ($hours > 1 ? 's' : '');
            if ($remainingMinutes > 0) {
                $hoursText .= ' ' . $remainingMinutes . ' Min';
            }
        } else {
            $hoursText = $minutes . ' Min';
        }

        // Get total modules and sessions count for this batch
        $totalModules = CourseModule::where('course_id', $batch->course_id)->count();
        $totalSessions = Schedule::where('batch_id', $batch->id)->count();

        // Prepare batch data
        $batchData = [
            'id' => $batch->id,
            'batch_name' => $batch->batch_name,
            'duration' => $durationText,
            'hours_per_day' => $hoursText,
            'progress' => $progress,
            'total_modules' => $totalModules,
            'total_sessions' => $totalSessions
        ];

        $feedbackExists = StudentFeedback::where('student_id', $user->id)
        ->where('schedule_id', $session->id)
        ->exists();

         $totalDays = Schedule::where('batch_id', $batch->id)
            ->count();

        $completeDays = Schedule::where('batch_id', $batch->id)
            ->where('status', 2)
            ->count();

        $progress = ($totalDays > 0)
            ? round(($completeDays / $totalDays) * 100)
            : 0;
        // Build clean session data with module, topics, and subtopics
        $sessionData = [
            'id' => $session->id,
            'date' => $session->date ? Carbon::parse($session->date)->format('d-M-Y') : null,
            'start_time' => $session->start_time ? Carbon::parse($session->start_time)->format('h:i A') : null,
            'end_time' => $session->end_time ? Carbon::parse($session->end_time)->format('h:i A') : null,
            'duration' => $session->duration,
            'status' => $session->status,
            'feedback' => $feedbackExists,
            'progress' => $progress,
            'totalDays' => $totalDays,
            'completeDays' => $completeDays,
            'course' => [
                'id' => optional($session->course)->id ?? " ",
                'name' => optional($session->course)->course_name ?? " "
            ],
            'module' => [
                'id' => optional($session->module)->id ?? " ",
                'title' => optional($session->module)->module_title ?? " ",
                'duration' => optional($session->module)->duration ?? " ",
                'description' => optional($session->module)->description ?? " ",
                'topics' => $session->module && $session->module->topics
                    ? $session->module->topics->map(function($topic) {
                        return [
                            'id' => $topic->id ?? " ",
                            'title' => $topic->topic_title ?? " "
                        ];
                    })
                    : []
            ]
        ];

        return response()->json([
            'status' => 200,
            'message' => 'Session data fetched successfully',
            'data' => [
                // 'batch' => $batchData,
                'session' => $sessionData
            ]
        ], 200);
    }

     public function getStudentFeedBackFetch(Request $request)
    {
         $user = $request->user();
        $moduleId = $request->module_id;

        // Get the schedule/session with all relationships
        $session = Schedule::with([
            'batch:id,batch_name,start_date,end_date,start_time,end_time',
            'course:id,course_name',
            'module:id,module_title,duration,description',
            'module.topics:id,module_id,topic_title',
        ])
        ->where('id', $moduleId)
        ->first();

         return response()->json([
            'status' => 200,
            'message' => 'Session data fetched successfully',
            'data' => $session
        ], 200);
    }

    public function studentFeedBackSave(Request $request)
    {
        $user = $request->user();

        try {
            $request->validate([
                'schedule_id' => 'required|exists:schedules,id',
                'rating' => 'required|integer|min:1|max:5',
                'description' => 'nullable|string'
            ]);

            $moduleId = $request->schedule_id;

            $isEnrolled = Schedule::where('id', $request->schedule_id)
            ->first();

            // Check existing feedback
            $feedback = StudentFeedback::where('student_id', $user->id)
                ->where('schedule_id', $moduleId)
                ->first();

            if ($feedback) {
                //  UPDATE
                $feedback->update([
                    'rating' => $request->rating,
                    'description' => $request->description,
                    'date' => now()
                ]);

                return response()->json([
                    'status' => 200,
                    'message' => 'Feedback updated successfully'
                ]);
            } else {
                //  CREATE
                StudentFeedback::create([
                    'student_id' => $user->id,
                    'branch_id' => $user->branch_id,
                    'schedule_id' => $moduleId,
                    'staff_id' => $isEnrolled->staff_id,
                    'rating' => $request->rating,
                    'description' => $request->description,
                    'date' => now()
                ]);

                // Send notification
                $this->sendNotification(
                    $user->branch_id,
                    $user->id,
                    "Student App",
                    "Feedback Submitted ",
                    "Your feedback has been recorded.",
                    $user->id
                );

                return response()->json([
                    'status' => 200,
                    'message' => 'Feedback submitted successfully'
                ]);
            }

        } catch (\Exception $e) {
            return response()->json([
                'status' => false,
                'message' => 'Something went wrong',
                'error' => $e->getMessage()
            ], 500);
        }
    }

     public function placementList(Request $request)
    {
       try {
            $user = $request->user();
            $perPage = (int) $request->input('per_page', 10);
            $search = $request->input('search', '');
            $status = $request->input('status');
            $branchId = $request->input('branch_id', $user->branch_id);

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
            $interviews->getCollection()->transform(function ($interview) use ($user) {
                 $isSaved = JobSave::where('student_id', $user->id)
                    ->where('interview_id', $interview->id)
                    ->exists();
                return [
                    'id' => $interview->id,
                    'company_name' => $interview->company_name ?? " ",
                    'job_role' => $interview->job_role ?? " ",
                    'date' => $interview->date ? $interview->date->format('Y-m-d') : " ",
                    'time' => $interview->formatted_time ?? " ",
                    'package' => $interview->package ?? " ",
                    'address' => $interview->address ?? " ",
                    'status' => $interview->status_text ?? " ",
                    'is_saved' => $isSaved
                ];
            });

            return response()->json([
                'status' => 200,
                'message' => 'Interviews retrieved successfully',
                 'data' => [
                    'current_page' => $interviews->currentPage(),
                    'total' => $interviews->total(),
                    'interviews' => $interviews->items()
                ]
            ], 200);

        } catch (\Exception $e) {
            return response()->json([
                'status' => false,
                'message' => 'Failed to retrieve interviews',
                'error' => $e->getMessage()
            ], 500);
        }

    }

    public function placementSavedList(Request $request)
    {
        try {
            $user = $request->user();
            $perPage = (int) $request->input('per_page', 25);
            $search = $request->input('search', '');

            //  Get saved interview IDs first
            $savedIds = JobSave::where('student_id', $user->id)
                ->pluck('interview_id')
                ->toArray();

            //  If no saved jobs
            if (empty($savedIds)) {
                return response()->json([
                    'status' => 200,
                    'message' => 'No saved jobs found',
                    'data' => [
                        'current_page' => 1,
                        'total' => 0,
                        'interviews' => []
                    ]
                ]);
            }

            //  Fetch ONLY saved interviews
            $query = ScheduleInterview::whereIn('id', $savedIds);

            //  Search filter
            if (!empty($search)) {
                $query->where(function ($q) use ($search) {
                    $q->where('company_name', 'like', "%{$search}%")
                    ->orWhere('job_role', 'like', "%{$search}%");
                });
            }

            //  Order
            $query->orderBy('date', 'desc');

            $interviews = $query->paginate($perPage);

            //  Transform (no extra queries now )
            $interviews->getCollection()->transform(function ($interview) {
                return [
                    'id' => $interview->id,
                    'company_name' => $interview->company_name ?? " ",
                    'job_role' => $interview->job_role ?? " ",
                    'date' => $interview->date ? $interview->date->format('Y-m-d') : " ",
                    'time' => $interview->formatted_time ?? " ",
                    'package' => $interview->package ?? " ",
                    'status' => $interview->status_text ?? " ",
                    'is_saved' => true // always true here
                ];
            });

            return response()->json([
                'status' => 200,
                'message' => 'Saved jobs retrieved successfully',
                'data' => [
                    'current_page' => $interviews->currentPage(),
                    'total' => $interviews->total(),
                    'interviews' => $interviews->items()
                ]
            ], 200);

        } catch (\Exception $e) {
            return response()->json([
                'status' => false,
                'message' => 'Failed to retrieve saved jobs',
                'error' => $e->getMessage()
            ], 500);
        }
    }

     public function placementView(Request $request, $id)
    {
        $user = $request->user();

        try {
            $interview = ScheduleInterview::with([
                'branch:id,branch_name',
                'shortlistedStudents.student:id,student_name,image'
            ])
            ->where('id', $id)
            ->where('branch_id', $user->branch_id)
            ->first();

            if (!$interview) {
                return response()->json([
                    'status' => 404,
                    'message' => 'Interview not found'
                ], 404);
            }

            // Transform shortlisted students (lightweight)
            $students = $interview->shortlistedStudents->map(function ($placed) {
                return [
                    'id' => optional($placed->student)->id ?? " ",
                    'name' => optional($placed->student)->student_name ?? " ",
                    'avatar' => optional($placed->student)->profile_pic_url ?? " ",
                    'status' => $placed->status_text ?? " "
                ];
            });

            // Final response
            $data = [
                'id' => $interview->id,
                'company_name' => $interview->company_name ?? " ",
                'job_role' => $interview->job_role ?? " ",
                'date' => $interview->date ? $interview->date->format('Y-m-d') : " ",
                'time' => $interview->formatted_time ?? " ",
                'package' => $interview->package ?? " ",
                'address' => $interview->address ?? " ",
                'description' => $interview->description ?? " ",
                'status' => $interview->status_text ?? " ",
            ];

            return response()->json([
                'status' => 200,
                'message' => 'Interview details fetched successfully',
                'data' => $data
            ], 200);

        } catch (\Exception $e) {
            return response()->json([
                'status' => false,
                'message' => 'Failed to fetch interview details',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    public function jobSave(Request $request)
    {
        $user = $request->user();
        $id = $request->job_id;

        try {
            // Check interview exists
            $interview = ScheduleInterview::find($id);
            if (!$interview) {
                return response()->json([
                    'status' => 404,
                    'message' => 'Interview not found'
                ], 404);
            }

            // Check already saved
            $existing = JobSave::where('student_id', $user->id)
                ->where('interview_id', $id)
                ->first();

            if ($existing) {
                // 👉 UNDO (remove save)
                $existing->delete();

                return response()->json([
                    'status' => 200,
                    'message' => 'Job removed from saved',
                    'saved' => false
                ], 200);
            } else {
                //  SAVE
                JobSave::create([
                    'student_id' => $user->id,
                    'interview_id' => $id
                ]);

                return response()->json([
                    'status' => 200,
                    'message' => 'Job saved successfully',
                    'saved' => true
                ], 200);
            }

        } catch (\Exception $e) {
            return response()->json([
                'status' => false,
                'message' => 'Something went wrong',
                'error' => $e->getMessage()
            ], 500);
        }
    }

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
                });
            }

            if (!empty($status)) {
                $query->where('status', $status);
            }

            $placedStudents = $query->orderBy('created_at', 'desc')->paginate($perPage);

            $transformedData = $placedStudents->getCollection()->transform(function ($placed) {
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
                        'package' => $placed->interview->package
                    ],
                    'selected_date' => \Carbon\Carbon::parse($placed->selected_date)->toDateString(),
                    'status' => $placed->status,
                    'status_text' => $placed->status_text
                ];
            });

            return response()->json([
                'status' => true,
                'message' => 'Placed students retrieved successfully',
                'data' => [
                    'current_page' => $placedStudents->currentPage(),
                    'per_page' => $placedStudents->perPage(),
                    'total' => $placedStudents->total(),
                    'last_page' => $placedStudents->lastPage(),
                    'students' => $transformedData
                ]
            ], 200);

        } catch (\Exception $e) {
            return response()->json([
                'status' => false,
                'message' => 'Failed to retrieve placed students',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    public function assignmentList(Request $request)
    {
        try {
            $user = $request->user();

            $perPage = $request->get('per_page', 10); // default 10
            $page = $request->get('page', 1);

            $assignments = StudentAssignment::with([
                    'student',
                    'branch',
                    'creator:id,staff_name'
                ])
                ->where('student_id', $user->id)
                ->orderBy('created_at', 'desc')
                ->paginate($perPage, ['*'], 'page', $page);



            $data = collect($assignments->items())->map(function ($item) {

                //  Decode files safely
                $files = is_string($item->files)
                    ? json_decode($item->files, true)
                    : $item->files;

                $submissionFiles = is_string($item->submission_files)
                    ? json_decode($item->submission_files, true)
                    : $item->submission_files;

                return [
                    'id' => $item->id,
                    'student_id' => $item->student_id,
                    'branch_id' => $item->branch_id,
                    'type' => $item->type,
                    'status' => $item->status,
                    'status_text' => $item->status_text,
                    'status_color' => $item->status_badge_color,

                    'title' => $item->title,
                    'description' => $item->description ?? "",

                    'due_date' => $item->due_date
                        ? \Carbon\Carbon::parse($item->due_date)->format('d M Y')
                        : \Carbon\Carbon::parse($item->created_at)->format('d M Y'),

                    'submitted_at' => $item->submitted_at ? \Carbon\Carbon::parse($item->submitted_at)->format('d M Y')
                        : "",

                    //  Assignment Files
                    'files' => collect($files ?? [])->map(function ($file) {
                        return [
                            'name' => $file['name'] ?? basename($file['path'] ?? ''),
                            'url' => isset($file['path']) ? asset('storage/' . $file['path']) : '',
                        ];
                    })->values(),

                    //  Submission Files
                    'submission_files' => collect($submissionFiles ?? [])->map(function ($file) {
                        return [
                            'name' => $file['name'] ?? basename($file['path'] ?? ''),
                            'url' => isset($file['path']) ? asset('storage/' . $file['path']) : '',
                        ];
                    })->values(),

                    'student_name' => $item->student->student_name ?? "",
                    'feedback' => $item->feedback ?? "",
                    'score' => $item->score ?? "",
                    'staff_name' => optional($item->creator)->staff_name ?? "", //  safer
                    'branch_name' => $item->branch->branch_name ?? "",
                ];
            });

            return response()->json([
                'status' => 200,
                'data' => $data,

                'pagination' => [
                    'current_page' => $assignments->currentPage(),
                    'last_page' => $assignments->lastPage(),
                    'per_page' => $assignments->perPage(),
                    'total' => $assignments->total(),
                    'has_more' => $assignments->hasMorePages(),
                ]

            ], 200);

        } catch (\Exception $e) {
            return response()->json([
                'status' => false,
                'message' => 'Failed to fetch assignments',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    // public function assignmentSubmit(Request $request, $id)
    // {
    //     try {
    //         $user = $request->user();

    //         $assignment = StudentAssignment::find($id);

    //         if (!$assignment) {
    //             return response()->json([
    //                 'status' => false,
    //                 'message' => 'Assignment not found'
    //             ], 404);
    //         }

    //         $filesInput = $request->input('files', []);

    //         if (!is_array($filesInput)) {
    //             return response()->json([
    //                 'status' => false,
    //                 'message' => 'No files provided'
    //             ], 422);
    //         }

    //         // Extended MIME to extension mapping including mobile-specific types
    //         $extensionMap = [
    //             // Images
    //             'image/jpeg' => 'jpg',
    //             'image/jpg' => 'jpg',
    //             'image/png' => 'png',
    //             'image/gif' => 'gif',
    //             'image/webp' => 'webp',
    //             'image/heic' => 'heic',
    //             'image/heif' => 'heif',
    //             // Mobile camera specific
    //             'image/*' => 'jpg', // fallback for camera
    //             // Documents
    //             'application/pdf' => 'pdf',
    //             'application/msword' => 'doc',
    //             'application/vnd.openxmlformats-officedocument.wordprocessingml.document' => 'docx',
    //             'application/vnd.ms-excel' => 'xls',
    //             'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' => 'xlsx',
    //             'application/vnd.ms-powerpoint' => 'ppt',
    //             'application/vnd.openxmlformats-officedocument.presentationml.presentation' => 'pptx',
    //             'text/plain' => 'txt',
    //             'text/csv' => 'csv',
    //             'application/zip' => 'zip',
    //             'application/x-rar-compressed' => 'rar',
    //             // Mobile captures
    //             'image/x-ms-bmp' => 'bmp',
    //         ];

    //         $uploadedFiles = [];

    //         foreach ($filesInput as $index => $file) {

    //             if (empty($file['file'])) continue;

    //             $base64 = $file['file'];

    //             // Handle data URL format
    //             if (preg_match('/^data:(.*);base64,(.*)$/', $base64, $matches)) {
    //                 $mime = $matches[1];
    //                 $base64Data = $matches[2];
    //                 $fileData = base64_decode($base64Data);
    //             }
    //             // Handle raw base64 (no data URL prefix) - common from mobile camera
    //             elseif (base64_decode($base64, true) !== false) {
    //                 $fileData = base64_decode($base64);
    //                 // Try to detect MIME type from the decoded data
    //                 $finfo = finfo_open(FILEINFO_MIME_TYPE);
    //                 $mime = finfo_buffer($finfo, $fileData);
    //                 finfo_close($finfo);
    //             }
    //             else {
    //                 continue; // invalid format
    //             }

    //             if ($fileData === false) continue;

    //             // File size limit (5MB) - consider increasing for mobile photos
    //             if (strlen($fileData) > 5 * 1024 * 1024) {
    //                 continue;
    //             }

    //             // Get extension from MIME type
    //             $extension = $extensionMap[$mime] ?? 'jpg'; // Default to jpg for camera

    //             // If still 'bin' or unknown, try to detect from file signature
    //             if ($extension == 'jpg' && $mime != 'image/jpeg') {
    //                 $extension = $this->detectExtensionFromContent($fileData);
    //             }

    //             // Fallback: try to get extension from original filename if provided
    //             if (($extension == 'bin' || $extension == 'jpg') && !empty($file['name'])) {
    //                 $originalExtension = strtolower(pathinfo($file['name'], PATHINFO_EXTENSION));
    //                 if (!empty($originalExtension) && in_array($originalExtension, ['jpg', 'jpeg', 'png', 'gif', 'pdf', 'doc', 'docx'])) {
    //                     $extension = $originalExtension == 'jpeg' ? 'jpg' : $originalExtension;
    //                 }
    //             }

    //             // For mobile camera, ensure consistent naming
    //             $originalName = $file['name'] ?? ($index == 0 ? 'camera_photo' : 'photo_' . $index);

    //             // Unique filename with original name context
    //             $fileName = time() . '_' . Str::random(8) . '_' . $this->sanitizeFilename($originalName) . '.' . $extension;

    //             $filePath = 'assignments/submit/' . $user->id . '/' . $fileName;

    //             // Save file
    //             Storage::disk('public')->put($filePath, $fileData);

    //             $uploadedFiles[] = [
    //                 'original_name' => $originalName,
    //                 'name' => $fileName,
    //                 'path' => $filePath,
    //                 'size' => strlen($fileData),
    //                 'mime_type' => $mime,
    //                 'extension' => $extension,
    //                 'type' => 'mobile_camera' // mark if from mobile
    //             ];
    //         }

    //         // Allow empty submission
    //         $existingFiles = $assignment->submission_files ?? [];

    //         $assignment->update([
    //             'submission_files' => !empty($uploadedFiles)
    //                 ? array_merge($existingFiles, $uploadedFiles)
    //                 : $existingFiles,
    //             'submitted_at' => now(),
    //             'status' => 'submitted',
    //         ]);

    //         return response()->json([
    //             'status' => 200,
    //             'message' => empty($uploadedFiles)
    //                 ? 'Assignment submitted without files'
    //                 : 'Assignment submitted successfully',
    //             'data' => $uploadedFiles,
    //             'total_files' => count($uploadedFiles)
    //         ], 200);

    //         // Merge with existing submissions
    //         $existingFiles = $assignment->submission_files ?? [];

    //         $assignment->update([
    //             'submission_files' => array_merge($existingFiles, $uploadedFiles),
    //             'submitted_at' => now(),
    //             'status' => 'submitted',
    //         ]);

    //         return response()->json([
    //             'status' => 200,
    //             'message' => 'Assignment submitted successfully',
    //             'data' => $uploadedFiles,
    //             'total_files' => count($uploadedFiles)
    //         ], 200);

    //     } catch (\Exception $e) {
    //         return response()->json([
    //             'status' => 500,
    //             'message' => 'Submission failed',
    //             'error' => $e->getMessage()
    //         ], 500);
    //     }
    // }
    
     public function assignmentSubmit(Request $request, $id)
    {
        try {
            $user = $request->user();
 
            $assignment = StudentAssignment::find($id);
 
            if (!$assignment) {
                return response()->json([
                    'status' => false,
                    'message' => 'Assignment not found'
                ], 404);
            }
 
            $filesInput = $request->input('files', []);
 
            if (!is_array($filesInput)) {
                return response()->json([
                    'status' => false,
                    'message' => 'No files provided'
                ], 422);
            }
 
            // Extended MIME to extension mapping including mobile-specific types
            $extensionMap = [
                // Images
                'image/jpeg' => 'jpg',
                'image/jpg' => 'jpg',
                'image/png' => 'png',
                'image/gif' => 'gif',
                'image/webp' => 'webp',
                'image/heic' => 'heic',
                'image/heif' => 'heif',
                // Mobile camera specific
                'image/*' => 'jpg', // fallback for camera
                // Documents
                'application/pdf' => 'pdf',
                'application/msword' => 'doc',
                'application/vnd.openxmlformats-officedocument.wordprocessingml.document' => 'docx',
                'application/vnd.ms-excel' => 'xls',
                'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' => 'xlsx',
                'application/vnd.ms-powerpoint' => 'ppt',
                'application/vnd.openxmlformats-officedocument.presentationml.presentation' => 'pptx',
                'text/plain' => 'txt',
                'text/csv' => 'csv',
                'application/zip' => 'zip',
                'application/x-rar-compressed' => 'rar',
                // Mobile captures
                'image/x-ms-bmp' => 'bmp',
            ];
 
            $uploadedFiles = [];
 
            foreach ($filesInput as $index => $file) {
                if (empty($file['file'])) continue;
 
                $base64 = $file['file'];
 
                // ============================
                // FIX: Better base64 extraction - handles newlines and whitespace
                // ============================
 
                $mime = null;
                $base64Data = null;
                $fileData = null;
 
                // Method 1: Remove all whitespace and newlines first
                $cleanBase64 = preg_replace('/\s+/', '', $base64);
 
                // Handle data URL format with cleaned string
                if (preg_match('/^data:(.*);base64,(.*)$/', $cleanBase64, $matches)) {
                    $mime = $matches[1];
                    $base64Data = $matches[2];
                    $fileData = base64_decode($base64Data);
                }
                // Method 2: Try alternative approach - split by comma
                else if (strpos($base64, ',') !== false) {
                    $parts = explode(',', $base64, 2);
                    if (count($parts) === 2) {
                        if (preg_match('/^data:([^;]+);base64/', $parts[0], $mimeMatches)) {
                            $mime = $mimeMatches[1];
                            $base64Data = preg_replace('/\s+/', '', $parts[1]);
                            $fileData = base64_decode($base64Data);
                        }
                    }
                }
                // Method 3: Try to extract using regex with DOTALL flag
                else if (preg_match('/^data:(.*);base64,(.*)$/s', $base64, $matches)) {
                    $mime = $matches[1];
                    $base64Data = preg_replace('/\s+/', '', $matches[2]);
                    $fileData = base64_decode($base64Data);
                }
                // Method 4: Handle raw base64 (no data URL prefix) - common from mobile camera
                else {
                    // Try to decode as raw base64
                    $decoded = base64_decode($base64, true);
                    if ($decoded !== false) {
                        $fileData = $decoded;
                        // Try to detect MIME type from the decoded data
                        $finfo = finfo_open(FILEINFO_MIME_TYPE);
                        $mime = finfo_buffer($finfo, $fileData);
                        finfo_close($finfo);
                    }
                }
 
                // Skip if no file data
                if ($fileData === null || $fileData === false) {
                    continue;
                }
 
                // File size limit (5MB) - consider increasing for mobile photos
                if (strlen($fileData) > 5 * 1024 * 1024) {
                    continue;
                }
 
                // Get extension from MIME type
                $extension = $extensionMap[$mime] ?? 'jpg'; // Default to jpg for camera
 
                // If still 'jpg' but not actually jpeg, try to detect from file signature
                if ($extension == 'jpg' && $mime != 'image/jpeg' && $mime != 'image/jpg') {
                    $extension = $this->detectExtensionFromContent($fileData);
                }
 
                // Fallback: try to get extension from original filename if provided
                if (($extension == 'bin' || $extension == 'jpg') && !empty($file['name'])) {
                    $originalExtension = strtolower(pathinfo($file['name'], PATHINFO_EXTENSION));
                    if (!empty($originalExtension) && in_array($originalExtension, ['jpg', 'jpeg', 'png', 'gif', 'pdf', 'doc', 'docx', 'webp', 'heic'])) {
                        $extension = $originalExtension == 'jpeg' ? 'jpg' : $originalExtension;
                    }
                }
 
                // For mobile camera, ensure consistent naming
                $originalName = $file['name'] ?? ($index == 0 ? 'camera_photo' : 'photo_' . $index);
 
                // Unique filename with original name context
                $fileName = time() . '_' . Str::random(8) . '_' . $this->sanitizeFilename($originalName) . '.' . $extension;
 
                $filePath = 'assignments/submit/' . $user->id . '/' . $fileName;
 
                // Save file
                $saved = Storage::disk('public')->put($filePath, $fileData);
 
                if (!$saved) {
                    continue;
                }
 
                $uploadedFiles[] = [
                    'original_name' => $originalName,
                    'name' => $fileName,
                    'path' => $filePath,
                    'size' => strlen($fileData),
                    'mime_type' => $mime,
                    'extension' => $extension,
                    'type' => 'mobile_camera' // mark if from mobile
                ];
            }
 
            // Get existing files
            $existingFiles = $assignment->submission_files ?? [];
 
            // Update assignment
            $assignment->update([
                'submission_files' => !empty($uploadedFiles)
                    ? array_merge($existingFiles, $uploadedFiles)
                    : $existingFiles,
                'submitted_at' => now(),
                'status' => 'submitted',
            ]);
 
            return response()->json([
                'status' => 200,
                'message' => empty($uploadedFiles)
                    ? 'Assignment submitted without files'
                    : 'Assignment submitted successfully',
                'data' => $uploadedFiles,
                'total_files' => count($uploadedFiles)
            ], 200);
 
        } catch (\Exception $e) {
            return response()->json([
                'status' => 500,
                'message' => 'Submission failed',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    // Helper method to detect extension from file content
    private function detectExtensionFromContent($fileData)
    {
        $hex = bin2hex(substr($fileData, 0, 4));

        $signatures = [
            'ffd8ff' => 'jpg',      // JPEG
            '89504e47' => 'png',    // PNG
            '47494638' => 'gif',    // GIF
            '25504446' => 'pdf',    // PDF
            '504b0304' => 'zip',    // ZIP/DOCX/XLSX
        ];

        foreach ($signatures as $sig => $ext) {
            if (strpos($hex, $sig) === 0) {
                return $ext;
            }
        }

        return 'jpg'; // default for mobile camera
    }

    // Sanitize filename
    private function sanitizeFilename($filename)
    {
        // Remove special characters and spaces
        $filename = preg_replace('/[^a-zA-Z0-9_.-]/', '_', $filename);
        // Limit length
        return substr($filename, 0, 50);
    }

    // public function dashboard(Request $request)
    // {
    //     $user = $request->user();

    //     $student = Student::where('id', $user->id)->first();

    //     if (!$student) {
    //         return response()->json([
    //             'status' => false,
    //             'message' => 'Student not found'
    //         ], 401);
    //     }

    //     // Check if student is enrolled in any batch
    //     $isEnrolled = Training::where('student_id', $student->id)
    //         ->where('status', 'active')
    //         ->first();

    //     if (!$isEnrolled) {
    //         return response()->json([
    //             'status' => 403,
    //             'message' => 'You are not enrolled in any batch'
    //         ], 403);
    //     }

    //     $batch = Batch::with([
    //         'trainer:id,staff_name',
    //         'course:id,course_name,course_category_id',
    //         'schedules' => function($query) {
    //             $query->orderBy('date', 'asc')
    //                 ->orderBy('start_time', 'asc');
    //         }
    //     ])
    //     ->where('id', $isEnrolled->batch_id)
    //     ->where('status', 0)
    //     ->first();

    //     if (!$batch) {
    //         return response()->json([
    //             'status' => 404,
    //             'message' => 'Batch not found'
    //         ], 404);
    //     }

    //     $today = Carbon::today();
    //     $batchEndDate = Carbon::parse($batch->end_date);

    //     // ========== CHECK FOR EXTENDED BATCHES ==========
    //     // Check if student has active extended batches for this batch with future date
    //     $hasActiveExtendedBatch = ExtendedBatch::where('batch_id', $batch->id)
    //         ->where('student_id', $student->id)
    //         ->where('date', '>=', $today)
    //         ->where('status', 1) // Active
    //         ->exists();

    //     // Get extended batches count for this student
    //     $extendedBatchesCount = ExtendedBatch::where('batch_id', $batch->id)
    //         ->where('student_id', $student->id)
    //         ->where('status', 1)
    //         ->count();

    //     $hasExtendedSessions = $extendedBatchesCount > 0;

    //     // Determine if batch should be considered active
    //     $isBatchActive = $batchEndDate->gte($today) || $hasActiveExtendedBatch;

    //     // Get student count for this batch
    //     $studentCount = Training::where('batch_id', $batch->id)
    //         ->where('status', 'Active')
    //         ->count();

    //     // Calculate duration and progress
    //     $startDate = Carbon::parse($batch->start_date);
    //     $endDate = Carbon::parse($batch->end_date);

    //     if ($endDate->lt($startDate)) {
    //         $durationText = 'Invalid date';
    //         $progress = 0;
    //     } else {
    //         // Duration calculation
    //         $months = round($startDate->floatDiffInMonths($endDate));
    //         $years = floor($months / 12);
    //         $remainingMonths = $months % 12;

    //         if ($years > 0) {
    //             $durationText = $years . ' Year' . ($years > 1 ? 's ' : ' ');
    //             if ($remainingMonths > 0) {
    //                 $durationText .= $remainingMonths . ' Month' . ($remainingMonths > 1 ? 's' : '');
    //             }
    //         } else {
    //             $durationText = $months . ' Month' . ($months > 1 ? 's' : '');
    //         }

    //         // Progress calculation (show 99% if batch ended but has extended sessions)
    //         if ($today->lt($startDate)) {
    //             $progress = 0;
    //         } elseif ($today->gt($endDate) && !$hasActiveExtendedBatch) {
    //             $progress = 100;
    //         } elseif ($today->gt($endDate) && $hasActiveExtendedBatch) {
    //             $progress = 99; // Batch ended but has extended sessions
    //         } else {
    //             $totalDays = $startDate->diffInDays($endDate);
    //             $completedDays = $startDate->diffInDays($today);
    //             $progress = $totalDays > 0 ? round(($completedDays / $totalDays) * 100) : 0;
    //         }
    //     }

    //     // Hours per day calculation
    //     $startTime = Carbon::parse($batch->start_time);
    //     $endTime = Carbon::parse($batch->end_time);
    //     $minutes = $startTime->diffInMinutes($endTime);
    //     $hours = floor($minutes / 60);
    //     $remainingMinutes = $minutes % 60;

    //     if ($hours > 0) {
    //         $hoursText = $hours . ' Hour' . ($hours > 1 ? 's' : '');
    //         if ($remainingMinutes > 0) {
    //             $hoursText .= ' ' . $remainingMinutes . ' Min';
    //         }
    //     } else {
    //         $hoursText = $minutes . ' Min';
    //     }

    //     // Get total count
    //     $totalDays = Schedule::where('batch_id', $batch->id)->count();
    //     $completeDays = Schedule::where('batch_id', $batch->id)
    //         ->where('status', 2)
    //         ->count();

    //     $progress = ($totalDays > 0) ? round(($completeDays / $totalDays) * 100) : 0;

    //     // Prepare final batch response
    //     $batchData = [
    //         'id' => $batch->id,
    //         'batch_name' => $batch->batch_name,
    //         'batch_code' => $batch->batch_code,
    //         'course' => [
    //             'id' => $batch->course->id,
    //             'name' => $batch->course->course_name,
    //             'image' => $batch->course->course_image_url
    //         ],
    //         'trainer' => [
    //             'id' => $batch->trainer->id,
    //             'name' => $batch->trainer->staff_name
    //         ],
    //         'duration' => trim($durationText),
    //         'start_date' => Carbon::parse($batch->start_date)->format('d-M-Y'),
    //         'end_date' => Carbon::parse($batch->end_date)->format('d-M-Y'),
    //         'student_count' => $studentCount,
    //         'hours_per_day' => $hoursText,
    //         'progress' => $progress,
    //         'total_days' => $totalDays,
    //         'complete_days' => $completeDays,
    //         'is_batch_active' => $isBatchActive,
    //         'has_extended_sessions' => $hasExtendedSessions,
    //         'extended_sessions_count' => $extendedBatchesCount,
    //         'batch_end_date_passed' => $today->gt($batchEndDate)
    //     ];

    //     // Payment Calculation
    //     $studentData = Training::where('batch_id', $batch->id)
    //         ->where('student_id', $student->id)
    //         ->where('status', 'active')
    //         ->first();

    //     if (!$studentData) {
    //         return response()->json([
    //             'status' => 404,
    //             'message' => 'Student training data not found'
    //         ], 404);
    //     }

    //     if ($studentData->balance_amount != 0 && $student->schedule == 1) {
    //         $feeQuery = FeeManagement::where('student_id', $student->id)
    //             ->where('batch_id', $batch->id);

    //         $totalFees = (clone $feeQuery)
    //             ->whereNull('parent_id')
    //             ->sum('total_amount');

    //       $transactions = Transaction::where('student_id', $student->id)
    //             ->where('status', 'completed')
    //             ->where('type', 'credit')
    //             ->orderBy('transaction_date', 'desc') // Descending to get latest first
    //             ->sum('credit');

    //         $totalPaid =  $transactions;

    //         $pendingAmount = $totalFees - $totalPaid;
    //     } else {
    //         $totalFees = $studentData->total_fees;
    //         $totalPaid = $studentData->fees_paid;
    //         $pendingAmount = $studentData->balance_amount;
    //     }

    //     // Next due date (nearest pending installment)
    //     $nextDue = FeeManagement::where('student_id', $student->id)
    //         ->where('batch_id', $batch->id)
    //         ->where('installment_status', 'pending')
    //         ->orderBy('due_date', 'asc')
    //         ->first();

    //     $paymentData = [
    //         'paid' => number_format($totalPaid),
    //         'pending' => number_format($pendingAmount),
    //         'due_date' => $nextDue && $nextDue->due_date
    //             ? Carbon::parse($nextDue->due_date)->format('d M')
    //             : "-",
    //     ];

    //     // Attendance Calculation
    //     $totalAttendance = StudentAttendance::where('student_id', $student->id)
    //         ->where('batch_id', $batch->id)
    //         ->count();

    //     $presentDays = StudentAttendance::where('student_id', $student->id)
    //         ->where('batch_id', $batch->id)
    //         ->where('attendance', 'present')
    //         ->count();

    //     $attendancePercentage = $totalAttendance > 0
    //         ? round(($presentDays / $totalAttendance) * 100)
    //         : 0;

    //     // Attendance status
    //     if ($attendancePercentage >= 85) {
    //         $attendanceStatus = 'Good';
    //     } elseif ($attendancePercentage >= 50) {
    //         $attendanceStatus = 'Average';
    //     } else {
    //         $attendanceStatus = 'Poor';
    //     }

    //     $attendanceData = [
    //         'percentage' => $attendancePercentage,
    //         'status' => $attendanceStatus,
    //     ];

    //   $notifications = Notifications::where('customer_id', $user->id)
    //         ->where('app', "Student App")
    //         ->orderBy('created_at', 'desc')
    //         ->limit(10)
    //         ->get();

    //     return response()->json([
    //         'status' => 200,
    //         'message' => 'Dashboard data fetched successfully',
    //         'data' => [
    //             'batch' => $batchData,
    //             'attendance' => $attendanceData,
    //             'payment' => $paymentData,
    //             'notification' => $notifications,
    //         ]
    //     ], 200);
    // }

    public function dashboard(Request $request)
    {
        $user = $request->user();
 
        $student = Student::where('id', $user->id)->first();
 
        if (!$student) {
            return response()->json([
                'status' => false,
                'message' => 'Student not found'
            ], 401);
        }
 
        // Get all active trainings for this student
        $trainings = Training::where('student_id', $student->id)
            ->where('status', 'active')
            ->where('is_active', true)
            ->whereNull('deleted_at')
            ->get();
 
        if ($trainings->isEmpty()) {
            return response()->json([
                'status' => 403,
                'message' => 'You are not enrolled in any batch'
            ], 403);
        }
 
        $today = Carbon::today();
        $allBatchesData = [];
        $totalAttendance = 0;
        $totalPresent = 0;
        $totalFeesAll = 0;
        $totalPaidAll = 0;
        $totalPendingAll = 0;
 
        foreach ($trainings as $training) {
            $batch = Batch::with([
                'trainer:id,staff_name',
                'course:id,course_name,course_category_id',
                'schedules' => function($query) {
                    $query->orderBy('date', 'asc')
                        ->orderBy('start_time', 'asc');
                }
            ])
            ->where('id', $training->batch_id)
            ->where('status', 0)
            ->first();
 
            if (!$batch) {
                continue;
            }
 
            $batchEndDate = Carbon::parse($batch->end_date);
 
            // ========== CHECK FOR EXTENDED BATCHES ==========
            $hasActiveExtendedBatch = ExtendedBatch::where('batch_id', $batch->id)
                ->where('student_id', $student->id)
                ->where('date', '>=', $today)
                ->where('status', 1)
                ->exists();
 
            $extendedBatchesCount = ExtendedBatch::where('batch_id', $batch->id)
                ->where('student_id', $student->id)
                ->where('status', 1)
                ->count();
 
            $hasExtendedSessions = $extendedBatchesCount > 0;
 
            // Determine if batch should be considered active
            $isBatchActive = $batchEndDate->gte($today) || $hasActiveExtendedBatch;
 
            // Get student count for this batch
            $studentCount = Training::where('batch_id', $batch->id)
                ->where('status', 'active')
                ->where('is_active', true)
                ->whereNull('deleted_at')
                ->count();
 
            // Calculate duration and progress
            $startDate = Carbon::parse($batch->start_date);
            $endDate = Carbon::parse($batch->end_date);
 
            if ($endDate->lt($startDate)) {
                $durationText = '0 Month';
                $progress = 0;
            } else {
                // Duration calculation
                $months = round($startDate->floatDiffInMonths($endDate));
                $years = floor($months / 12);
                $remainingMonths = $months % 12;
 
                if ($years > 0) {
                    $durationText = $years . ' Year' . ($years > 1 ? 's ' : ' ');
                    if ($remainingMonths > 0) {
                        $durationText .= $remainingMonths . ' Month' . ($remainingMonths > 1 ? 's' : '');
                    }
                } else {
                    $durationText = $months . ' Month' . ($months > 1 ? 's' : '');
                }
            }
 
            // Hours per day calculation
            $startTime = Carbon::parse($batch->start_time);
            $endTime = Carbon::parse($batch->end_time);
            $minutes = $startTime->diffInMinutes($endTime);
            $hours = floor($minutes / 60);
            $remainingMinutes = $minutes % 60;
 
            if ($hours > 0) {
                $hoursText = $hours . ' Hour' . ($hours > 1 ? 's' : '');
                if ($remainingMinutes > 0) {
                    $hoursText .= ' ' . $remainingMinutes . ' Min';
                }
            } else {
                $hoursText = $minutes . ' Min';
            }
 
            // Get total count for progress
            $totalDays = Schedule::where('batch_id', $batch->id)->count();
            $completeDays = Schedule::where('batch_id', $batch->id)
                ->where('status', 2)
                ->count();
 
            $progress = ($totalDays > 0) ? round(($completeDays / $totalDays) * 100) : 0;
 
            // Get training data for this specific batch
            $studentData = Training::where('batch_id', $batch->id)
                ->where('student_id', $student->id)
                ->where('status', 'active')
                ->first();
 
            // Payment Calculation for this batch
            if ($studentData) {
                if ($studentData->balance_amount != 0 && $student->schedule == 1) {
                    $feeQuery = FeeManagement::where('student_id', $student->id)
                        ->where('batch_id', $batch->id);
 
                    $totalFees = (clone $feeQuery)
                        ->whereNull('parent_id')
                        ->sum('total_amount');
 
                    $transactions = Transaction::where('student_id', $student->id)
                        ->where('status', 'completed')
                        ->where('type', 'credit')
                        ->sum('credit');
 
                    $totalPaid = $transactions;
                    $pendingAmount = $totalFees - $totalPaid;
                } else {
                    $totalFees = $studentData->total_fees;
                    $totalPaid = $studentData->fees_paid;
                    $pendingAmount = $studentData->balance_amount;
                }
 
                // Accumulate totals for overall statistics
                $totalFeesAll += $totalFees;
                $totalPaidAll += $totalPaid;
                $totalPendingAll += $pendingAmount;
            }
 
            // Attendance Calculation for this batch
            $batchTotalAttendance = StudentAttendance::where('student_id', $student->id)
                ->where('batch_id', $batch->id)
                ->count();
 
            $batchPresentDays = StudentAttendance::where('student_id', $student->id)
                ->where('batch_id', $batch->id)
                ->where('attendance', 'present')
                ->count();
 
            // Accumulate for overall attendance
            $totalAttendance += $batchTotalAttendance;
            $totalPresent += $batchPresentDays;
 
            // Prepare batch data
            $batchData = [
                'id' => $batch->id,
                'batch_name' => $batch->batch_name,
                'batch_code' => $batch->batch_code,
                'course' => [
                    'id' => $batch->course->id,
                    'name' => $batch->course->course_name,
                    'image' => $batch->course->course_image_url
                ],
                'trainer' => [
                    'id' => $batch->trainer->id,
                    'name' => $batch->trainer->staff_name
                ],
                'duration' => trim($durationText),
                'start_date' => Carbon::parse($batch->start_date)->format('d-M-Y'),
                'end_date' => Carbon::parse($batch->end_date)->format('d-M-Y'),
                'student_count' => $studentCount,
                'hours_per_day' => $hoursText,
                'progress' => $progress,
                'total_days' => $totalDays,
                'complete_days' => $completeDays,
                'is_batch_active' => $isBatchActive,
                'has_extended_sessions' => $hasExtendedSessions,
                'extended_sessions_count' => $extendedBatchesCount,
                'batch_end_date_passed' => $today->gt($batchEndDate)
            ];
 
            $allBatchesData[] = $batchData;
        }
 
        // Calculate overall attendance
        $overallAttendancePercentage = $totalAttendance > 0
            ? round(($totalPresent / $totalAttendance) * 100)
            : 0;
 
        if ($overallAttendancePercentage >= 85) {
            $overallAttendanceStatus = 'Good';
        } elseif ($overallAttendancePercentage >= 50) {
            $overallAttendanceStatus = 'Average';
        } else {
            $overallAttendanceStatus = 'Poor';
        }
 
        // Get next due date (nearest pending installment across all batches)
        $nextDue = FeeManagement::where('student_id', $student->id)
            ->where('installment_status', 'pending')
            ->orderBy('due_date', 'asc')
            ->first();
 
        // Get notifications
        $notifications = Notifications::where('customer_id', $user->id)
            ->where('app', "Student App")
            ->orderBy('created_at', 'desc')
            ->limit(10)
            ->get();
 
        // ========== RESPONSE STRUCTURE - ALWAYS WITH BATCHES ARRAY ==========
        return response()->json([
            'status' => 200,
            'message' => 'Dashboard data fetched successfully',
            'data' => [
                'total_batches' => count($allBatchesData),
                'batches' => $allBatchesData,
                'attendance' => [
                    'percentage' => $overallAttendancePercentage,
                    'status' => $overallAttendanceStatus
                ],
                'payment' => [
                    'paid' => number_format($totalPaidAll),
                    'pending' => number_format($totalPendingAll),
                    'due_date' => $nextDue && $nextDue->due_date
                        ? Carbon::parse($nextDue->due_date)->format('d M')
                        : "-",
                ],
                'notification' => $notifications,
            ]
        ], 200);
    }
    public function notificationList(Request $request)
    {
        $user = $request->user();

        $perPage = $request->get('per_page', 10);

        $notifications = Notifications::where('customer_id', $user->id)->where('app', "Student App")
            ->orderBy('created_at', 'desc')
            ->paginate($perPage);

        $data = collect($notifications->items())->map(function ($item) {
            return [
                'id' => $item->id,
                'type' => $item->type,
                'message' => $item->notification_content,
                'app' => $item->app,
                'status' => $item->status,
                'status_text' => $item->status == 1 ? "Read" : "Unread",
                'time' => \Carbon\Carbon::parse($item->created_at)->diffForHumans(), //  2 hours ago
            ];
        });

        return response()->json([
            'status' => 200,
            'data' => $data,
            'pagination' => [
                'current_page' => $notifications->currentPage(),
                'last_page' => $notifications->lastPage(),
                'per_page' => $notifications->perPage(),
                'total' => $notifications->total(),
                'has_more' => $notifications->hasMorePages(),
            ]
        ]);
    }

    public function notificationRead(Request $request)
    {
        $user = $request->user();

        Notifications::where('customer_id', $user->id)->where('app', "Student App")
        ->where('status', 0)
        ->update(['status' => 1]);

        return response()->json([
            'status' => 200,
            'message' => 'Notification marked as read'
        ]);
    }

    public function notificationClear(Request $request)
    {
        $user = $request->user();

        Notifications::where('customer_id', $user->id)->where('app', "Student App")
            ->delete(); // all

        return response()->json([
            'status' => 200,
            'message' => 'All notifications cleared'
        ]);
    }

    public function getCategories(Request $request)
    {
        try {
            $categories = TicketCategory::where('status',0)->get();

            return response()->json([
                'status' => 200,
                'message' => 'Ticket Category Successfully',
                'data' => $categories
            ], 200);

        } catch (\Exception $e) {
            return response()->json([
                'status' => 500,
                'message' => 'Failed to fetch categories',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    public function raiseTicket(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'category_id' => 'required|exists:ticket_categories,id',
            'priority_level' => 'required|in:high,medium,low',
            'support_type' => 'required|in:call_back,whatsapp,in_person_meeting',
            'description' => 'required|string|min:10|max:1000',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'status' => 422,
                'errors' => $validator->errors()
            ], 422);
        }

        try {
            $user = $request->user();

            $ticket = StudentTicket::create([
                'student_id' => $user->id,
                'branch_id' => $user->branch_id,
                'category_id' => $request->category_id,
                'priority_level' => $request->priority_level,
                'support_type' => $request->support_type,
                'description' => $request->description,
                'status' => StudentTicket::STATUS_OPEN,
                'created_by' => $user->id ?? null,
            ]);

            // Load relationships
            $ticket->load(['student', 'category']);

            return response()->json([
                'status' => 200,
                'message' => 'Ticket raised successfully',
                'data' => $ticket
            ], 201);

        } catch (\Exception $e) {
            return response()->json([
                'status' => 500,
                'message' => 'Failed to raise ticket',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    public function ticketList(Request $request)
    {
        try {
            $user = $request->user();
 
            // Select only needed fields from tickets
            $query = StudentTicket::with([
                'verifiedBy' => function($query) {
                    $query->select('id', 'staff_name');
                },
                'student' => function($query) {
                    $query->select('id', 'std_id', 'student_name', 'student_email', 'student_mobile');
                },
                'category' => function($query) {
                    $query->select('id', 'name');
                }
            ])
            ->select('id', 'student_id', 'category_id', 'priority_level', 'support_type', 'description', 'verified_by', 'status', 'created_at', 'updated_at', 'updated_by')
            ->where('student_id', $user->id);
 
            if ($request->has('status') && $request->status) {
                $query->where('status', $request->status);
            }
 
            // Pagination
            $perPage = $request->per_page ?? 10;
            $tickets = $query->paginate($perPage);
 
            // Transform the data to include consistent verified_by structure
            $transformedTickets = collect($tickets->items())->map(function($ticket) {
                return [
                    'id' => $ticket->id,
                    'student_id' => $ticket->student_id,
                    'category_id' => $ticket->category_id,
                    'priority_level' => $ticket->priority_level,
                    'support_type' => $ticket->support_type,
                    'description' => $ticket->description,
                    'status' => $ticket->status,
                    'created_at' => $ticket->created_at,
                    'updated_at' => $ticket->updated_at,
                    'verified_by' => $ticket->verifiedBy ? [
                        'id' => $ticket->verifiedBy->id,
                        'staff_name' => $ticket->verifiedBy->staff_name,
                        'profile_image_url' => $ticket->verifiedBy->profile_image_url ?? asset('assets/images/user.png'),
                    ] : [
                        'id' => null,
                        'staff_name' => null,
                        'profile_image_url' => asset('assets/images/user.png'),
                    ],
                    'student' => $ticket->student ? [
                        'id' => $ticket->student->id,
                        'std_id' => $ticket->student->std_id,
                        'student_name' => $ticket->student->student_name,
                        'student_email' => $ticket->student->student_email,
                        'student_mobile' => $ticket->student->student_mobile,
                    ] : null,
                    'category' => $ticket->category ? [
                        'id' => $ticket->category->id,
                        'name' => $ticket->category->name,
                    ] : null,
                ];
            });
 
            // Get statistics
            $stats = [
                'total' => StudentTicket::where('student_id', $user->id)->count(),
                'open' => StudentTicket::where('student_id', $user->id)->where('status', StudentTicket::STATUS_OPEN)->count(),
                'in_progress' => StudentTicket::where('student_id', $user->id)->where('status', StudentTicket::STATUS_IN_PROGRESS)->count(),
                'resolved' => StudentTicket::where('student_id', $user->id)->where('status', StudentTicket::STATUS_RESOLVED)->count(),
                'closed' => StudentTicket::where('student_id', $user->id)->where('status', StudentTicket::STATUS_CLOSED)->count(),
                'high_priority' => StudentTicket::where('student_id', $user->id)->where('priority_level', StudentTicket::PRIORITY_HIGH)->count(),
            ];
 
            return response()->json([
                'status' => 200,
                'data' => $transformedTickets,
                'pagination' => [
                    'current_page' => $tickets->currentPage(),
                    'per_page' => $tickets->perPage(),
                    'total' => $tickets->total(),
                    'last_page' => $tickets->lastPage(),
                ],
                'statistics' => $stats
            ], 200);
 
        } catch (\Exception $e) {
            return response()->json([
                'status' => 500,
                'message' => 'Failed to fetch tickets',
                'error' => $e->getMessage()
            ], 500);
        }
    }
    

     public function closeTicket(Request $request, $id)
    {
        try {
            $ticket = StudentTicket::find($id);

            if (!$ticket) {
                return response()->json([
                    'status' => 404,
                    'message' => 'Ticket not found'
                ], 404);
            }

            // Check if ticket is already closed
            if ($ticket->status === StudentTicket::STATUS_CLOSED) {
                return response()->json([
                    'status' => 400,
                    'message' => 'Ticket is already closed'
                ], 400);
            }

            $user = $request->user();

            // Update ticket status
            $ticket->update([
                'status' => StudentTicket::STATUS_CLOSED,
                'updated_by' => $user->id ?? null,
            ]);

            // Load relationships
            $ticket->load(['student', 'category']);

            return response()->json([
                'status' => 200,
                'message' => 'Ticket closed successfully',
                'data' => $ticket
            ], 200);

        } catch (\Exception $e) {
            return response()->json([
                'status' => 500,
                'message' => 'Failed to close ticket',
                'error' => $e->getMessage()
            ], 500);
        }
    }


      public function saveFcmToken(Request $request)
    {
        $user = $request->user();
        $request->validate([
            'fcm_token'=>'required'
        ]);

        Student::where(
            'id',
            $user->id
        )->update([
            'fcm_token'=>$request->fcm_token
        ]);

        return response()->json([
            'status'=>200,
            'message'=>'Token saved successfully'
        ]);
    }

     public function profileUpdate(Request $req)
    {
        $user = $req->user();
 
        $req->validate([
        'image'  => 'nullable|string',
        ]);
 
        $imagePath = $user->profile_image;
 
 
 
        if ($req->filled('image')) {
        $imagePath = $this->saveBase64Image($req->image, $user->id);
        }
 
        $user->update([
        'image' => $imagePath,
        ]);
 
        return response()->json([
        'success' => true,
        'message' => 'Profile Details Updated',
        'data'    => null,
        ], 200);
    }
 
    private function saveBase64Image(string $base64, int $userId): string
    {
        if (strpos($base64, ',') !== false) {
            if (!preg_match('/^data:image\/(\w+);base64,/', $base64, $matches)) {
                throw new \Exception('Invalid image format');
            }
            $imageType = strtolower($matches[1]);
            $base64 = explode(',', $base64)[1];
        } else {
            $imageType = 'png';
        }
 
        if (!in_array($imageType, ['jpg', 'jpeg', 'png'])) {
            throw new \Exception('Unsupported image type');
        }
 
        // Fix padding issue (IMPORTANT)
        $base64 = str_replace(' ', '+', $base64);
        $padding = strlen($base64) % 4;
        if ($padding > 0) {
            $base64 .= str_repeat('=', 4 - $padding);
        }
 
        $imageData = base64_decode($base64);
        if ($imageData === false) {
            throw new \Exception('Base64 decode failed');
        }
 
        $fileName = 'student_' . time() . '_' . $userId . '.' . $imageType;
 
        $filePath = 'students/' . $fileName;
 
        Storage::disk('public')->put($filePath, $imageData);
 
        return $filePath; // IMPORTANT
    }
    

}

// ALTER TABLE `students` ADD `terms` INT NOT NULL DEFAULT '0' AFTER `decode`;

