<?php

namespace App\Http\Controllers\API\Student;

use App\Http\Controllers\Controller;
use Illuminate\Support\Facades\Validator;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use App\Models\Lead;
use Illuminate\Support\Facades\Hash;
use App\Models\LeadSource;
use App\Models\MaterialStock;
use App\Models\MaterialAssign;
use App\Models\FeeManagement;
use App\Models\Course;
use App\Models\Batch;
use App\Models\Branch;
use App\Models\Transaction;
use App\Models\Training;
use App\Models\Student;
use App\Models\MaterialKit;
use App\Models\ExtendedBatch;
use App\Models\Schedule;
use App\Models\StudentAttendance;
use Carbon\Carbon;
use Illuminate\Support\Facades\Storage;

class StudentController extends Controller
{
    // public function listStudent(Request $request)
    // {
    //     $user = $request->user();
    //     $query = Student::with([
    //         'course' => function($q) {
    //             $q->select('courses.id', 'courses.course_name');  // Specify table name
    //         },
    //         'batch' => function($q) {
    //             $q->select('batches.id', 'batches.batch_name');   // Specify table name
    //         },
    //         'trainings' => function($q) {
    //             $q->select('id', 'student_id', 'course_id', 'batch_id',
    //                     'total_fees', 'fees_paid', 'balance_amount', 'status')
    //             ->latest();
    //         }
    //     ]);

    //     // SEARCH
    //     if ($request->filled('search')) {
    //         $search = $request->search;
    //         $query->where(function ($q) use ($search) {
    //             $q->where('students.student_name', 'like', "%{$search}%")
    //                 ->orWhere('students.student_mobile', 'like', "%{$search}%")
    //                 ->orWhere('students.student_email', 'like', "%{$search}%")
    //                 ->orWhere('students.user_name', 'like', "%{$search}%")
    //                 ->orWhereHas('course', function ($s) use ($search) {
    //                     $s->where('courses.course_name', 'like', "%{$search}%");
    //                 })
    //                 ->orWhereHas('batch', function ($s) use ($search) {
    //                     $s->where('batches.batch_name', 'like', "%{$search}%");
    //                 });
    //         });
    //     }

    //     // Filter by status
    //     if ($request->filled('status')) {
    //         $query->where('students.status', $request->status);
    //     }

    //     // Filter by course
    //     if ($request->filled('course_id')) {
    //         $query->whereHas('trainings', function($q) use ($request) {
    //             $q->where('course_id', $request->course_id);
    //         });
    //     }

    //     // Filter by batch
    //     if ($request->filled('batch_id')) {
    //         $query->whereHas('trainings', function($q) use ($request) {
    //             $q->where('batch_id', $request->batch_id);
    //         });
    //     }

    //     // Date range filter
    //     if ($request->filled('date_from')) {
    //         $query->whereDate('students.enrollment_date', '>=', $request->date_from);
    //     }
    //     if ($request->filled('date_to')) {
    //         $query->whereDate('students.enrollment_date', '<=', $request->date_to);
    //     }

    //     // PAGINATION
    //     $perPage = $request->per_page ?? 25;

    //     $students = $query
    //         ->select(
    //             'students.id',
    //             'students.std_id',
    //             'students.student_name',
    //             'students.student_mobile',
    //             'students.student_email',
    //             'students.user_name',
    //             'students.decode',
    //             'students.status',
    //             'students.branch_id',
    //             'students.enrollment_date',
    //             'students.address',
    //             'students.schedule',
    //             'students.dob as date_of_birth',
    //             'students.created_at',
    //             'students.emergency_contact_name',
    //             'students.emergency_contact_number',
    //             'students.image as profile_photo',
    //             'students.social_media_details as social_links',
    //         )
    //         ->where('students.status', '!=', 2)
    //         ->where('students.branch_id', $user->branch_id)
    //         ->latest('students.id')
    //         ->paginate($perPage);

    //     // Transform the data
    //     $students->getCollection()->transform(function ($student) {
    //         $activeTraining = $student->trainings->first();

    //             // Map numeric status to string
    //             $statusMap = [
    //                 0 => 'active',
    //                 1 => 'inactive',
    //                 2 => 'deleted',
    //                 3 => 'completed',
    //                 4 => 'drop',
    //             ];

    //             $statusString = $statusMap[$student->status] ?? 'unknown';

    //         return [
    //             'id' => $student->id,
    //             'std_id' => $student->std_id,
    //             'student_name' => $student->student_name,
    //             'student_mobile' => $student->student_mobile,
    //             'student_email' => $student->student_email,
    //             'user_name' => $student->user_name,
    //             'decode' => $student->decode,
    //             'schedule' => $student->schedule,
    //             'status' => $statusString,
    //             'enrollment_date' => $student->enrollment_date instanceof \Carbon\Carbon
    //                 ? $student->enrollment_date->format('Y-m-d')
    //                 : $student->enrollment_date,
    //             'address' => $student->address,
    //             'emergency_contact_name' => $student->emergency_contact_name,
    //             'emergency_contact_number' => $student->emergency_contact_number,
    //             'date_of_birth' => $student->date_of_birth instanceof \Carbon\Carbon
    //                 ? $student->date_of_birth->format('Y-m-d')
    //                 : $student->date_of_birth,
    //             'created_at' => $student->created_at instanceof \Carbon\Carbon
    //                 ? $student->created_at->format('Y-m-d H:i:s')
    //                 : $student->created_at,
    //             'profile_photo' => $student->profile_photo,
    //             'social_links' => $student->social_links,
    //             'course_name' => $student->course->course_name ?? 'N/A',
    //             'batch_name' => $student->batch->batch_name ?? 'N/A',
    //             'course_id' => $activeTraining->course_id ?? null,
    //             'batch_id' => $activeTraining->batch_id ?? null,
    //             'total_fees' => $activeTraining->total_fees ?? 0,
    //             'fees_paid' => $activeTraining->fees_paid ?? 0,
    //             'balance_amount' => $activeTraining->balance_amount ?? 0,
    //             //new condition
    //             'batch_over' => $activeTraining->balance_amount ?? 0,  // if batch end date above means batch over
    //             'is_absent' => $activeTraining->balance_amount ?? 0,    // if thi student_id absent in student attendance table measn is_absent
    //         ];
    //     });

