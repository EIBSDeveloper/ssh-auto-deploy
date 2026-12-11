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

class PayrollController extends Controller
{
    /**
     * Get payroll list with pagination
     */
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
            
            $user = $request->user();
            $month = $request->month;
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

                // Determine which incentive to use
                // If payroll is generated, use saved values from DB
                // If draft, use fresh calculated values
                if ($payroll->status === 'generated' && $existingDetail) {
                    // Use saved values from database
                    $incentive = $existingDetail->incentive;
                    $deduction = $existingDetail->deduction;
                    $increment = $existingDetail->increment;
                    $netPayable = $existingDetail->net_payable;
                    $presentDays = $existingDetail->present_days;
                    $absentDays = $existingDetail->absent_days;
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
            return response()->json([
                'status' => false,
                'message' => 'Failed to retrieve payroll list',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Calculate incentives for staff based on performance
     */
    private function calculateStaffIncentives($staffIds, $month)
    {
        $yearNum = date('Y', strtotime($month));
        $monthNum = date('n', strtotime($month));
        $incentives = [];

        \Log::info('=== calculateStaffIncentives called ===');
        \Log::info('Month: ' . $month . ', Year: ' . $yearNum . ', Month Num: ' . $monthNum);
        \Log::info('Staff IDs: ' . json_encode($staffIds));

        $performanceController = new PerformanceController();

        foreach ($staffIds as $staffId) {
            // Get the performance data from the controller
            $performanceData = $performanceController->getStaffPerformanceForPayroll($staffId, $month);

            \Log::info('Staff ID ' . $staffId . ' Performance Data: ' . json_encode($performanceData));

            $incentives[$staffId] = [
                'incentive' => $performanceData['incentive'] ?? 0,
                'score' => $performanceData['score'] ?? 0,
                'details' => $performanceData['details'] ?? null
            ];
        }

        \Log::info('Final incentives: ' . json_encode($incentives));

        return $incentives;
    }

    /**
     * Update incentive for a specific staff member (manual override)
     */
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

            // Update or create payroll detail
            $payrollDetail = PayrollDetail::updateOrCreate(
                [
                    'payroll_id' => $payroll->id,
                    'staff_id' => $staffId
                ],
                [
                    'incentive' => $incentive
                ]
            );

            return response()->json([
                'status' => true,
                'message' => 'Incentive updated successfully',
                'data' => $payrollDetail
            ], 200);

        } catch (\Exception $e) {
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

                // Calculate fresh incentives based on performance
                $staffIncentives = $this->calculateStaffIncentives($staffIds, $month);

                foreach ($staffs as $staff) {
                    // Get attendance count
                    $presentDays = StaffAttendance::where('staff_id', $staff->id)
                        ->whereBetween('date', [$startDate->format('Y-m-d'), $endDate->format('Y-m-d')])
                        ->where('attendance', 1)
                        ->count();

                    $absentDays = $daysInMonth - $presentDays;
                    $baseSalary = $staff->salary ?? 0;
                    $perDaySalary = $daysInMonth > 0 ? $baseSalary / $daysInMonth : 0;

                    // Get calculated incentive from performance
                    $calculatedIncentive = $staffIncentives[$staff->id]['incentive'] ?? 0;
                    $performanceScore = $staffIncentives[$staff->id]['score'] ?? 0;

                    // Calculate deductions
                    $absentDeduction = $absentDays * $perDaySalary;
                    $totalDeduction = $absentDeduction;

                    // Calculate net payable
                    $netPayable = $baseSalary + $calculatedIncentive - $totalDeduction;
                    $netPayable = max(0, $netPayable);

                    // Save payroll detail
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
                            'absent_deduction' => round($absentDeduction, 2),
                            'deduction' => round($totalDeduction, 2),
                            'incentive' => round($calculatedIncentive, 2),
                            'calculated_incentive' => round($calculatedIncentive, 2),
                            'performance_score' => round($performanceScore, 2),
                            'increment' => 0,
                            'net_payable' => round($netPayable, 2)
                        ]
                    );
                }

                DB::commit();

                return response()->json([
                    'status' => true,
                    'message' => 'Payroll generated successfully with performance-based incentives',
                    'data' => [
                        'payroll_id' => $payroll->id,
                        'month' => $month,
                        'status' => 'generated'
                    ]
                ], 200);

            } catch (\Exception $e) {
                DB::rollBack();
                throw $e;
            }

        } catch (\Exception $e) {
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

            // Recalculate incentives based on performance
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
                'message' => 'Payroll recalculated successfully with updated performance incentives',
                'data' => [
                    'payroll_id' => $payroll->id,
                    'month' => $month,
                    'updated_count' => count($payrollDetails)
                ]
            ], 200);

        } catch (\Exception $e) {
            return response()->json([
                'status' => false,
                'message' => 'Failed to recalculate payroll',
                'error' => $e->getMessage()
            ], 500);
        }
    }
}
// ALTER TABLE payroll_details
// ADD COLUMN calculated_incentive DECIMAL(10,2) NOT NULL DEFAULT 0 AFTER incentive,
// ADD COLUMN performance_score DECIMAL(5,2) NOT NULL DEFAULT 0 AFTER calculated_incentive;
