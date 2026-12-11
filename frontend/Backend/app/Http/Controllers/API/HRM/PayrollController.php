<?php

namespace App\Http\Controllers\API\HRM;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;
use Carbon\Carbon;
use Illuminate\Support\Facades\DB;
use App\Models\User;
use App\Models\StaffKPI;
use App\Models\Staff;
use App\Models\StaffAttendance;
use App\Models\Payroll;
use App\Models\PayrollDetail;
use App\Constants\DepartmentKPIConfig;
use App\Models\Batch;
use App\Models\Lead;
use App\Models\Training;
use App\Models\Student;
// Add this import
use App\Http\Controllers\API\HRM\PerformanceController;

class PayrollController extends Controller
{
    /**
     * Get payroll list with pagination
     */
    // public function payrollList(Request $request)
    // {
    //     try {
    //         $validator = Validator::make($request->all(), [
    //             'month' => 'required|date_format:Y-m',
    //             'per_page' => 'integer|min:1|max:100',
    //             'page' => 'integer|min:1',
    //             'search' => 'nullable|string|max:255',
    //         ]);

    //         if ($validator->fails()) {
    //             return response()->json([
    //                 'status' => false,
    //                 'message' => 'Validation error',
    //                 'errors' => $validator->errors()
    //             ], 422);
    //         }

    //         $month = $request->month;
    //         $user = $request->user();
    //         $perPage = (int) $request->input('per_page', 25);
    //         $search = $request->input('search', '');

    //         $startDate = Carbon::createFromFormat('Y-m', $month)->startOfMonth();
    //         $endDate = Carbon::createFromFormat('Y-m', $month)->endOfMonth();
    //         $daysInMonth = $startDate->daysInMonth;

    //         // Get or create payroll for the month
    //         $payroll = Payroll::firstOrCreate(
    //             ['month' => $month],
    //             [
    //                 'status' => 'draft',
    //                 'generated_by' => auth()->user()->staff_id,
    //                 'generated_at' => now()
    //             ]
    //         );

    //         // Get all active staff
    //         $staffQuery = Staff::with([
    //             'departments:id,name',
    //             'role_permissions:id,role_name'
    //         ])
    //         ->whereNotIn('status', [1,2])
    //         ->where('branch_ids', $user->branch_id)
    //         ->select(
    //             'id',
    //             'staff_name',
    //             'staff_mobile',
    //             'staff_pic',
    //             'department_id',
    //             'role_id',
    //             'salary',
    //             'doj',
    //             'status'
    //         );

    //         if (!empty($search)) {
    //             $staffQuery->where(function ($q) use ($search) {
    //                 $q->where('staff_name', 'like', "%{$search}%")
    //                 ->orWhere('staff_mobile', 'like', "%{$search}%")
    //                 ->orWhereHas('departments', function ($s) use ($search) {
    //                     $s->where('name', 'like', "%{$search}%");
    //                 });
    //             });
    //         }

    //         $totalStaff = $staffQuery->count();
    //         $staffs = $staffQuery->paginate($perPage);
    //         $staffIds = $staffs->pluck('id');

    //         // Get attendance summary
    //         $attendanceSummary = StaffAttendance::whereIn('staff_id', $staffIds)
    //             ->whereBetween('date', [$startDate->format('Y-m-d'), $endDate->format('Y-m-d')])
    //             ->where('attendance', 1)
    //             ->select('staff_id', DB::raw('count(*) as present_days'))
    //             ->groupBy('staff_id')
    //             ->get()
    //             ->keyBy('staff_id');

    //         // Get existing payroll details
    //         $payrollDetails = PayrollDetail::where('payroll_id', $payroll->id)
    //             ->whereIn('staff_id', $staffIds)
    //             ->get()
    //             ->keyBy('staff_id');

    //         // Calculate fresh incentives from performance
    //         $staffIncentives = $this->calculateStaffIncentives($staffIds, $month);

    //         // Format payroll data
    //         $payrollData = $staffs->map(function ($staff) use ($attendanceSummary, $payroll, $payrollDetails, $daysInMonth, $staffIncentives) {
    //             $presentDays = isset($attendanceSummary[$staff->id]) ? $attendanceSummary[$staff->id]->present_days : 0;
    //             $absentDays = $daysInMonth - $presentDays;
    //             $baseSalary = $staff->salary ?? 0;
    //             $perDaySalary = $daysInMonth > 0 ? $baseSalary / $daysInMonth : 0;

    //             // Get fresh calculated incentive from performance
    //             $calculatedIncentive = $staffIncentives[$staff->id]['incentive'] ?? 0;
    //             $performanceScore = $staffIncentives[$staff->id]['score'] ?? 0;
    //             $performanceDetails = $staffIncentives[$staff->id]['details'] ?? null;

    //             // Get existing payroll detail if any
    //             $existingDetail = $payrollDetails[$staff->id] ?? null;