    //     return response()->json([
    //         'status' => true,
    //         'message' => 'Student list retrieved successfully',
    //         'data' => $students,
    //     ], 200);
    // }

    public function listStudent(Request $request)
    {
        $user = $request->user();
        $query = Student::with([
            'course' => function($q) {
                $q->select('courses.id', 'courses.course_name');
            },
            'batch' => function($q) {
                $q->select('batches.id', 'batches.batch_name', 'batches.end_date');
            },
            'trainings' => function($q) {
                $q->select('id', 'student_id', 'course_id', 'batch_id',
                        'total_fees', 'fees_paid', 'balance_amount', 'status')
                    ->latest();
            },
            'attendances' => function($q) {
                $q->select('id', 'student_id', 'date', 'attendance')
                    ->where('attendance', 'absent'); // Only load absent records
            }
        ]);

        // SEARCH
        if ($request->filled('search')) {
            $search = $request->search;
            $query->where(function ($q) use ($search) {
                $q->where('students.student_name', 'like', "%{$search}%")
                    ->orWhere('students.student_mobile', 'like', "%{$search}%")
                    ->orWhere('students.student_email', 'like', "%{$search}%")
                    ->orWhere('students.user_name', 'like', "%{$search}%")
                    ->orWhereHas('course', function ($s) use ($search) {
                        $s->where('courses.course_name', 'like', "%{$search}%");
                    })
                    ->orWhereHas('batch', function ($s) use ($search) {
                        $s->where('batches.batch_name', 'like', "%{$search}%");
                    });
            });
        }

        // Filter by status
        if ($request->filled('status')) {
            $query->where('students.status', $request->status);
        }

        // Filter by course
        if ($request->filled('course_id')) {
            $query->whereHas('trainings', function($q) use ($request) {
                $q->where('course_id', $request->course_id);
            });
        }

        // Filter by batch
        if ($request->filled('batch_id')) {
            $query->whereHas('trainings', function($q) use ($request) {
                $q->where('batch_id', $request->batch_id);
            });
        }

        // Filter by batch over status
        if ($request->filled('batch_over')) {
            if ($request->batch_over === 'yes') {
                $query->whereHas('trainings.batch', function($q) {
                    $q->whereDate('end_date', '<', now());
                });
            } elseif ($request->batch_over === 'no') {
                $query->whereHas('trainings.batch', function($q) {
                    $q->where(function($sub) {
                        $sub->whereNull('end_date')
                            ->orWhereDate('end_date', '>=', now());
                    });
                });
            }
        }

        // Filter by absent status (has any absent record)
        if ($request->filled('is_absent')) {
            if ($request->is_absent === 'yes') {
                $query->whereHas('attendances', function($q) {
                    $q->where('attendance', 'absent');
                });
            } elseif ($request->is_absent === 'no') {
                $query->whereDoesntHave('attendances', function($q) {
                    $q->where('attendance', 'absent');
                });
            }
        }

        // Date range filter
        if ($request->filled('date_from')) {
            $query->whereDate('students.enrollment_date', '>=', $request->date_from);
        }
        if ($request->filled('date_to')) {
            $query->whereDate('students.enrollment_date', '<=', $request->date_to);
        }

        // PAGINATION
        $perPage = $request->per_page ?? 25;

        $students = $query
            ->select(
                'students.id',
                'students.std_id',
                'students.student_name',
                'students.student_mobile',
                'students.student_email',
                'students.user_name',
                'students.decode',
                'students.status',
                'students.branch_id',
                'students.enrollment_date',
                'students.address',
                'students.schedule',
                'students.dob as date_of_birth',
                'students.created_at',
                'students.emergency_contact_name',
                'students.emergency_contact_number',
                'students.image as profile_photo',
                'students.social_media_details as social_links',
            )
            ->where('students.status', '!=', 2)
            ->where('students.branch_id', $user->branch_id)
            ->latest('students.id')
            ->paginate($perPage);

        // Transform the data
        $students->getCollection()->transform(function ($student) {
            $activeTraining = $student->trainings->first();

            // Map numeric status to string
            $statusMap = [
                0 => 'active',
                1 => 'inactive',
                2 => 'deleted',
                3 => 'completed',
                4 => 'drop',
            ];

            $statusString = $statusMap[$student->status] ?? 'unknown';

            // Calculate batch over status
            $batchOver = false;
            $batchEndDate = null;
            if ($activeTraining && $activeTraining->batch) {
                $batchEndDate = $activeTraining->batch->end_date;
                $batchOver = $batchEndDate ? now()->gt(now()->parse($batchEndDate)) : false;
            }

            // Check if student has ANY absent record (not just today)
            $hasAbsent = $student->attendances->isNotEmpty();

            // Optional: Get count of absent records
            $absentCount = $student->attendances->count();

            // Optional: Get last absent date
            $lastAbsentDate = $student->attendances->isNotEmpty()
                ? $student->attendances->sortByDesc('date')->first()->date
                : null;

            return [
                'id' => $student->id,
                'std_id' => $student->std_id,
                'student_name' => $student->student_name,
                'student_mobile' => $student->student_mobile,
                'student_email' => $student->student_email,
                'user_name' => $student->user_name,
                'decode' => $student->decode,
                'schedule' => $student->schedule,
                'status' => $statusString,
                'enrollment_date' => $student->enrollment_date instanceof \Carbon\Carbon
                    ? $student->enrollment_date->format('Y-m-d')
                    : $student->enrollment_date,
                'address' => $student->address,
                'emergency_contact_name' => $student->emergency_contact_name,
                'emergency_contact_number' => $student->emergency_contact_number,
                'date_of_birth' => $student->date_of_birth instanceof \Carbon\Carbon
                    ? $student->date_of_birth->format('Y-m-d')
                    : $student->date_of_birth,
                'created_at' => $student->created_at instanceof \Carbon\Carbon
                    ? $student->created_at->format('Y-m-d H:i:s')
                    : $student->created_at,
                'profile_photo' => $student->profile_photo,
                'social_links' => $student->social_links,
                'course_name' => $student->course->course_name ?? 'N/A',
                'batch_name' => $student->batch->batch_name ?? 'N/A',
                'course_id' => $activeTraining->course_id ?? null,
                'batch_id' => $activeTraining->batch_id ?? null,
                'total_fees' => $activeTraining->total_fees ?? 0,
                'fees_paid' => $activeTraining->fees_paid ?? 0,
                'balance_amount' => $activeTraining->balance_amount ?? 0,

                // New conditions
                'batch_over' => $batchOver,
                'batch_end_date' => $batchEndDate,
                'is_absent' => $hasAbsent,  // true if student has ANY absent record
                'absent_count' => $absentCount,  // total number of absent days
                'last_absent_date' => $lastAbsentDate,  // last date when student was absent
            ];
        });

        return response()->json([
            'status' => true,
            'message' => 'Student list retrieved successfully',
            'data' => $students,
        ], 200);
    }

