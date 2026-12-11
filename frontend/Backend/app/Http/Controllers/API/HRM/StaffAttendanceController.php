<?php

namespace App\Http\Controllers\API\HRM;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Carbon\Carbon;
use Illuminate\Support\Facades\DB;
use App\Models\Staff;
use App\Models\Department;
use App\Models\Schedule;
use App\Models\StaffAttendance;
use App\Models\StaffCheckInOut;
use Illuminate\Support\Facades\Validator;

class StaffAttendanceController extends Controller
{
    /**
     * Get daily attendance list with automatic absent marking
     */
    public function getDailyAttendance(Request $request)
    {
        try {
            $user = $request->user();
            $date = $request->filled('date')
                ? Carbon::parse($request->date)->format('Y-m-d')
                : Carbon::today()->format('Y-m-d');

            $perPage = (int) $request->input('per_page', 25);
            $search = $request->input('search', '');
            $departmentId = $request->input('department_id');
            $statusFilter = $request->input('status'); // present, absent, all

            // Get all active staff with their attendance for the date
            $query = Staff::with([
                'departments:id,name',
                'role_permissions:id,role_name'
            ])
            ->where('status', '!=', 2)
            ->where('branch_ids', $user->branch_id)
            ->select(
                'id',
                'staff_name',
                'staff_mobile',
                'staff_email',
                'status',
                'staff_pic',
                'badge_id',
                'rating',
                'user_name',
                'department_id',
                'branch_ids',
                'doj',
                'salary',
                'address',
                'role_id',
                'shift_id',
                'skills'
            );

            // Apply search filter
            if (!empty($search)) {
                $query->where(function ($q) use ($search) {
                    $q->where('staff_name', 'like', "%{$search}%")
                        ->orWhere('staff_mobile', 'like', "%{$search}%")
                        ->orWhere('staff_email', 'like', "%{$search}%")
                        ->orWhere('user_name', 'like', "%{$search}%")
                        ->orWhereHas('departments', function ($s) use ($search) {
                            $s->where('name', 'like', "%{$search}%");
                        });
                });
            }

            // Filter by department
            if (!empty($departmentId)) {
                $query->where('department_id', $departmentId);
            }

            // Get staff list
            $staffs = $query->get();
            $staffIds = $staffs->pluck('id');

            // Get attendance records for the date
            $attendanceRecords = StaffAttendance::where('date', $date)
                ->whereIn('staff_id', $staffIds)
                ->get()
                ->keyBy('staff_id');

            // Get schedule counts for the date (status != 3 means not cancelled)
            $scheduleCounts = Schedule::where('date', $date)
                ->whereIn('staff_id', $staffIds)
                ->where('status', '!=', 3) // Status 3 means cancelled
                ->select('staff_id', DB::raw('count(*) as schedule_count'))
                ->groupBy('staff_id')
                ->get()
                ->keyBy('staff_id');

            // Merge attendance data with staff
            $staffsWithAttendance = $staffs->map(function ($staff) use ($attendanceRecords, $scheduleCounts, $date) {
                $attendance = $attendanceRecords->get($staff->id);
                $scheduleCount = $scheduleCounts->get($staff->id);

                $status = 'Absent'; // Default status
                $punchIn = null;
                $punchOut = null;
                $attendanceId = null;

                if ($attendance) {
                    $attendanceId = $attendance->id;
                    $punchIn = $attendance->login_at ? Carbon::parse($attendance->login_at)->format('h:i A') : null;
                    $punchOut = $attendance->logout_at ? Carbon::parse($attendance->logout_at)->format('h:i A') : null;

                    // Determine status based on attendance
                    if ($attendance->attendance == "PRESENT") {
                        $status = 'Present';
                    } elseif ($attendance->attendance == "LATE") {
                        $status = 'Late';
                    } elseif ($attendance->attendance == 3) {
                        $status = 'Half Day';
                    } else {
                        $status = 'Absent';
                    }
                }

                return [
                    'id' => $staff->id,
                    'name' => $staff->staff_name,
                    'avatar' => $staff->profile_image_url,
                    'role' => $staff->role_permissions->role_name ?? 'N/A',
                    'department' => $staff->departments->name ?? 'N/A',
                    'class_count' => $scheduleCount ? $scheduleCount->schedule_count : 0, // Count of schedules for this date
                    'todayStatus' => $status,
                    'punchIn' => $punchIn,
                    'punchOut' => $punchOut,
                    'attendance_id' => $attendanceId,
                    'has_attendance' => !is_null($attendance)
                ];
            });

            // Filter by status if needed
            if (!empty($statusFilter) && $statusFilter !== 'all') {
                $staffsWithAttendance = $staffsWithAttendance->filter(function ($staff) use ($statusFilter) {
                    return strtolower($staff['todayStatus']) === strtolower($statusFilter);
                });
            }

            // Apply manual pagination
            $currentPage = (int) $request->input('page', 1);
            $total = $staffsWithAttendance->count();
            $lastPage = ceil($total / $perPage);
            $offset = ($currentPage - 1) * $perPage;

            $paginatedData = $staffsWithAttendance->slice($offset, $perPage)->values();

            return response()->json([
                'status' => true,
                'message' => 'Staff attendance retrieved successfully',
                'data' => [
                    'data' => $paginatedData,
                    'current_page' => $currentPage,
                    'per_page' => $perPage,
                    'total' => $total,
                    'last_page' => $lastPage,
                    'from' => $offset + 1,
                    'to' => min($offset + $perPage, $total)
                ],
                'date' => $date
            ], 200);

        } catch (\Exception $e) {
            return response()->json([
                'status' => false,
                'message' => 'Failed to retrieve attendance',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Get monthly attendance with calendar view
     */
    public function getMonthlyAttendance(Request $request)
    {
        try {
            $year = (int) $request->input('year', Carbon::now()->year);
            $month = (int) $request->input('month', Carbon::now()->month);
            $search = $request->input('search', '');
            $departmentId = $request->input('department_id');

            $startDate = Carbon::create($year, $month, 1)->startOfDay();
            $endDate = Carbon::create($year, $month, 1)->endOfMonth()->endOfDay();

            $query = Staff::with([
                'departments:id,name',
                'role_permissions:id,role_name'
            ])
            ->where('status', '!=', 2)
            ->select(
                'id',
                'staff_name',
                'staff_mobile',
                'staff_email',
                'status',
                'staff_pic',
                'badge_id',
                'rating',
                'user_name',
                'department_id',
                'branch_ids',
                'doj',
                'salary',
                'address',
                'role_id',
                'shift_id',
                'skills'
            );

            // Apply search filter
            if (!empty($search)) {
                $query->where(function ($q) use ($search) {
                    $q->where('staff_name', 'like', "%{$search}%")
                        ->orWhere('staff_mobile', 'like', "%{$search}%")
                        ->orWhere('staff_email', 'like', "%{$search}%")
                        ->orWhere('user_name', 'like', "%{$search}%")
                        ->orWhereHas('departments', function ($s) use ($search) {
                            $s->where('name', 'like', "%{$search}%");
                        });
                });
            }

            // Filter by department
            if (!empty($departmentId)) {
                $query->where('department_id', $departmentId);
            }

            $staffs = $query->get();

            // Get attendance records for the month
            $attendanceRecords = StaffAttendance::whereBetween('date', [$startDate, $endDate])
                ->whereIn('staff_id', $staffs->pluck('id'))
                ->get()
                ->groupBy('staff_id');

            // Generate calendar data
            $daysInMonth = $endDate->day;
            $monthAttendance = [];

            foreach ($staffs as $staff) {
                $staffAttendance = $attendanceRecords->get($staff->id, collect());
                $attendanceByDate = [];

                for ($day = 1; $day <= $daysInMonth; $day++) {
                    $date = Carbon::create($year, $month, $day)->format('Y-m-d');
                    $record = $staffAttendance->firstWhere('date', $date);

                    if ($record) {
                        $attendanceByDate[$date] = [
                            'in' => $record->login_at ? Carbon::parse($record->login_at)->format('h:i A') : null,
                            'out' => $record->logout_at ? Carbon::parse($record->logout_at)->format('h:i A') : null,
                            'status' => $this->getAttendanceStatus($record->attendance)
                        ];
                    } else {
                        $attendanceByDate[$date] = null;
                    }
                }

                $monthAttendance[] = [
                    'id' => $staff->id,
                    'name' => $staff->staff_name,
                    'avatar' => $staff->profile_image_url,
                    'role' => $staff->role_permissions->role_name ?? 'N/A',
                    'department' => $staff->departments->name ?? 'N/A',
                    'attendance' => $attendanceByDate
                ];
            }

            // Apply manual pagination
            $perPage = (int) $request->input('per_page', 25);
            $currentPage = (int) $request->input('page', 1);
            $total = count($monthAttendance);
            $lastPage = ceil($total / $perPage);
            $offset = ($currentPage - 1) * $perPage;

            $paginatedData = array_slice($monthAttendance, $offset, $perPage);

            return response()->json([
                'status' => true,
                'message' => 'Monthly attendance retrieved successfully',
                'data' => [
                    'data' => $paginatedData,
                    'current_page' => $currentPage,
                    'per_page' => $perPage,
                    'total' => $total,
                    'last_page' => $lastPage,
                    'from' => $offset + 1,
                    'to' => min($offset + $perPage, $total)
                ],
                'month_info' => [
                    'year' => $year,
                    'month' => $month,
                    'days_in_month' => $daysInMonth,
                    'month_name' => Carbon::create($year, $month, 1)->format('F Y')
                ]
            ], 200);

        } catch (\Exception $e) {
            return response()->json([
                'status' => false,
                'message' => 'Failed to retrieve monthly attendance',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Get batches for absent staff on specific date
     */
    public function getBatches(Request $request)
    {
        try {
            $validator = Validator::make($request->all(), [
                'staff_id' => 'required|exists:staffs,id',
                'date' => 'required|date',
            ]);

            if ($validator->fails()) {
                return response()->json([
                    'status' => false,
                    'errors' => $validator->errors()
                ], 422);
            }

            $date = Carbon::parse($request->date)->format('Y-m-d');
            $staffId = $request->staff_id;

            // Get absent staff details
            $staff = Staff::with('role_permissions:id,role_name')
                ->find($staffId);

            if (!$staff) {
                return response()->json([
                    'status' => false,
                    'message' => 'Staff not found'
                ], 404);
            }

            // Get today's batches/schedules for this staff
            $schedules = Schedule::where('staff_id', $staffId)
                ->whereDate('date', $date)
                ->where('status', '!=', 3) // Not cancelled
                ->with(['batch:id,batch_name,start_time,end_time,batch_mode,course_id'])
                ->get();

            $batches = $schedules->map(function ($schedule) {
                return [
                    'schedule_id' => $schedule->id,
                    'batch_id' => $schedule->batch_id,
                    'course_id' => $schedule->batch->course_id ?? null,
                    'batch_name' => $schedule->batch->batch_name ?? 'Unknown',
                    'start_time' => $schedule->start_time,
                    'end_time' => $schedule->end_time,
                    'start_time_formatted' => Carbon::parse($schedule->start_time)->format('h:i A'),
                    'end_time_formatted' => Carbon::parse($schedule->end_time)->format('h:i A'),
                    'batch_mode' => $schedule->batch->batch_mode ?? 'N/A',
                    'date' => $schedule->date->format('Y-m-d'),
                ];
            });

            // Get course IDs from the schedules
            $courseIds = $schedules->pluck('batch.course_id')->filter()->unique()->toArray();

            // Get available replacement staff
            // 1. Staff who are FREE (no schedules on this date) - Priority
            $freeStaff = Staff::where('branch_ids', $staff->branch_ids)
                ->where('status', '!=', 2) // Active staff
                ->where('id', '!=', $staffId) // Exclude absent staff
                ->whereDoesntHave('schedules', function ($q) use ($date) {
                    $q->whereDate('date', $date)
                    ->where('status', '!=', 3);
                })
                ->with('role_permissions:id,role_name')
                ->get(['id', 'staff_name', 'staff_pic', 'role_id']);

            // 2. Staff who have schedules but might be available at different times
            // (Can be added if needed - for now just show free staff)

            // 3. If your Staff model has a 'skills' field (as a column, not relationship)
            // Filter by matching skills if the column exists
            $staffWithSkills = collect();
            if ($staff->skills) {
                $staffSkills = explode(',', $staff->skills);
                $staffWithSkills = Staff::where('branch_ids', $staff->branch_ids)
                    ->where('status', '!=', 2)
                    ->where('id', '!=', $staffId)
                    ->where(function ($q) use ($staffSkills) {
                        foreach ($staffSkills as $skill) {
                            $skill = trim($skill);
                            $q->orWhere('skills', 'like', "%{$skill}%");
                        }
                    })
                    ->with('role_permissions:id,role_name')
                    ->get(['id', 'staff_name', 'staff_pic', 'role_id', 'skills']);
            }

            // Merge available staff
            $allAvailableStaff = $freeStaff->merge($staffWithSkills)->unique('id');

            $staffOptions = $allAvailableStaff->map(function ($s) {
                return [
                    'value' => $s->id,
                    'label' => $s->staff_name,
                    'role' => $s->role_permissions->role_name ?? 'Staff',
                    'avatar' => $s->staff_pic ? asset('storage/' . $s->staff_pic) : null,
                ];
            })->values();

            return response()->json([
                'status' => true,
                'message' => 'Batches retrieved successfully',
                'data' => [
                    'absent_staff' => [
                        'id' => $staff->id,
                        'name' => $staff->staff_name,
                        'role' => $staff->role_permissions->role_name ?? 'Staff',
                        'avatar' => $staff->staff_pic ? asset('storage/' . $staff->staff_pic) : null,
                    ],
                    'batches' => $batches,
                    'available_staff' => $staffOptions,
                ]
            ], 200);

        } catch (\Exception $e) {
            return response()->json([
                'status' => false,
                'message' => 'Failed to fetch batches: ' . $e->getMessage()
            ], 500);
        }
    }

    /**
     * Mark/reschedule attendance for absent staff
     */
    public function rescheduleAbsent(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'staff_id' => 'required|exists:staffs,id',
            'date' => 'required|date',
            'batch_assignments' => 'required|array|min:1',
            'batch_assignments.*.schedule_id' => 'required|exists:schedules,id',
            'batch_assignments.*.new_staff_id' => 'required|exists:staffs,id',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'status' => false,
                'errors' => $validator->errors()
            ], 422);
        }

        try {
            DB::beginTransaction();

            $date = Carbon::parse($request->date)->format('Y-m-d');
            $user = auth()->user();
            $branchId = $user->branch_id;

            // 1. Mark original staff as absent
            $attendance = StaffAttendance::updateOrCreate(
                [
                    'staff_id' => $request->staff_id,
                    'date' => $date
                ],
                [
                    'branch_id' => $branchId,
                    'attendance' => 'absent',
                    'created_by' => $user->staff_id,
                    'updated_by' => $user->staff_id,
                ]
            );

            // 2. Reassign schedules to new staff (Schedule table ONLY)
            $reassignedCount = 0;
            foreach ($request->batch_assignments as $assignment) {
                $schedule = Schedule::find($assignment['schedule_id']);

                if ($schedule) {
                    //  Update ONLY schedule table with new staff_id
                    $schedule->update([
                        'staff_id' => $assignment['new_staff_id'],
                        'updated_by' => $user->staff_id,
                    ]);
                    $reassignedCount++;
                }
            }



            DB::commit();

            return response()->json([
                'status' => true,
                'message' => "Attendance marked as absent. {$reassignedCount} schedule(s) reassigned successfully.",
                'data' => [
                    'attendance' => $attendance,
                    'reassigned_count' => $reassignedCount
                ]
            ], 200);

        } catch (\Exception $e) {
            DB::rollback();
            return response()->json([
                'status' => false,
                'message' => 'Failed to reschedule attendance: ' . $e->getMessage()
            ], 500);
        }
    }


    /**
     * Get departments list for filters
     */
    public function getDepartments()
    {
        try {
            $departments = Department::where('status', 1)
                ->select('id', 'name')
                ->get();

            return response()->json([
                'status' => true,
                'data' => $departments
            ], 200);
        } catch (\Exception $e) {
            return response()->json([
                'status' => false,
                'message' => 'Failed to fetch departments'
            ], 500);
        }
    }

    private function getAttendanceStatus($attendanceValue)
    {
        switch ($attendanceValue) {
            case 1:
                return 'Present';
            case 2:
                return 'Late';
            case 3:
                return 'Half Day';
            default:
                return 'Absent';
        }
    }
    
    /**
     * Update or create attendance for a staff member on a specific date
     */
    // public function updateAttendance(Request $request, $staffId)
    // {
    //     try {
    //         $request->validate([
    //             'date' => 'required|date',
    //             'attendance' => 'required|in:PRESENT,ABSENT,LATE,HALF_DAY',
    //             'login_at' => 'nullable|date_format:H:i',
    //             'logout_at' => 'nullable|date_format:H:i',
    //             'notes' => 'nullable|string|max=500'
    //         ]);
 
    //         $user = $request->user();
    //         $date = Carbon::parse($request->date)->format('Y-m-d');
 
    //         // Check if staff exists and belongs to same branch
    //         $staff = Staff::where('id', $staffId)
    //             ->where('branch_ids', $user->branch_id)
    //             ->firstOrFail();
 
    //         // Find or create attendance record
    //         $attendance = StaffAttendance::updateOrCreate(
    //             [
    //                 'staff_id' => $staffId,
    //                 'date' => $date,
    //             ],
    //             [
    //                 'branch_id' => $user->branch_id,
    //                 'attendance' => $request->attendance,
    //                 'login_at' => $request->login_at ? $date . ' ' . $request->login_at : null,
    //                 'logout_at' => $request->logout_at ? $date . ' ' . $request->logout_at : null,
    //                 'notes' => $request->notes,
    //                 'updated_by' => $user->id
    //             ]
    //         );
 
    //         // If attendance is marked as absent, you might want to clear login/logout times
    //         if ($request->attendance === 'ABSENT') {
    //             $attendance->update([
    //                 'login_at' => null,
    //                 'logout_at' => null
    //             ]);
    //         }
 
    //         return response()->json([
    //             'status' => true,
    //             'message' => 'Attendance updated successfully',
    //             'data' => [
    //                 'id' => $attendance->id,
    //                 'staff_id' => $staffId,
    //                 'date' => $date,
    //                 'attendance' => $attendance->attendance,
    //                 'login_at' => $attendance->login_at ? Carbon::parse($attendance->login_at)->format('h:i A') : null,
    //                 'logout_at' => $attendance->logout_at ? Carbon::parse($attendance->logout_at)->format('h:i A') : null
    //             ]
    //         ], 200);
 
    //     } catch (\Illuminate\Database\Eloquent\ModelNotFoundException $e) {
    //         return response()->json([
    //             'status' => false,
    //             'message' => 'Staff not found'
    //         ], 404);
    //     } catch (\Exception $e) {
    //         return response()->json([
    //             'status' => false,
    //             'message' => 'Failed to update attendance',
    //             'error' => $e->getMessage()
    //         ], 500);
    //     }
    // }
    
    public function updateAttendance(Request $request, $staffId)
    {
        try {
            $request->validate([
                'date' => 'required|date',
                'attendance' => 'required|in:PRESENT,ABSENT,LATE,HALF_DAY',
                'login_at' => 'nullable|date_format:H:i',
                'logout_at' => 'nullable|date_format:H:i',
                'notes' => 'nullable|string|max=500'
            ]);
 
            $user = $request->user();
            $date = Carbon::parse($request->date)->format('Y-m-d');
            $now = Carbon::now();
 
            // Check if staff exists and belongs to same branch
            $staff = Staff::where('id', $staffId)
                ->where('branch_ids', $user->branch_id)
                ->firstOrFail();
 
            // Parse login and logout times
            $loginAt = $request->login_at ? Carbon::parse($date . ' ' . $request->login_at) : null;
            $logoutAt = $request->logout_at ? Carbon::parse($date . ' ' . $request->logout_at) : null;
 
            // If attendance is not ABSENT and no login_at provided, use current time
            if ($request->attendance !== 'ABSENT' && !$loginAt) {
                $loginAt = $now;
            }
 
            // If attendance is not ABSENT and logout_at provided but no login_at, set login_at to now
            if ($request->attendance !== 'ABSENT' && $logoutAt && !$loginAt) {
                $loginAt = $now;
            }
 
            // Find or create attendance record
            $attendance = StaffAttendance::updateOrCreate(
                [
                    'staff_id' => $staffId,
                    'date' => $date,
                ],
                [
                    'branch_id' => $user->branch_id,
                    'attendance' => $request->attendance,
                    'login_at' => $loginAt,
                    'logout_at' => $logoutAt,
                    'notes' => $request->notes,
                    'updated_by' => $user->staff_id
                ]
            );
 
            // Handle StaffCheckInOut creation
            if ($request->attendance !== 'ABSENT') {
                // Check if check-in record exists for this date
                $checkInOut = StaffCheckInOut::where('staff_id', $staffId)
                    ->where('date', $date)
                    ->first();
 
                if (!$checkInOut) {
                    // Create new check-in/out record
                    $checkInOutData = [
                        'branch_id' => $user->branch_id,
                        'staff_id' => $staffId,
                        'date' => $date,
                        'created_by' => $user->staff_id,
                    ];
 
                    // If login_at is provided or set to current time
                    if ($loginAt) {
                        $checkInOutData['check_in_time'] = $loginAt;
                        $checkInOutData['check_in_type'] = 'manual';
                    }
 
                    // If logout_at is provided
                    if ($logoutAt) {
                        $checkInOutData['check_out_time'] = $logoutAt;
                        $checkInOutData['check_out_type'] = 'manual';
                    }
 
                    // If only logout_at is provided but no login_at, set check_in_time to current time
                    if ($logoutAt && !$loginAt) {
                        $checkInOutData['check_in_time'] = $now;
                        $checkInOutData['check_in_type'] = 'manual';
                    }
 
                    StaffCheckInOut::create($checkInOutData);
                } else {
                    // Update existing check-in/out record
                    $updateData = [];
 
                    // Update check_in_time if login_at is provided or if it's null and we have logout
                    if ($loginAt && !$checkInOut->check_in_time) {
                        $updateData['check_in_time'] = $loginAt;
                        $updateData['check_in_type'] = 'manual';
                    } elseif ($logoutAt && !$checkInOut->check_in_time) {
                        // If logout provided but no check-in, set check-in to current time
                        $updateData['check_in_time'] = $now;
                        $updateData['check_in_type'] = 'manual';
                    }
 
                    // Update check_out_time if logout_at is provided
                    if ($logoutAt && !$checkInOut->check_out_time) {
                        $updateData['check_out_time'] = $logoutAt;
                        $updateData['check_out_type'] = 'manual';
                    }
 
                    // If logout_at is provided but check_in_time is null, set it to current time
                    if ($logoutAt && !$checkInOut->check_in_time && !isset($updateData['check_in_time'])) {
                        $updateData['check_in_time'] = $now;
                        $updateData['check_in_type'] = 'manual';
                    }
 
                    if (!empty($updateData)) {
                        $updateData['updated_by'] = $user->id;
                        $checkInOut->update($updateData);
                    }
                }
            } else {
                // If attendance is ABSENT, delete or clear check-in/out records
                StaffCheckInOut::where('staff_id', $staffId)
                    ->where('date', $date)
                    ->delete();
 
                // Also clear login/logout times from attendance
                $attendance->update([
                    'login_at' => null,
                    'logout_at' => null
                ]);
            }
 
            return response()->json([
                'status' => true,
                'message' => 'Attendance updated successfully',
                'data' => [
                    'id' => $attendance->id,
                    'staff_id' => $staffId,
                    'date' => $date,
                    'attendance' => $attendance->attendance,
                    'login_at' => $attendance->login_at ? Carbon::parse($attendance->login_at)->format('h:i A') : null,
                    'logout_at' => $attendance->logout_at ? Carbon::parse($attendance->logout_at)->format('h:i A') : null
                ]
            ], 200);
 
        } catch (\Illuminate\Database\Eloquent\ModelNotFoundException $e) {
            return response()->json([
                'status' => false,
                'message' => 'Staff not found'
            ], 404);
        } catch (\Exception $e) {
            return response()->json([
                'status' => false,
                'message' => 'Failed to update attendance',
                'error' => $e->getMessage()
            ], 500);
        }
    }
    
    
    
}