    //             // Determine which incentive to use
    //             // If payroll is generated, use saved values from DB
    //             // If draft, use fresh calculated values
    //             if ($payroll->status === 'generated' && $existingDetail) {
    //                 // Use saved values from database
    //                 $incentive = $existingDetail->incentive;
    //                 $deduction = $existingDetail->deduction;
    //                 $increment = $existingDetail->increment;
    //                 $netPayable = $existingDetail->net_payable;
    //                 $presentDays = $existingDetail->present_days;
    //                 $absentDays = $existingDetail->absent_days;
    //             } else {
    //                 // Calculate fresh values
    //                 $absentDeduction = $absentDays * $perDaySalary;
    //                 $deduction = round($absentDeduction, 2);
    //                 $increment = 0;
    //                 $incentive = $calculatedIncentive;
    //                 $netPayable = $baseSalary + $increment + $incentive - $deduction;
    //                 $netPayable = max(0, $netPayable);
    //             }

    //             return [
    //                 'id' => $staff->id,
    //                 'staff_id' => $staff->id,
    //                 'name' => $staff->staff_name,
    //                 'avatar' => $staff->profile_image_url ?? null,
    //                 'role' => $staff->role_permissions->role_name ?? 'N/A',
    //                 'department' => $staff->departments->name ?? 'N/A',
    //                 'present_days' => $presentDays,
    //                 'absent_days' => $absentDays,
    //                 'base_salary' => $baseSalary,
    //                 'deduction' => round($deduction, 2),
    //                 'incentive' => round($incentive, 2),
    //                 'calculated_incentive' => round($calculatedIncentive, 2),
    //                 'performance_score' => round($performanceScore, 2),
    //                 'performance_details' => $performanceDetails,
    //                 'increment' => $increment,
    //                 'net_payable' => round($netPayable, 2),
    //                 'payroll_id' => $payroll->id,
    //                 'payroll_status' => $payroll->status,
    //                 'is_locked' => $payroll->status === 'generated'
    //             ];
    //         });

    //         return response()->json([
    //             'status' => true,
    //             'message' => 'Payroll list retrieved successfully',
    //             'data' => [
    //                 'data' => $payrollData,
    //                 'current_page' => $staffs->currentPage(),
    //                 'per_page' => $staffs->perPage(),
    //                 'total' => $totalStaff,
    //                 'last_page' => $staffs->lastPage(),
    //                 'from' => $staffs->firstItem() ?? 0,
    //                 'to' => $staffs->lastItem() ?? 0
    //             ],
    //             'payroll_status' => $payroll->status,
    //             'month' => $month
    //         ], 200);

    //     } catch (\Exception $e) {
    //         \Log::error('Payroll List Error: ' . $e->getMessage());
    //         \Log::error('Payroll List Trace: ' . $e->getTraceAsString());

    //         return response()->json([
    //             'status' => false,
    //             'message' => 'Failed to retrieve payroll list',
    //             'error' => $e->getMessage()
    //         ], 500);
    //     }
    // }
    