    public function listByCourse(Request $request)
    {
        $batches = Course::where('status', 0)->select('course_name','id')
            ->orderBy('id', 'desc')
            ->get();

        return response()->json([
            'status' => true,
            'data' => $batches
        ]);
    }
    public function listByBatch(Request $request)
    {

        $batches = Batch::where('branch_id', auth()->user()->branch_id)->where('status', 0)->select('batch_name','id')
            ->orderBy('id', 'desc')
            ->get();

        return response()->json([
            'status' => true,
            'data' => $batches
        ]);
    }

    public function listLead()
    {

      $Lead = Lead::whereNotIn('status', [2,7,5])->select('lead_name','id','lead_mobile')->get();

        if (!$Lead) {
            return response()->json([
                'status' => false,
                'message' => 'Lead  Not found'
            ], 401);
        }

        return response()->json([
            'status'  =>  200,
            'message' => 'Lead  List successful',
            'data'    =>  $Lead
        ], 200);
    }

     public function addStudent(Request $request)
    {
        $lead = Lead::find($request->lead_id);

        if (!$lead) {
            return response()->json([
                'status' => false,
                'message' => 'Lead not found'
            ], 404);
        }

        $validator = Validator::make($request->all(), [
            'course_id' => 'required|exists:courses,id',
            'lead_id' => 'required|exists:leads,id',
            'batch_id' => 'required|exists:batches,id',
            'enrollment_date' => 'required|date',
            'fees_paid' => 'nullable|numeric|min:0',
            'user_name' => 'required|string|unique:students,user_name',
            'password' => 'required|string|min:6',
            'total_fees' => 'required|numeric|min:0',
            'transaction_id' => 'nullable|string',
            'remarks' => 'nullable|string',
            'date_of_birth' => 'nullable|date',
            'address' => 'nullable|string',
            'emergency_contact_name' => 'nullable|string',
            'emergency_contact_number' => 'nullable|string',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'status' => false,
                'errors' => $validator->errors()
            ], 422);
        }

        try {

            DB::beginTransaction();
            // Generate invoice number
            $student_id = $this->generateStudentNumber($lead->branch_id);
            // Create student
            $student = Student::create([
                'student_name' => $lead->lead_name,
                'std_id' => $student_id,
                'student_mobile' => $lead->lead_mobile,
                'student_email' => $lead->lead_email,
                'enrollment_date' => Carbon::parse($request->enrollment_date)->format('Y-m-d'),
                'user_name' => $request->user_name,
                'password' => Hash::make($request->password),
                'decode' => $request->password,
                'lead_id' => $lead->id,
                'branch_id' => $lead->branch_id,
                'date_of_birth' => $request->date_of_birth,
                'address' => $request->address,
                'emergency_contact_name' => $request->emergency_contact_name,
                'emergency_contact_number' => $request->emergency_contact_number,
                'created_by' => auth()->user()->staff_id ?? 1,
            ]);

            // Get course and batch details
            $totalFees = $request->total_fees;
            $feesPaid = $request->fees_paid ?? 0;
            $balanceAmount = $totalFees - $feesPaid;

            // Create training record
            $training = Training::create([
                'branch_id' => $lead->branch_id,
                'student_id' => $student->id,
                'course_id' => $request->course_id,
                'batch_id' => $request->batch_id,
                'staff_id' => $request->staff_id ?? null,
                'total_fees' => $totalFees,
                'fees_paid' => $feesPaid,
                'balance_amount' => $balanceAmount,
                'enrollment_date' => Carbon::parse($request->enrollment_date)->format('Y-m-d'),
                'payment_mode' => 1,
                'status' => $feesPaid > 0 ? 'active' : 'pending_payment',
                'created_by' => auth()->user()->staff_id ?? 1,
            ]);


            // Generate invoice number
            $invoiceNumber = $this->generateInvoiceNumber($lead->branch_id);

            // Create transaction for payment (if any)
            $transaction = null;
            if ($feesPaid > 0) {
                $transaction = Transaction::create([
                    'branch_id' => $lead->branch_id,
                    'type' => 'credit',
                    'source_type' => 'training',
                    'source_id' => $training->id,
                    'student_id' => $student->id,
                    'total' => $feesPaid,
                    'credit' => $feesPaid,
                    'debit' => 0,
                    'invoice_no' => $invoiceNumber,
                    'payment_mode' => 1,
                    'transaction_id' => $request->transaction_id,
                    'remarks' => $request->remarks,
                    'transaction_date' => now(),
                    'created_by' => auth()->user()->staff_id ?? 1,
                    'status' => 'completed'
                ]);
            }



            // Update lead status to Converted (5)
            $lead->update([
                'status' => 5,
            ]);

            DB::commit();

            return response()->json([
                'status' => true,
                'message' => 'Lead converted to student successfully',
                'data' => [
                    'student' => $student,
                    'training' => $training,
                    'transaction' => $transaction,
                    'invoice_number' => $invoiceNumber,
                    'balance_amount' => $balanceAmount
                ]
            ], 200);

        } catch (\Exception $e) {
            DB::rollback();

            return response()->json([
                'status' => false,
                'message' => 'Failed to convert lead: ' . $e->getMessage()
            ], 500);
        }
    }

     private function generateStudentNumber($branchId)
    {
        $branch = Branch::find($branchId);
        $branchCode = $branch->code ?? 'BR';

        $year = date('Y');
        $month = date('m');

        // Get last invoice number for this branch and year
        $lastInvoice = Student::where('branch_id', $branchId)
            ->whereYear('created_at', $year)
            ->orderBy('id', 'desc')
            ->first();

        if ($lastInvoice && $lastInvoice->std_id) {
            $lastNumber = explode('/', $lastInvoice->std_id);
            $lastNumber = end($lastNumber);
            $newNumber = str_pad((int)$lastNumber + 1, 4, '0', STR_PAD_LEFT);
        } else {
            $newNumber = '0001';
        }

        // Format: INV/BR/2025/04/0001
        return "STU/{$branchCode}/{$year}/{$month}/{$newNumber}";
    }

      private function generateInvoiceNumber($branchId)
    {
        $branch = Branch::find($branchId);
        $branchCode = $branch->code ?? 'BR';
        $year = date('Y');
        $month = date('m');

        $lastInvoice = Transaction::where('branch_id', $branchId)
            ->whereYear('created_at', $year)
            ->orderBy('id', 'desc')
            ->first();

        if ($lastInvoice && $lastInvoice->invoice_no) {
            $lastNumber = explode('/', $lastInvoice->invoice_no);
            $lastNumber = end($lastNumber);
            $newNumber = str_pad((int)$lastNumber + 1, 4, '0', STR_PAD_LEFT);
        } else {
            $newNumber = '0001';
        }

        return "INV/{$branchCode}/{$year}/{$month}/{$newNumber}";
    }

     public function usernameCheckStudent(Request $request)
    {
        $request->validate([
            'username' => 'required|string'
        ]);

        $username = $request->username;
        $studentId = $request->student_id;
        $name = $request->name;
        $mobile = $request->mobile;

        $query = Student::where('user_name', $username);
        if ($studentId) {
            $query->where('id', '!=', $studentId);
        }

        $exists = $query->exists();

        if (!$exists) {
            return response()->json([
                'status' => true,
                'available' => true,
                'message' => 'Username is available',
                'suggestions' => []
            ]);
        }

        $suggestions = $this->generateUsernameSuggestions($name, $mobile);
        $availableSuggestions = [];

        foreach ($suggestions as $suggestion) {
            if (!Student::where('user_name', $suggestion)->exists()) {
                $availableSuggestions[] = $suggestion;
            }
        }

        return response()->json([
            'status' => true,
            'available' => false,
            'message' => 'Username already taken',
            'suggestions' => array_slice($availableSuggestions, 0, 5)
        ]);
    }

    private function generateUsernameSuggestions($name, $mobile)
    {
        $suggestions = [];
        $cleanName = strtolower(preg_replace('/[^a-zA-Z0-9]/', '', $name));
        $cleanName = substr($cleanName, 0, 15);
        $mobileLast4 = substr($mobile, -4);

        $suggestions[] = $cleanName . $mobileLast4;
        $suggestions[] = $cleanName . rand(100, 999);
        $suggestions[] = substr($cleanName, 0, 5) . $mobileLast4;
        $suggestions[] = $mobileLast4 . $cleanName;
        $suggestions[] = $cleanName . date('d');
        $suggestions[] = $cleanName . date('dm');
        $suggestions[] = substr($cleanName, 0, 3) . $mobileLast4 . rand(10, 99);
        $suggestions[] = $cleanName . '_' . $mobileLast4;
        $suggestions[] = $cleanName . rand(1000, 9999);

        $suggestions = array_unique($suggestions);
        $suggestions = array_filter($suggestions);

        return array_values($suggestions);
    }


    public function updateStudent(Request $request, $id)
    {
        $student = Student::find($id);

        if (!$student) {
            return response()->json([
                'status' => false,
                'message' => 'Student not found'
            ], 404);
        }

        $validator = Validator::make($request->all(), [
            'student_name' => 'required|string|max:255',
            'student_mobile' => 'required|string|max:15',
            'student_email' => 'nullable|email|max:255',
            'date_of_birth' => 'nullable',
            'enrollment_date' => 'nullable|date',
            'emergency_contact_name' => 'nullable|string|max:255',
            'emergency_contact_number' => 'nullable|string|max:15',
            'address' => 'nullable|string',
            'course_id' => 'required|exists:courses,id',
            'batch_id' => 'required|exists:batches,id',
            'total_fees' => 'required|numeric|min:0',
            'fees_paid' => 'nullable|numeric|min:0',
            'user_name' => 'required|string|unique:students,user_name,' . $id,
            'password' => 'nullable|string|min:6',
            'notes' => 'nullable|string',
            'status' => 'nullable|string',
            'profile_image' => 'nullable|image|mimes:jpeg,png,jpg,gif|max:2048',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'status' => false,
                'errors' => $validator->errors()
            ], 422);
        }

        try {
            DB::beginTransaction();

            // Handle profile image upload
            $imagePath = $student->image;
            if ($request->hasFile('profile_image')) {
                // Delete old image if exists
                if ($student->image) {
                    Storage::delete('public/' . $student->image);
                }
                $imagePath = $request->file('profile_image')->store('students', 'public');
            }

            // Update student
            $updateData = [
                'student_name' => $request->student_name,
                'student_mobile' => $request->student_mobile,
                'student_email' => $request->student_email,
                'dob' => $request->date_of_birth,
                'enrollment_date' => $request->enrollment_date
                ? Carbon::parse($request->enrollment_date)->format('Y-m-d')
                : null,
                'emergency_contact_name' => $request->emergency_contact_name,
                'emergency_contact_number' => $request->emergency_contact_number,
                'address' => $request->address,
                'user_name' => $request->user_name,
                'image' => $imagePath,
                'updated_by' => auth()->user()->staff_id ?? 1,
            ];

            // Only update password if provided
            if ($request->filled('password')) {
                $updateData['password'] = Hash::make($request->password);
                $updateData['decode'] = $request->password;
            }

            $student->update($updateData);

            // Update or create training record
            $training = Training::where('student_id', $student->id)->latest()->first();

            if ($training) {
                $training->update([
                    'course_id' => $request->course_id,
                    'batch_id' => $request->batch_id,
                    'total_fees' => $request->total_fees,
                    'fees_paid' => $request->fees_paid ?? $training->fees_paid,
                    'balance_amount' => $request->total_fees - ($request->fees_paid ?? $training->fees_paid),
                    'enrollment_date' => $request->enrollment_date ?? $training->enrollment_date,
                    'updated_by' => auth()->user()->staff_id ?? 1,
                ]);
            } else {
                // Create new training if none exists
                $totalFees = $request->total_fees;
                $feesPaid = $request->fees_paid ?? 0;

                Training::create([
                    'branch_id' => $student->branch_id,
                    'student_id' => $student->id,
                    'course_id' => $request->course_id,
                    'batch_id' => $request->batch_id,
                    'total_fees' => $totalFees,
                    'fees_paid' => $feesPaid,
                    'balance_amount' => $totalFees - $feesPaid,
                    'enrollment_date' => $request->enrollment_date ?? now()->format('Y-m-d'),
                    'status' => $feesPaid > 0 ? 'active' : 'pending_payment',
                    'created_by' => auth()->user()->staff_id ?? 1,
                ]);
            }

            DB::commit();

            return response()->json([
                'status' => true,
                'message' => 'Student updated successfully',
                'data' => $student->fresh()->load('course', 'batch', 'trainings')
            ], 200);

        } catch (\Exception $e) {
            DB::rollback();

            \Log::error('Failed to update student', [
                'error' => $e->getMessage(),
                'student_id' => $id
            ]);

            return response()->json([
                'status' => false,
                'message' => 'Failed to update student: ' . $e->getMessage()
            ], 500);
        }
    }

    public function deleteStudent($id)
    {
        $student = Student::find($id);

        if (!$student) {
            return response()->json([
                'status' => false,
                'message' => 'Student not found'
            ], 404);
        }

        try {
            $student->update(['status' => 2]); // Soft delete

            return response()->json([
                'status' => true,
                'message' => 'Student deleted successfully'
            ], 200);

        } catch (\Exception $e) {
            return response()->json([
                'status' => false,
                'message' => 'Failed to delete student: ' . $e->getMessage()
            ], 500);
        }
    }


     public function viewStudent($id)
    {
        // Load student with relationships
        $student = Student::with([
            'branch',
            'lead',
            'latestTraining.course',
            'latestTraining.batch',
            'latestTraining.batch.trainer:id,staff_name',
            'latestTraining.batch.coTrainer:id,staff_name',
            'latestTraining.batch.supportStaff:id,staff_name',
            'transactions.mode',
            'transactions' => function($query) {
                $query->orderBy('created_at', 'desc');
            }
        ])->findOrFail($id);

        // Get fee management data
        $feeManagement = FeeManagement::with(['installments'])
            ->where('student_id', $id)
            ->orderBy('created_at', 'desc')
            ->get();

        // Calculate payment summary from fee_management or transactions
        $totalFee = 0;
        $paidAmount = 0;

        // Try to get total fee from fee_management first
        if ($feeManagement->isNotEmpty()) {
            $totalFee = $feeManagement->where('type', 'schedule')->sum('total_amount');
            $paidAmount = $student->transactions->where('status', 'completed')->sum('credit') ?? 0;
        }

        // If no fee_management records, check transactions
        if ($totalFee == 0) {
            $totalFee = $student->transactions->sum('credit') ?? 0;
            $paidAmount = $student->transactions->where('status', 'completed')->sum('credit') ?? 0;
        }

        $balanceAmount = $totalFee - $paidAmount;

        // Get course and batch from latest training
        $courseName = null;
        $batchName = null;
        $trainerName = null;
        $coTrainerName = null;
        $supportStaffName = null;

        if ($student->latestTraining && $student->latestTraining->batch) {
            $courseName = $student->latestTraining->course ? $student->latestTraining->course->course_name : 'Not Assigned';
            $batchName = $student->latestTraining->batch->batch_name ?? 'Not Assigned';

            // Get trainer name from batch relationship
            $trainerName = $student->latestTraining->batch->trainer
                ? $student->latestTraining->batch->trainer->staff_name
                : 'Not Assigned';

            // Get co-trainer name from batch relationship
            $coTrainerName = $student->latestTraining->batch->coTrainer
                ? $student->latestTraining->batch->coTrainer->staff_name
                : 'Not Assigned';

            // Get support staff name from batch relationship
            $supportStaffName = $student->latestTraining->batch->supportStaff
                ? $student->latestTraining->batch->supportStaff->staff_name
                : 'Not Assigned';
        } else {
            $courseName = 'Not Assigned';
            $batchName = 'Not Assigned';
            $trainerName = 'Not Assigned';
            $coTrainerName = 'Not Assigned';
            $supportStaffName = 'Not Assigned';
        }

        // Get branch name
        $branchName = $student->branch ? $student->branch->branch_name : 'Not Assigned';

        // Get materials assigned to student
        $materials = MaterialAssign::with(['material', 'materialStock', 'createdBy:staff_name,id'])
            ->where('student_id', $id)
            ->orderBy('created_at', 'desc')
            ->get();

        // Get schedules - if student has batch in training, use that
        $schedules = [];
        if ($student->latestTraining && $student->latestTraining->batch_id) {
            $schedules = Schedule::with(['batch', 'course', 'module'])
                ->where('batch_id', $student->latestTraining->batch_id)
                ->orderBy('date', 'desc')
                ->orderBy('start_time', 'desc')
                ->get();
        }

        // Parse social media details
        $socialMediaDetails = [];
        if ($student->social_media_details) {
            try {
                $socialMediaDetails = is_string($student->social_media_details)
                    ? json_decode($student->social_media_details, true)
                    : $student->social_media_details;
            } catch (\Exception $e) {
                $socialMediaDetails = [];
            }
        }

        // Prepare response with proper data types
        $response = [
            'student' => [
                'id' => $student->id,
                'std_id' => $student->std_id,
                'name' => $student->student_name,
                'email' => $student->student_email,
                'phone' => $student->student_mobile,
                'address' => $student->address,
                'image' => $student->image,
                'dob' => $student->dob,
                'enrollment_date' => $student->enrollment_date,
                'emergency_contact_name' => $student->emergency_contact_name,
                'emergency_contact_number' => $student->emergency_contact_number,
                'social_media_details' => $socialMediaDetails,
                'status' => $student->status == 0 ? 'Active' : 'Inactive',
                'branch' => $branchName,
                'course' => $courseName,
                'batch' => $batchName,
                'trainer' => $trainerName,
                'co_trainer' => $coTrainerName,
                'support_staff' => $supportStaffName,
                'total_fee' => (float)$totalFee,
                'paid_amount' => (float)$paidAmount,
                'balance_amount' => (float)$balanceAmount,
            ],
            'fee_management' => $feeManagement,
            'transactions' => $student->transactions,
            'materials' => $materials,
            'schedules' => $schedules
        ];

        return response()->json($response);
    }

    public function getStudentFeeDetails($id)
    {
        $feeManagement = FeeManagement::with(['installments', 'transactions'])
            ->where('student_id', $id)
            ->orderBy('created_at', 'desc')
            ->get();

        $transactions = Transaction::where('student_id', $id)
            ->orderBy('created_at', 'desc')
            ->get();

        return response()->json([
            'fee_management' => $feeManagement,
            'transactions' => $transactions
        ]);
    }

    public function getStudentMaterials($id)
    {
        $materials = MaterialAssign::with(['material', 'materialStock'])
            ->where('student_id', $id)
            ->orderBy('created_at', 'desc')
            ->get();

        return response()->json($materials);
    }

    public function getStudentSchedules($id)
    {
        $student = Student::findOrFail($id);

        $schedules = [];
        if ($student->latestTraining && $student->latestTraining->batch_id) {
            $schedules = Schedule::with(['batch', 'course', 'module'])
                ->where('batch_id', $student->latestTraining->batch_id)
                ->orderBy('date', 'asc')
                ->orderBy('start_time', 'asc')
                ->get();
        }

        return response()->json($schedules);
    }

    public function StudentMaterialAssign(Request $request, $id)
    {
        $validator = Validator::make($request->all(), [
            'materials' => 'required|array|min:1',
            'materials.*' => 'exists:material_kits,id',
            'items' => 'required|array|min:1',
            'items.*' => 'exists:material_stock,id',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'status' => false,
                'errors' => $validator->errors()
            ], 422);
        }

        try {
            DB::beginTransaction();

            $student = Student::findOrFail($id);
            $user = $request->user();

            $assignedMaterials = [];

            // Assign materials from material_kits
            foreach ($request->materials as $materialKitId) {
                $materialAssign = MaterialAssign::create([
                    'branch_id' => $user->branch_id,
                    'student_id' => $student->id,
                    'material_id' => $materialKitId,
                    'material_stock_id' => null, // No stock ID for kits
                    'created_by' => $user->staff_id,
                    'updated_by' => $user->staff_id,
                ]);
                $assignedMaterials[] = $materialAssign;
            }

            // Assign items from material_stock
            foreach ($request->items as $materialStockId) {
                // Check stock availability
                $stock = MaterialStock::where('branch_id',$user->branch_id)->find($materialStockId);
                if (!$stock || $stock->stock_count <= 0) {
                    throw new \Exception("Stock not available for item ID: {$materialStockId}");
                }

                $materialAssign = MaterialAssign::create([
                    'branch_id' => $user->branch_id,
                    'student_id' => $student->id,
                    'material_id' => null,
                    'material_stock_id' => $materialStockId,
                    'created_by' => $user->staff_id,
                    'updated_by' => $user->staff_id,
                ]);
                $assignedMaterials[] = $materialAssign;

                // Decrease stock quantity
                $stock->decrement('stock_count');
            }

            DB::commit();

            return response()->json([
                'status' => true,
                'message' => 'Materials assigned successfully',
                'data' => $assignedMaterials
            ], 200);

        } catch (\Exception $e) {
            DB::rollBack();
            return response()->json([
                'status' => false,
                'message' => 'Failed to assign materials: ' . $e->getMessage()
            ], 500);
        }
    }

     public function materialStock(Request $request,)
    {
      $user = $request->user();
      $Unit = MaterialStock::where('status', 0)->where('branch_id',$user->branch_id)->select('name','id','stock_count')->get();

        if (!$Unit) {
            return response()->json([
                'status' => false,
                'message' => 'Material Stock Not found'
            ], 401);
        }

        return response()->json([
            'status'  =>  200,
            'message' => 'Material Stock List successful',
            'data'    =>  $Unit
        ], 200);
    }

     public function materialKit()
    {

      $MaterialKit = MaterialKit::where('status', 0)->select('name','id')->get();

        if (!$MaterialKit) {
            return response()->json([
                'status' => false,
                'message' => 'Material Kit Not found'
            ], 401);
        }

        return response()->json([
            'status'  =>  200,
            'message' => 'Material Kit List successful',
            'data'    =>  $MaterialKit
        ], 200);
    }

    public function updateStudentSocialMediaLinks(Request $request, $id)
    {
        $student = Student::find($id);

        if (!$student) {
            return response()->json([
                'status' => false,
                'message' => 'Student not found'
            ], 404);
        }

        $validator = Validator::make($request->all(), [
            'social_links' => 'required|array|min:1',
            'social_links.*.social_media' => 'required|string|max:255',
            'social_links.*.link' => 'required|url|max:500',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'status' => false,
                'errors' => $validator->errors()
            ], 422);
        }

        try {
            DB::beginTransaction();

            // Store social media links as JSON in a single column
            $updateData = [
                'social_media_details' => json_encode($request->social_links),
                'updated_by' => auth()->user()->staff_id ?? 1,
            ];

            $student->update($updateData);

            DB::commit();

            return response()->json([
                'status' => true,
                'message' => 'Student Social Media Links updated successfully',
                'data' => [
                    'student' => $student->fresh('course', 'batch', 'trainings'),
                    'social_links' => json_decode($student->social_media_details, true) ?: []
                ]
            ], 200);

        } catch (\Exception $e) {
            DB::rollback();

            return response()->json([
                'status' => false,
                'message' => 'Failed to update student: ' . $e->getMessage()
            ], 500);
        }
    }

    public function updateStudentStatus(Request $request, $id)
    {
        $batch = Student::find($id);

        if (!$batch) {
            return response()->json([
                'status' => false,
                'message' => 'Student not found'
            ], 404);
        }

        $validator = Validator::make($request->all(), [
            'status' => 'required|in:0,1,2,3,active,inactive,completed,drop'
        ]);

        if ($validator->fails()) {
            return response()->json([
                'status' => false,
                'errors' => $validator->errors()
            ], 422);
        }

        // Map status string to numeric if needed
        $statusMap = [
            'inactive' => 1,
            'active' => 0,
            'completed' => 3,
            'drop' => 4,
        ];

        $status = $statusMap[$request->status] ?? $request->status;

        $batch->update(['status' => $status]);

        //  Only run if DROP
        if ($request->status === 'drop' || $status == 4) {
            Training::where('student_id', $id)
                ->update(['status' => 'cancelled']);
        }

        return response()->json([
            'status' => true,
            'message' => 'Batch status updated successfully',
            'data' => $batch->fresh()
        ]);
    }

    public function getExtendedBatchList(Request $request, $id)
    {
        $user = $request->user();

        // Get student's current training
        $training = Training::where('student_id', $id)->first();

        if (!$training) {
            return response()->json([
                'status' => false,
                'message' => 'Student training not found'
            ], 404);
        }

        // Get all schedules for the student's batch
         $schedules = Schedule::where('batch_id', $training->batch_id)
            ->where('branch_id', $user->branch_id)
            ->orderBy('date', 'asc')
            ->get();

        // Get student's absent dates
        $absentDates = StudentAttendance::where('student_id', $id)
            ->where('attendance', 'absent')
            ->pluck('date')
            ->toArray();

        // Get already extended batches for this student
        $extendedBatches = ExtendedBatch::where('student_id', $id)
            ->where('branch_id', $user->branch_id)
            ->get()
            ->keyBy(function ($item) {
                return $item->schedule_id . '_' . $item->date->format('Y-m-d');
            });

        // Prepare schedule list with absence and extended status
        $scheduleList = $schedules->map(function ($schedule) use ($absentDates, $extendedBatches, $id) {
            $scheduleDate = $schedule->date->format('Y-m-d');
            $isAbsent = in_array($scheduleDate, $absentDates);
            $extendedBatch = $extendedBatches->get($schedule->id . '_' . $scheduleDate);

            return [
                'schedule_id' => $schedule->id,
                'batch_id' => $schedule->batch_id,
                'batch_name' => $schedule->batch->batch_name ?? 'N/A',
                'module_name' => $schedule->module->module_title ?? 'N/A',
                'topic_name' => $schedule->topic->topic_name ?? 'N/A',
                'subtopic_name' => $schedule->subtopic->subtopic_name ?? 'N/A',
                'date' => $scheduleDate,
                'start_time' => $schedule->start_time->format('H:i'),
                'end_time' => $schedule->end_time->format('H:i'),
                'staff_name' => $schedule->staff->staff_name ?? 'N/A',
                'is_absent' => $isAbsent,
                'is_extended' => !is_null($extendedBatch),
                'extended_batch_id' => $extendedBatch->id ?? null,
                'extended_date' => $extendedBatch ? $extendedBatch->date->format('Y-m-d') : null,
                'extended_start_time' => $extendedBatch->start_time ?? null,
                'extended_end_time' => $extendedBatch->end_time ?? null,
            ];
        });

        // Get only schedules where student was absent and not already extended
        $availableSchedules = $scheduleList->filter(function ($schedule) {
            return $schedule['is_absent'] && !$schedule['is_extended'];
        })->values();

        // Get already extended batches
        $alreadyExtended = $scheduleList->filter(function ($schedule) {
            return $schedule['is_extended'];
        })->values();

        return response()->json([
            'status' => true,
            'message' => 'Extended batch list retrieved successfully',
            'data' => [
                'student_id' => $id,
                'student_name' => $training->student->student_name ?? 'N/A',
                'current_batch' => $training->batch->batch_name ?? 'N/A',
                'available_schedules' => $availableSchedules,
                'already_extended' => $alreadyExtended,
                'total_absent_days' => count($absentDates),
                'total_extended' => $alreadyExtended->count()
            ]
        ], 200);
    }

    public function createExtendedBatches(Request $request, $id)
    {
        try {
            DB::beginTransaction();

            $validator = Validator::make($request->all(), [
                'extended_sessions' => 'required|array|min:1',
                'extended_sessions.*.schedule_id' => 'required|exists:schedules,id',
                'extended_sessions.*.date' => 'required|date|after_or_equal:today',
                'extended_sessions.*.reason' => 'nullable|string|max:500'
            ]);

            if ($validator->fails()) {
                return response()->json([
                    'status' => false,
                    'errors' => $validator->errors()
                ], 422);
            }

            $student = Student::findOrFail($id);
            $user = $request->user();
            $createdExtendedBatches = [];

            foreach ($request->extended_sessions as $session) {
                // Get the original schedule
                $originalSchedule = Schedule::findOrFail($session['schedule_id']);

                // Check if extended batch already exists for this schedule and date
                $exists = ExtendedBatch::where('student_id', $id)
                    ->where('schedule_id', $session['schedule_id'])
                    ->whereDate('date', $session['date'])
                    ->exists();

                if ($exists) {
                    continue; // Skip if already exists
                }

                // Create extended batch record
                $extendedBatch = ExtendedBatch::create([
                    'branch_id' => $user->branch_id,
                    'student_id' => $student->id,
                    'schedule_id' => $originalSchedule->id,
                    'batch_id' => $originalSchedule->batch_id,
                    'staff_id' => $originalSchedule->staff_id,
                    'course_id' => $originalSchedule->course_id,
                    'module_id' => $originalSchedule->module_id,
                    'topic_id' => $originalSchedule->topic_id,
                    'subtopic_id' => $originalSchedule->subtopic_id,
                    'date' => $session['date'],
                    'start_time' => $originalSchedule->start_time,
                    'end_time' => $originalSchedule->end_time,
                    'duration' => $originalSchedule->duration,
                    'reason' => $session['reason'] ?? null,
                    'status' => 1,
                    'created_by' => $user->staff_id,
                    'updated_by' => $user->staff_id,
                ]);

                $createdExtendedBatches[] = $extendedBatch->load(['schedule', 'staff']);
            }

            DB::commit();

            return response()->json([
                'status' => true,
                'message' => count($createdExtendedBatches) . ' extended batch(es) created successfully',
                'data' => $createdExtendedBatches
            ], 200);

        } catch (\Exception $e) {
            DB::rollBack();
            return response()->json([
                'status' => false,
                'message' => 'Failed to create extended batches: ' . $e->getMessage()
            ], 500);
        }
    }

    public function deleteExtendedBatch(Request $request, $id)
    {
        try {
            $extendedBatch = ExtendedBatch::findOrFail($id);

            // Check permission
            $user = $request->user();
            if ($extendedBatch->branch_id != $user->branch_id) {
                return response()->json([
                    'status' => false,
                    'message' => 'Unauthorized to delete this extended batch'
                ], 403);
            }

            $extendedBatch->delete();

            return response()->json([
                'status' => true,
                'message' => 'Extended batch deleted successfully'
            ], 200);

        } catch (\Exception $e) {
            return response()->json([
                'status' => false,
                'message' => 'Failed to delete extended batch: ' . $e->getMessage()
            ], 500);
        }
    }





}