    public function payrollList(Request $request)
    {
        try {
            $validator = Validator::make($request->all(), [
                'month' => 'required|date_format:Y-m',
                'per_page' => 'integer|min:1|max:100',
                'page' => 'integer|min:1',
                'search' => 'nullable|string|max:255',
            ]);
 
            if ($validator->fails()) {
                return response()->json([
                    'status' => false,
                    'message' => 'Validation error',
                    'errors' => $validator->errors()
                ], 422);
            }
 
            $month = $request->month;
            $user = $request->user();
            $perPage = (int) $request->input('per_page', 25);
            $search = $request->input('search', '');
 
            $startDate = Carbon::createFromFormat('Y-m', $month)->startOfMonth();
            $endDate = Carbon::createFromFormat('Y-m', $month)->endOfMonth();
            $daysInMonth = $startDate->daysInMonth;
 
            // Get or create payroll for the month
            $payroll = Payroll::firstOrCreate(
                ['month' => $month],
                [
                    'status' => 'draft',
                    'generated_by' => auth()->user()->staff_id,
                    'generated_at' => now()
                ]
            );
 
            // Get all active staff
            $staffQuery = Staff::with([
                'departments:id,name',
                'role_permissions:id,role_name'
            ])
            ->whereNotIn('status', [1,2])
            ->where('branch_ids', $user->branch_id)
            ->select(
                'id',
                'staff_name',
                'staff_mobile',
                'staff_pic',
                'department_id',
                'role_id',
                'salary',
                'doj',
                'status'
            );
 
            if (!empty($search)) {
                $staffQuery->where(function ($q) use ($search) {
                    $q->where('staff_name', 'like', "%{$search}%")
                    ->orWhere('staff_mobile', 'like', "%{$search}%")
                    ->orWhereHas('departments', function ($s) use ($search) {
                        $s->where('name', 'like', "%{$search}%");
                    });
                });
            }
 
            $totalStaff = $staffQuery->count();
            $staffs = $staffQuery->paginate($perPage);
            $staffIds = $staffs->pluck('id');
 
            // Get attendance summary
            $attendanceSummary = StaffAttendance::whereIn('staff_id', $staffIds)
                ->whereBetween('date', [$startDate->format('Y-m-d'), $endDate->format('Y-m-d')])
                ->where('attendance', 1)
                ->select('staff_id', DB::raw('count(*) as present_days'))
                ->groupBy('staff_id')
                ->get()
                ->keyBy('staff_id');
 
            // Get existing payroll details
            $payrollDetails = PayrollDetail::where('payroll_id', $payroll->id)
                ->whereIn('staff_id', $staffIds)
                ->get()
                ->keyBy('staff_id');
 
            // Calculate fresh incentives from performance
            $staffIncentives = $this->calculateStaffIncentives($staffIds, $month);
 
            // Format payroll data
            $payrollData = $staffs->map(function ($staff) use ($attendanceSummary, $payroll, $payrollDetails, $daysInMonth, $staffIncentives) {
                $presentDays = isset($attendanceSummary[$staff->id]) ? $attendanceSummary[$staff->id]->present_days : 0;
                $absentDays = $daysInMonth - $presentDays;
                $baseSalary = $staff->salary ?? 0;
                $perDaySalary = $daysInMonth > 0 ? $baseSalary / $daysInMonth : 0;
 
                // Get fresh calculated incentive from performance
                $calculatedIncentive = $staffIncentives[$staff->id]['incentive'] ?? 0;
                $performanceScore = $staffIncentives[$staff->id]['score'] ?? 0;
                $performanceDetails = $staffIncentives[$staff->id]['details'] ?? null;
 
                // Get existing payroll detail if any
                $existingDetail = $payrollDetails[$staff->id] ?? null;
 
                // ⭐ FIX: Check if payroll detail exists first, regardless of status
                if ($existingDetail) {
                    // Use saved values from database (user manually updated)
                    $incentive = $existingDetail->incentive ?? $calculatedIncentive;
                    $deduction = $existingDetail->deduction ?? 0;
                    $increment = $existingDetail->increment ?? 0;
                    $netPayable = $existingDetail->net_payable ?? 0;
                    $presentDays = $existingDetail->present_days ?? $presentDays;
                    $absentDays = $existingDetail->absent_days ?? $absentDays;
                } else {
                    // Calculate fresh values
                    $absentDeduction = $absentDays * $perDaySalary;
                    $deduction = round($absentDeduction, 2);
                    $increment = 0;
                    $incentive = $calculatedIncentive;
                    $netPayable = $baseSalary + $increment + $incentive - $deduction;
                    $netPayable = max(0, $netPayable);
                }
 
                return [
                    'id' => $staff->id,
                    'staff_id' => $staff->id,
                    'name' => $staff->staff_name,
                    'avatar' => $staff->profile_image_url ?? null,
                    'role' => $staff->role_permissions->role_name ?? 'N/A',
                    'department' => $staff->departments->name ?? 'N/A',
                    'present_days' => $presentDays,
                    'absent_days' => $absentDays,
                    'base_salary' => $baseSalary,
                    'deduction' => round($deduction, 2),
                    'incentive' => round($incentive, 2),
                    'calculated_incentive' => round($calculatedIncentive, 2),
                    'performance_score' => round($performanceScore, 2),
                    'performance_details' => $performanceDetails,
                    'increment' => $increment,
                    'net_payable' => round($netPayable, 2),
                    'payroll_id' => $payroll->id,
                    'payroll_status' => $payroll->status,
                    'is_locked' => $payroll->status === 'generated'
                ];
            });
 
            return response()->json([
                'status' => true,
                'message' => 'Payroll list retrieved successfully',
                'data' => [
                    'data' => $payrollData,
                    'current_page' => $staffs->currentPage(),
                    'per_page' => $staffs->perPage(),
                    'total' => $totalStaff,
                    'last_page' => $staffs->lastPage(),
                    'from' => $staffs->firstItem() ?? 0,
                    'to' => $staffs->lastItem() ?? 0
                ],
                'payroll_status' => $payroll->status,
                'month' => $month
            ], 200);
 
        } catch (\Exception $e) {
            \Log::error('Payroll List Error: ' . $e->getMessage());
            \Log::error('Payroll List Trace: ' . $e->getTraceAsString());
 
            return response()->json([
                'status' => false,
                'message' => 'Failed to retrieve payroll list',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Calculate incentives for staff based on performance
     * This includes both static and dynamic batch incentives
     */
    private function calculateStaffIncentives($staffIds, $month)
    {
        try {
            $yearNum = date('Y', strtotime($month));
            $monthNum = date('n', strtotime($month));
            $incentives = [];

            \Log::info('=== calculateStaffIncentives called ===');
            \Log::info('Month: ' . $month . ', Year: ' . $yearNum . ', Month Num: ' . $monthNum);
            \Log::info('Staff IDs: ' . json_encode($staffIds));

            // Use the PerformanceController to get performance data
            $performanceController = new PerformanceController();

            foreach ($staffIds as $staffId) {
                try {
                    // Get the performance data from the controller
                    $performanceData = $performanceController->getStaffPerformanceForPayroll($staffId, $month);

                    \Log::info('Staff ID ' . $staffId . ' Performance Data: ' . json_encode($performanceData));

                    // Get additional batch incentive details for sales staff
                    $staff = Staff::find($staffId);
                    $batchIncentiveDetails = null;

                    // if ($staff && $staff->departments && $staff->departments->id == DepartmentKPIConfig::DEPARTMENT_SALES) {
                    //     $batchIncentiveDetails = $this->calculateBatchIncentives($staffId, $yearNum, $monthNum);
                    // }
                    
                    if ($staff && $staff->departments) {
                        // Check if staff belongs to Sales or Marketing department
                        $departmentId = $staff->departments->id;
                        $isSalesOrMarketing = ($departmentId == DepartmentKPIConfig::DEPARTMENT_SALES ||
                                            $departmentId == DepartmentKPIConfig::DEPARTMENT_MARKETING);
 
                        if ($isSalesOrMarketing) {
                            $batchIncentiveDetails = $this->calculateBatchIncentives($staffId, $yearNum, $monthNum);
                        }
                    }
                    

                    $incentives[$staffId] = [
                        'incentive' => $performanceData['incentive'] ?? 0,
                        'score' => $performanceData['score'] ?? 0,
                        'details' => $performanceData['details'] ?? null,
                        'batch_incentive_details' => $batchIncentiveDetails
                    ];
                } catch (\Exception $e) {
                    \Log::error('Error calculating incentives for staff ' . $staffId . ': ' . $e->getMessage());
                    // Set default values if calculation fails
                    $incentives[$staffId] = [
                        'incentive' => 0,
                        'score' => 0,
                        'details' => null,
                        'batch_incentive_details' => null
                    ];
                }
            }

            \Log::info('Final incentives: ' . json_encode($incentives));

            return $incentives;
        } catch (\Exception $e) {
            \Log::error('calculateStaffIncentives Error: ' . $e->getMessage());
            \Log::error('calculateStaffIncentives Trace: ' . $e->getTraceAsString());

            // Return default incentives for all staff
            $defaultIncentives = [];
            foreach ($staffIds as $staffId) {
                $defaultIncentives[$staffId] = [
                    'incentive' => 0,
                    'score' => 0,
                    'details' => null,
                    'batch_incentive_details' => null
                ];
            }
            return $defaultIncentives;
        }
    }

    /**
     * Calculate batch incentives for sales staff
     * This calculates incentives for each batch separately
     */
    private function calculateBatchIncentives($staffId, $yearNum, $monthNum)
    {
        try {
            $startDate = Carbon::create($yearNum, $monthNum, 1)->startOfMonth();
            $endDate = Carbon::create($yearNum, $monthNum, 1)->endOfMonth();

            $batchIncentives = [];
            $totalBatchIncentive = 0;

            // Get all batches assigned to this staff
            $batches = Batch::where('trainer_id', $staffId)
                ->whereNotNull('kpi_target_month')
                ->whereNotNull('kpi_target_month_end')
                ->where('status', '!=', 2)
                ->get();

            foreach ($batches as $batch) {
                $kpiEndDate = Carbon::parse($batch->kpi_target_month_end);
                $currentDate = Carbon::create($yearNum, $monthNum, 1);

                // Only include if KPI period is active or ended within this month
                if ($currentDate->gt($kpiEndDate) && $currentDate->month != $kpiEndDate->month) {
                    continue;
                }

                // Get KPI from staff_kpis for this batch
                $kpi = StaffKPI::where('staff_id', $staffId)
                    ->where('metric_name', 'Batch List')
                    ->where('batch_id', $batch->id)
                    ->where('month', $monthNum)
                    ->where('year', $yearNum)
                    ->first();

                if (!$kpi) {
                    continue;
                }

                $target = floatval($kpi->target ?? 0);
                $weightage = intval($kpi->weightage ?? 0);
                $benchmark = intval($kpi->benchmark ?? 80);
                $valueSet = floatval($kpi->value_set ?? 0);

                // Calculate achieved: converted leads enrolled in this batch
                $convertedLeads = Lead::where(function ($q) use ($staffId) {
                        $q->where('assign_to', $staffId)
                          ->orWhere('created_by', $staffId);
                    })
                    ->where('status', 5)
                    ->whereBetween('created_at', [$startDate, $endDate])
                    ->get();

                $studentIds = $convertedLeads->pluck('student_id')->filter()->toArray();
                $achieved = 0;
                if (!empty($studentIds)) {
                    $achieved = Training::where('batch_id', $batch->id)
                        ->whereIn('student_id', $studentIds)
                        ->where('status', 'active')
                        ->count();
                }

                // Calculate achievement percentage
                $achievementPercent = $target > 0 ? ($achieved / $target) * 100 : 0;
                $isAchieved = ($target > 0 && $achieved >= $target);

                // Calculate incentive
                $incentive = 0;
                if ($valueSet > 0 && $achievementPercent >= $benchmark) {
                    if ($weightage > 0) {
                        $incentive = $valueSet * ($weightage / 100);
                    } else {
                        $incentive = $valueSet;
                    }
                }

                $totalBatchIncentive += $incentive;

                $batchIncentives[] = [
                    'batch_id' => $batch->id,
                    'batch_name' => $batch->batch_name,
                    'batch_code' => $batch->batch_code,
                    'target' => $target,
                    'achieved' => $achieved,
                    'weightage' => $weightage,
                    'benchmark' => $benchmark,
                    'value_set' => $valueSet,
                    'achievement_percent' => round($achievementPercent, 2),
                    'is_achieved' => $isAchieved,
                    'incentive' => round($incentive, 2),
                    'eligible_for_incentive' => $achievementPercent >= $benchmark,
                    'converted_leads_count' => $convertedLeads->count(),
                    'enrolled_count' => Training::where('batch_id', $batch->id)->where('status', 'active')->count(),
                    'kpi_target_month_end' => $batch->kpi_target_month_end
                ];
            }

            return [
                'total_batch_incentive' => round($totalBatchIncentive, 2),
                'total_batches' => count($batchIncentives),
                'achieved_batches' => count(array_filter($batchIncentives, function($b) { return $b['is_achieved']; })),
                'batch_details' => $batchIncentives,
                'incentive_formula' => 'Incentive = Value_Set × (Weightage/100) if Achievement% ≥ Benchmark%'
            ];
        } catch (\Exception $e) {
            \Log::error('calculateBatchIncentives Error: ' . $e->getMessage());
            return [
                'total_batch_incentive' => 0,
                'total_batches' => 0,
                'achieved_batches' => 0,
                'batch_details' => [],
                'error' => $e->getMessage()
            ];
        }
    }

    /**
     * Update incentive for a specific staff member (manual override)
     */
    // public function payrollIncentiveUpdate(Request $request)
    // {
    //     try {
    //         $validator = Validator::make($request->all(), [
    //             'staff_id' => 'required|exists:staffs,id',
    //             'month' => 'required|date_format:Y-m',
    //             'incentive' => 'required|numeric|min:0',
    //         ]);

    //         if ($validator->fails()) {
    //             return response()->json([
    //                 'status' => false,
    //                 'message' => 'Validation error',
    //                 'errors' => $validator->errors()
    //             ], 422);
    //         }

    //         $staffId = $request->staff_id;
    //         $month = $request->month;
    //         $incentive = $request->incentive;

    //         // Find payroll for the month
    //         $payroll = Payroll::where('month', $month)->first();

    //         if (!$payroll) {
    //             return response()->json([
    //                 'status' => false,
    //                 'message' => 'Payroll not found for this month. Please generate payroll first.'
    //             ], 404);
    //         }

    //         if ($payroll->status === 'generated') {
    //             return response()->json([
    //                 'status' => false,
    //                 'message' => 'Payroll is already generated and locked. Cannot modify incentives.'
    //             ], 400);
    //         }

    //         // Update or create payroll detail
    //         $payrollDetail = PayrollDetail::updateOrCreate(
    //             [
    //                 'payroll_id' => $payroll->id,
    //                 'staff_id' => $staffId
    //             ],
    //             [
    //                 'incentive' => $incentive
    //             ]
    //         );

    //         return response()->json([
    //             'status' => true,
    //             'message' => 'Incentive updated successfully',
    //             'data' => $payrollDetail
    //         ], 200);

    //     } catch (\Exception $e) {
    //         \Log::error('payrollIncentiveUpdate Error: ' . $e->getMessage());
    //         return response()->json([
    //             'status' => false,
    //             'message' => 'Failed to update incentive',
    //             'error' => $e->getMessage()
    //         ], 500);
    //     }
    // }

public function payrollIncentiveUpdate(Request $request)
    {
        try {
            $validator = Validator::make($request->all(), [
                'staff_id' => 'required|exists:staffs,id',
                'month' => 'required|date_format:Y-m',
                'incentive' => 'required|numeric|min:0',
            ]);
 
            if ($validator->fails()) {
                return response()->json([
                    'status' => false,
                    'message' => 'Validation error',
                    'errors' => $validator->errors()
                ], 422);
            }
 
            $staffId = $request->staff_id;
            $month = $request->month;
            $incentive = $request->incentive;
 
            // Find payroll for the month
            $payroll = Payroll::where('month', $month)->first();
 
            if (!$payroll) {
                return response()->json([
                    'status' => false,
                    'message' => 'Payroll not found for this month. Please generate payroll first.'
                ], 404);
            }
 
            if ($payroll->status === 'generated') {
                return response()->json([
                    'status' => false,
                    'message' => 'Payroll is already generated and locked. Cannot modify incentives.'
                ], 400);
            }
 
            // Get staff details for calculation
            $staff = Staff::find($staffId);
            if (!$staff) {
                return response()->json([
                    'status' => false,
                    'message' => 'Staff not found'
                ], 404);
            }
 
            // Calculate net payable with new incentive
            $startDate = Carbon::createFromFormat('Y-m', $month)->startOfMonth();
            $endDate = Carbon::createFromFormat('Y-m', $month)->endOfMonth();
            $daysInMonth = $startDate->daysInMonth;
 
            // Get attendance for this staff
            $presentDays = StaffAttendance::where('staff_id', $staffId)
                ->whereBetween('date', [$startDate->format('Y-m-d'), $endDate->format('Y-m-d')])
                ->where('attendance', 1)
                ->count();
 
            $absentDays = $daysInMonth - $presentDays;
            $baseSalary = $staff->salary ?? 0;
            $perDaySalary = $daysInMonth > 0 ? $baseSalary / $daysInMonth : 0;
            $absentDeduction = $absentDays * $perDaySalary;
            $deduction = round($absentDeduction, 2);
            $increment = 0;
            $netPayable = $baseSalary + $increment + $incentive - $deduction;
            $netPayable = max(0, $netPayable);
 
            // Update or create payroll detail with all values
            $payrollDetail = PayrollDetail::updateOrCreate(
                [
                    'payroll_id' => $payroll->id,
                    'staff_id' => $staffId
                ],
                [
                    'incentive' => $incentive,
                    'deduction' => $deduction,
                    'increment' => $increment,
                    'present_days' => $presentDays,
                    'absent_days' => $absentDays,
                    'net_payable' => $netPayable,
                    'base_salary' => $baseSalary
                ]
            );
 
            return response()->json([
                'status' => true,
                'message' => 'Incentive updated successfully',
                'data' => $payrollDetail
            ], 200);
 
        } catch (\Exception $e) {
            \Log::error('payrollIncentiveUpdate Error: ' . $e->getMessage());
            return response()->json([
                'status' => false,
                'message' => 'Failed to update incentive',
                'error' => $e->getMessage()
            ], 500);
        }
    }
    /**
     * Generate payroll for a specific month
     */
    // public function payrollGenerate(Request $request)
    // {
    //     try {
    //         $validator = Validator::make($request->all(), [
    //             'month' => 'required|date_format:Y-m',
    //         ]);

    //         if ($validator->fails()) {
    //             return response()->json([
    //                 'status' => false,
    //                 'message' => 'Validation error',
    //                 'errors' => $validator->errors()
    //             ], 422);
    //         }

    //         $month = $request->month;
    //         $startDate = Carbon::createFromFormat('Y-m', $month)->startOfMonth();
    //         $endDate = Carbon::createFromFormat('Y-m', $month)->endOfMonth();
    //         $daysInMonth = $startDate->daysInMonth;

    //         DB::beginTransaction();

    //         try {
    //             // Get or create payroll
    //             $payroll = Payroll::updateOrCreate(
    //                 ['month' => $month],
    //                 [
    //                     'status' => 'generated',
    //                     'generated_by' => auth()->user()->staff_id,
    //                     'generated_at' => now()
    //                 ]
    //             );

    //             // Get all active staff
    //             $staffs = Staff::where('status', '!=', 2)->get();
    //             $staffIds = $staffs->pluck('id')->toArray();

    //             // Calculate fresh incentives based on performance (includes batch incentives)
    //             $staffIncentives = $this->calculateStaffIncentives($staffIds, $month);

    //             foreach ($staffs as $staff) {
    //                 // Get attendance count
    //                 $presentDays = StaffAttendance::where('staff_id', $staff->id)
    //                     ->whereBetween('date', [$startDate->format('Y-m-d'), $endDate->format('Y-m-d')])
    //                     ->where('attendance', 1)
    //                     ->count();

    //                 $absentDays = $daysInMonth - $presentDays;
    //                 $baseSalary = $staff->salary ?? 0;
    //                 $perDaySalary = $daysInMonth > 0 ? $baseSalary / $daysInMonth : 0;

    //                 // Get calculated incentive from performance (includes batch incentives)
    //                 $calculatedIncentive = $staffIncentives[$staff->id]['incentive'] ?? 0;
    //                 $performanceScore = $staffIncentives[$staff->id]['score'] ?? 0;
    //                 $batchIncentiveDetails = $staffIncentives[$staff->id]['batch_incentive_details'] ?? null;

    //                 // Calculate deductions
    //                 $absentDeduction = $absentDays * $perDaySalary;
    //                 $totalDeduction = $absentDeduction;

    //                 // Calculate net payable
    //                 $netPayable = $baseSalary + $calculatedIncentive - $totalDeduction;
    //                 $netPayable = max(0, $netPayable);

    //                 // Save payroll detail
    //                 PayrollDetail::updateOrCreate(
    //                     [
    //                         'payroll_id' => $payroll->id,
    //                         'staff_id' => $staff->id
    //                     ],
    //                     [
    //                         'present_days' => $presentDays,
    //                         'absent_days' => $absentDays,
    //                         'base_salary' => $baseSalary,
    //                         'per_day_salary' => round($perDaySalary, 2),
    //                         'absent_deduction' => round($absentDeduction, 2),
    //                         'deduction' => round($totalDeduction, 2),
    //                         'incentive' => round($calculatedIncentive, 2),
    //                         'calculated_incentive' => round($calculatedIncentive, 2),
    //                         'performance_score' => round($performanceScore, 2),
    //                         'increment' => 0,
    //                         'net_payable' => round($netPayable, 2)
    //                     ]
    //                 );
    //             }

    //             DB::commit();

    //             return response()->json([
    //                 'status' => true,
    //                 'message' => 'Payroll generated successfully with performance-based incentives (including batch incentives)',
    //                 'data' => [
    //                     'payroll_id' => $payroll->id,
    //                     'month' => $month,
    //                     'status' => 'generated'
    //                 ]
    //             ], 200);

    //         } catch (\Exception $e) {
    //             DB::rollBack();
    //             throw $e;
    //         }

    //     } catch (\Exception $e) {
    //         \Log::error('payrollGenerate Error: ' . $e->getMessage());
    //         return response()->json([
    //             'status' => false,
    //             'message' => 'Failed to generate payroll',
    //             'error' => $e->getMessage()
    //         ], 500);
    //     }
    // }

        public function payrollGenerate(Request $request)
    {
        try {
            $validator = Validator::make($request->all(), [
                'month' => 'required|date_format:Y-m',
            ]);
 
            if ($validator->fails()) {
                return response()->json([
                    'status' => false,
                    'message' => 'Validation error',
                    'errors' => $validator->errors()
                ], 422);
            }
 
            $month = $request->month;
            $startDate = Carbon::createFromFormat('Y-m', $month)->startOfMonth();
            $endDate = Carbon::createFromFormat('Y-m', $month)->endOfMonth();
            $daysInMonth = $startDate->daysInMonth;
 
            DB::beginTransaction();
 
            try {
                // Get or create payroll
                $payroll = Payroll::updateOrCreate(
                    ['month' => $month],
                    [
                        'status' => 'generated',
                        'generated_by' => auth()->user()->staff_id,
                        'generated_at' => now()
                    ]
                );
 
                // Get all active staff
                $staffs = Staff::where('status', '!=', 2)->get();
                $staffIds = $staffs->pluck('id')->toArray();
 
                // Get existing payroll details before generating
                $existingPayrollDetails = PayrollDetail::where('payroll_id', $payroll->id)
                    ->whereIn('staff_id', $staffIds)
                    ->get()
                    ->keyBy('staff_id');
 
                // Calculate fresh incentives based on performance (includes batch incentives)
                // Only for staff who don't have existing manual updates
                $staffWithoutExisting = $staffIds;
                $staffWithExisting = $existingPayrollDetails->keys()->toArray();
                $staffNeedingCalculation = array_diff($staffWithoutExisting, $staffWithExisting);
 
                // Calculate incentives only for staff without existing records
                $staffIncentives = [];
                if (!empty($staffNeedingCalculation)) {
                    $staffIncentives = $this->calculateStaffIncentives($staffNeedingCalculation, $month);
                }
 
                foreach ($staffs as $staff) {
                    // Check if this staff has an existing payroll detail (manual update)
                    $existingDetail = $existingPayrollDetails[$staff->id] ?? null;
 
                    // Get attendance count
                    $presentDays = StaffAttendance::where('staff_id', $staff->id)
                        ->whereBetween('date', [$startDate->format('Y-m-d'), $endDate->format('Y-m-d')])
                        ->where('attendance', 1)
                        ->count();
 
                    $absentDays = $daysInMonth - $presentDays;
                    $baseSalary = $staff->salary ?? 0;
                    $perDaySalary = $daysInMonth > 0 ? $baseSalary / $daysInMonth : 0;
 
                    // Check if existing detail exists with incentive
                    if ($existingDetail) {
                        // Use existing incentive from manual update
                        $incentive = $existingDetail->incentive;
                        $performanceScore = $existingDetail->performance_score ?? 0;
                        $batchIncentiveDetails = null;
 
                        // Keep other values from existing detail if they exist
                        $deduction = $existingDetail->deduction ?? 0;
                        $increment = $existingDetail->increment ?? 0;
 
                        // Recalculate net payable with existing values
                        $netPayable = $baseSalary + $increment + $incentive - $deduction;
                        $netPayable = max(0, $netPayable);
                    } else {
                        // Calculate fresh values for new staff
                        $absentDeduction = $absentDays * $perDaySalary;
                        $totalDeduction = $absentDeduction;
 
                        // Get calculated incentive from performance
                        $incentive = $staffIncentives[$staff->id]['incentive'] ?? 0;
                        $performanceScore = $staffIncentives[$staff->id]['score'] ?? 0;
                        $batchIncentiveDetails = $staffIncentives[$staff->id]['batch_incentive_details'] ?? null;
                        $deduction = round($totalDeduction, 2);
                        $increment = 0;
 
                        // Calculate net payable
                        $netPayable = $baseSalary + $incentive - $deduction;
                        $netPayable = max(0, $netPayable);
                    }
 
                    // Save or update payroll detail
                    PayrollDetail::updateOrCreate(
                        [
                            'payroll_id' => $payroll->id,
                            'staff_id' => $staff->id
                        ],
                        [
                            'present_days' => $presentDays,
                            'absent_days' => $absentDays,
                            'base_salary' => $baseSalary,
                            'per_day_salary' => round($perDaySalary, 2),
                            'absent_deduction' => round($absentDays * $perDaySalary, 2),
                            'deduction' => $deduction,
                            'incentive' => round($incentive, 2),
                            'calculated_incentive' => round($incentive, 2),
                            'performance_score' => round($performanceScore, 2),
                            'increment' => $increment,
                            'net_payable' => round($netPayable, 2)
                        ]
                    );
                }
 
                DB::commit();
 
                return response()->json([
                    'status' => true,
                    'message' => 'Payroll generated successfully. Manual incentive updates preserved.',
                    'data' => [
                        'payroll_id' => $payroll->id,
                        'month' => $month,
                        'status' => 'generated',
                        'staff_with_existing_incentives' => $staffWithExisting,
                        'staff_with_calculated_incentives' => $staffNeedingCalculation
                    ]
                ], 200);
 
            } catch (\Exception $e) {
                DB::rollBack();
                throw $e;
            }
 
        } catch (\Exception $e) {
            \Log::error('payrollGenerate Error: ' . $e->getMessage());
            return response()->json([
                'status' => false,
                'message' => 'Failed to generate payroll',
                'error' => $e->getMessage()
            ], 500);
        }
    }
    
    /**
     * Recalculate payroll for a specific month (update incentives from performance)
     */
    public function payrollRecalculate(Request $request)
    {
        try {
            $validator = Validator::make($request->all(), [
                'month' => 'required|date_format:Y-m',
            ]);

            if ($validator->fails()) {
                return response()->json([
                    'status' => false,
                    'message' => 'Validation error',
                    'errors' => $validator->errors()
                ], 422);
            }

            $month = $request->month;

            // Find payroll
            $payroll = Payroll::where('month', $month)->first();

            if (!$payroll) {
                return response()->json([
                    'status' => false,
                    'message' => 'Payroll not found for this month'
                ], 404);
            }

            if ($payroll->status === 'generated') {
                return response()->json([
                    'status' => false,
                    'message' => 'Payroll is already generated. To recalculate, please reset the payroll first.'
                ], 400);
            }

            // Get all payroll details
            $payrollDetails = PayrollDetail::where('payroll_id', $payroll->id)->get();
            $staffIds = $payrollDetails->pluck('staff_id')->toArray();

            // Recalculate incentives based on performance (includes batch incentives)
            $staffIncentives = $this->calculateStaffIncentives($staffIds, $month);

            // Update incentives in payroll details
            foreach ($payrollDetails as $detail) {
                $calculatedIncentive = $staffIncentives[$detail->staff_id]['incentive'] ?? 0;
                $performanceScore = $staffIncentives[$detail->staff_id]['score'] ?? 0;

                $detail->update([
                    'incentive' => $calculatedIncentive,
                    'calculated_incentive' => $calculatedIncentive,
                    'performance_score' => $performanceScore,
                    'net_payable' => $detail->base_salary + $detail->increment + $calculatedIncentive - $detail->deduction
                ]);
            }

            return response()->json([
                'status' => true,
                'message' => 'Payroll recalculated successfully with updated performance incentives (including batch incentives)',
                'data' => [
                    'payroll_id' => $payroll->id,
                    'month' => $month,
                    'updated_count' => count($payrollDetails)
                ]
            ], 200);

        } catch (\Exception $e) {
            \Log::error('payrollRecalculate Error: ' . $e->getMessage());
            return response()->json([
                'status' => false,
                'message' => 'Failed to recalculate payroll',
                'error' => $e->getMessage()
            ], 500);
        }
    }
}
