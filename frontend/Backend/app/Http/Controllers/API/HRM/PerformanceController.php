<?php

namespace App\Http\Controllers\API\HRM;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Facades\DB;
use App\Models\Staff;
use App\Models\StaffKRA;
use App\Models\Lead;
use App\Models\Marketing;
use App\Models\StudentAttendance;
use App\Models\Student;
use App\Models\FeeManagement;
use App\Models\ExtendedBatch;
use App\Models\StudentFeedback;
use App\Models\Training;
use App\Models\Batch;
use App\Models\StaffKPI;
use App\Models\StaffReview;
use Carbon\Carbon;
use App\Constants\DepartmentKPIConfig;
use App\Models\ScheduleInterview;
use App\Models\PlacedStudent;

class PerformanceController extends Controller
{
    /**
     * Get staff performance reviews with KRA/KPI data
     */
    public function getStaffPerformance(Request $request)
    {
        try {
            $perPage = (int) $request->input('per_page', 10);
            $search = $request->input('search', '');
            $month = $request->input('month', Carbon::now()->format('Y-m'));
            $branchId = $request->input('branch_id', auth()->user()->branch_id);

            // Get staff members
            $query = Staff::with([
                'departments:id,name',
                'role_permissions:id,role_name',
                'kras' => function($q) use ($month) {
                    $q->where('month_year', 'like', $month . '%');
                    $q->with(['kpis']);
                },
                'reviews' => function($q) use ($month) {
                    $q->where('month_year', 'like', $month . '%');
                }
            ])
            ->where('status', '!=', 2)
            ->where('branch_ids', $branchId);

            // Apply search filter
            if (!empty($search)) {
                $query->where(function ($q) use ($search) {
                    $q->where('staff_name', 'like', "%{$search}%")
                        ->orWhere('staff_mobile', 'like', "%{$search}%")
                        ->orWhere('staff_email', 'like', "%{$search}%")
                        ->orWhereHas('role_permissions', function ($s) use ($search) {
                            $s->where('role_name', 'like', "%{$search}%");
                        });
                });
            }

            $staffs = $query->paginate($perPage);

            // Calculate performance metrics
            $staffs->getCollection()->transform(function ($staff) use ($month) {
                $kras = $staff->kras;
                $totalWeightage = 0;
                $totalScore = 0;
                $kpiDetails = [];

                foreach ($kras as $kra) {
                    $kraTotalScore = 0;
                    $kraTotalWeight = 0;

                    foreach ($kra->kpis as $kpi) {
                        $kpiScore = $kpi->actual_score ?? $kpi->score ?? 0;
                        $kpiWeight = $kpi->actual_weightage ?? $kpi->weightage ?? 0;

                        $kraTotalScore += ($kpiScore * $kpiWeight) / 100;
                        $kraTotalWeight += $kpiWeight;

                        $kpiDetails[] = [
                            'id' => $kpi->id,
                            'metric_name' => $kpi->metric_name,
                            'target' => $kpi->target,
                            'target_score' => $kpi->score,
                            'actual_current' => $kpi->actual_current,
                            'actual_score' => $kpi->actual_score,
                            'weightage' => $kpi->weightage,
                            'actual_weightage' => $kpi->actual_weightage,
                        ];
                    }

                    $kraScore = $kraTotalWeight > 0 ? ($kraTotalScore / $kraTotalWeight) * 100 : 0;
                    $totalScore += $kraScore * ($kra->weightage / 100);
                    $totalWeightage += $kra->weightage;
                }

                $overallScore = $totalWeightage > 0 ? ($totalScore / $totalWeightage) * 100 : 0;

                // Get review for the month
                $review = $staff->reviews->first();

                return [
                    'id' => $staff->id,
                    'name' => $staff->staff_name,
                    'email' => $staff->staff_email,
                    'phone' => $staff->staff_mobile,
                    'avatar' => $staff->profile_image_url,
                    'role' => $staff->role_permissions->role_name ?? 'N/A',
                    'department' => $staff->departments->name ?? 'N/A',
                    'rating' => $staff->rating,
                    'overall_score' => round($overallScore, 2),
                    'review' => $review ? [
                        'id' => $review->id,
                        'rating' => $review->rating,
                        'comment' => $review->comment,
                        'incentive' => $review->incentive,
                        'created_at' => $review->created_at
                    ] : null,
                    'kras' => $kras->map(function($kra) {
                        return [
                            'id' => $kra->id,
                            'kra_title' => $kra->kra_title,
                            'weightage' => $kra->weightage,
                            'description' => $kra->description,
                            'kpis' => $kra->kpis->map(function($kpi) {
                                return [
                                    'id' => $kpi->id,
                                    'metric_name' => $kpi->metric_name,
                                    'target' => $kpi->target,
                                    'target_score' => $kpi->score,
                                    'actual_current' => $kpi->actual_current,
                                    'actual_score' => $kpi->actual_score,
                                    'weightage' => $kpi->weightage,
                                    'actual_weightage' => $kpi->actual_weightage,
                                ];
                            })
                        ];
                    }),
                    'kpi_details' => $kpiDetails
                ];
            });

            return response()->json([
                'status' => true,
                'message' => 'Performance data retrieved successfully',
                'data' => $staffs
            ], 200);

        } catch (\Exception $e) {
            return response()->json([
                'status' => false,
                'message' => 'Failed to retrieve performance data',
                'error' => $e->getMessage()
            ], 500);
        }
    }



    /**
     * Add or update staff review
     */
    public function addReview(Request $request)
    {
        try {
            $validator = Validator::make($request->all(), [
                'staff_id' => 'required|exists:staffs,id',
                'rating' => 'required|integer|min:1|max:5',
                'comment' => 'required|string|min:5',
                'incentive' => 'nullable|numeric|min:0',
                'month_year' => 'required|string'
            ]);

            if ($validator->fails()) {
                return response()->json([
                    'status' => false,
                    'message' => 'Validation failed',
                    'errors' => $validator->errors()
                ], 422);
            }

            $review = StaffReview::updateOrCreate(
                [
                    'staff_id' => $request->staff_id,
                    'month_year' => $request->month_year
                ],
                [
                    'rating' => $request->rating,
                    'comment' => $request->comment,
                    'incentive' => $request->incentive ?? 0,
                    'created_by' => auth()->user()->staff_id,
                    'updated_by' => auth()->user()->staff_id
                ]
            );

            return response()->json([
                'status' => true,
                'message' => 'Review saved successfully',
                'data' => $review
            ], 200);

        } catch (\Exception $e) {
            return response()->json([
                'status' => false,
                'message' => 'Failed to save review',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Update review
     */
    public function updateReview(Request $request, $id)
    {
        try {
            $review = StaffReview::findOrFail($id);

            $validator = Validator::make($request->all(), [
                'rating' => 'sometimes|integer|min:1|max:5',
                'comment' => 'sometimes|string|min:5',
                'incentive' => 'nullable|numeric|min:0'
            ]);

            if ($validator->fails()) {
                return response()->json([
                    'status' => false,
                    'message' => 'Validation failed',
                    'errors' => $validator->errors()
                ], 422);
            }

            $review->update($request->only(['rating', 'comment', 'incentive']) + ['updated_by' => auth()->user()->staff_id]);

            return response()->json([
                'status' => true,
                'message' => 'Review updated successfully',
                'data' => $review
            ], 200);

        } catch (\Exception $e) {
            return response()->json([
                'status' => false,
                'message' => 'Failed to update review',
                'error' => $e->getMessage()
            ], 500);
        }
    }


    /**
     * Get staff actual performance with department-specific calculations
     */

    public function getStaffPerformanceDetail(Request $request, $id)
    {
        try {
            $month = $request->input('month', Carbon::now()->format('Y-m'));
            $yearNum = date('Y', strtotime($month));
            $monthNum = date('n', strtotime($month));

            $staff = Staff::with([
                'departments:id,name',
                'role_permissions:id,role_name',
            ])->findOrFail($id);

            $departmentId = $staff->departments->id ?? null;

            // Get regular KPIs for this staff
            $kpis = StaffKPI::where('staff_id', $id)
                ->where('month', $monthNum)
                ->where('year', $yearNum)
                ->get();

            // ========== ADD BATCH KPIs ==========
            // Only for Sales department
            if ($departmentId == DepartmentKPIConfig::DEPARTMENT_SALES) {
                // Get batches assigned to this staff (trainer)
                $batches = Batch::where('trainer_id', $id)
                    ->whereNotNull('kpi_target_month')
                    ->whereNotNull('kpi_target_month_end')
                    ->where('status', '!=', 2) // Not deleted
                    ->get();

                foreach ($batches as $batch) {
                    $kpiEndDate = Carbon::parse($batch->kpi_target_month_end);
                    $currentDate = Carbon::create($yearNum, $monthNum, 1);

                    // Only include if KPI period is active or ended within this month
                    if ($currentDate->gt($kpiEndDate) && $currentDate->month != $kpiEndDate->month) {
                        continue;
                    }

                    // Check if this batch already has a KPI record
                    $existingKpi = StaffKPI::where('staff_id', $id)
                        ->where('metric_name', 'Batch List')
                        ->where('batch_id', $batch->id)
                        ->where('month', $monthNum)
                        ->where('year', $yearNum)
                        ->first();

                    // If no KPI record exists, create a temporary one for calculation
                    if (!$existingKpi) {
                        // Get enrolled students count
                        $enrolledCount = Training::where('batch_id', $batch->id)
                            ->where('status', 'active')
                            ->count();

                        // Create a temporary KPI object
                        $tempKpi = new StaffKPI();
                        $tempKpi->staff_id = $id;
                        $tempKpi->metric_name = 'Batch List';
                        $tempKpi->batch_id = $batch->id;
                        $tempKpi->target = $batch->kpi_target_month ?? 0;
                        $tempKpi->value_set = $enrolledCount; // Use enrolled count as achieved value
                        $tempKpi->weightage = 0;
                        $tempKpi->benchmark = 80;
                        $tempKpi->month = $monthNum;
                        $tempKpi->year = $yearNum;
                        $tempKpi->is_dynamic = 1;

                        $kpis->push($tempKpi);
                    } else {
                        // If KPI exists, ensure it's included
                        $kpis->push($existingKpi);
                    }
                }
            }

            // Pass staffId and date to department calculation
            $performanceData = $this->calculateDepartmentPerformance($departmentId, $kpis, $staff->id, $yearNum, $monthNum);

            return response()->json([
                'status' => true,
                'data' => [
                    'staff' => [
                        'id' => $staff->id,
                        'name' => $staff->staff_name,
                        'email' => $staff->staff_email,
                        'phone' => $staff->staff_mobile,
                        'avatar' => $staff->profile_image_url,
                        'role' => $staff->role_permissions->role_name ?? 'N/A',
                        'department' => $staff->departments->name ?? 'N/A'
                    ],
                    'performance' => $performanceData,
                    'month' => $month
                ]
            ], 200);

        } catch (\Exception $e) {
            return response()->json([
                'status' => false,
                'message' => 'Failed to retrieve staff performance',
                'error' => $e->getMessage(),
                'line' => $e->getLine()
            ], 500);
        }
    }



    /**
     * Get staff performance data (public wrapper for payroll)
     */
    public function getStaffPerformanceForPayroll($staffId, $month)
    {
        $yearNum = date('Y', strtotime($month));
        $monthNum = date('n', strtotime($month));

        $staff = Staff::find($staffId);
        if (!$staff) {
            return [
                'incentive' => 0,
                'score' => 0,
                'details' => null
            ];
        }

        $departmentId = $staff->departments->id ?? null;

        // Get KPIs for this staff for the selected month
        $kpis = StaffKPI::where('staff_id', $staffId)
            ->where('month', $monthNum)
            ->where('year', $yearNum)
            ->get();

        if ($kpis->isEmpty()) {
            return [
                'incentive' => 0,
                'score' => 0,
                'details' => null
            ];
        }

        $performanceData = $this->calculateDepartmentPerformance(
            $departmentId,
            $kpis,
            $staffId,
            $yearNum,
            $monthNum
        );

        // Log the performance data for debugging
       \Log::info('Performance Data Raw: ' . json_encode($performanceData));

        return [
            'incentive' => $performanceData['total_incentive'] ?? 0,
            'score' => $performanceData['overall_score'] ?? 0,
            'details' => $performanceData['summary'] ?? null
        ];
    }

    /**
     * Calculate department performance based on department ID
    */
    private function calculateDepartmentPerformance($departmentId, $kpis, $staffId = null, $yearNum = null, $monthNum = null)
    {
        switch ($departmentId) {
            case DepartmentKPIConfig::DEPARTMENT_MARKETING:
                return $this->calculateMarketingPerformance($kpis, $staffId, $yearNum, $monthNum);
            case DepartmentKPIConfig::DEPARTMENT_SALES:
                return $this->calculateSalesPerformance($kpis, $staffId, $yearNum, $monthNum);
            case DepartmentKPIConfig::DEPARTMENT_CRE:
                return $this->calculateCREPerformance($kpis, $staffId, $yearNum, $monthNum);
            case DepartmentKPIConfig::DEPARTMENT_TRAINER:
                return $this->calculateTrainerPerformance($kpis, $staffId, $yearNum, $monthNum);
            case DepartmentKPIConfig::DEPARTMENT_HR:
                return $this->calculateHRPerformance($kpis, $staffId, $yearNum, $monthNum);
            case DepartmentKPIConfig::DEPARTMENT_PLACEMENT:
                return $this->calculatePlacementPerformance($kpis, $staffId, $yearNum, $monthNum);
            default:
                return $this->calculateDefaultPerformance($kpis);
        }
    }


    /**
     * Marketing Department Performance
     * Metrics: No. of Events, No. of Leads, No. of Walk-ins
     * Actual values are calculated from database records
     */
     
    // private function calculateMarketingPerformance($kpis, $staffId, $yearNum, $monthNum)
    // {
    //     $results = [];
    //     $totalScore = 0;
    //     $totalWeightage = 0;

    //     // Calculate actual values from database for the selected month
    //     $startDate = Carbon::create($yearNum, $monthNum, 1)->startOfMonth();
    //     $endDate = Carbon::create($yearNum, $monthNum, 1)->endOfMonth();

    //     // Get actual number of events created by this staff in the month
    //     $actualEvents = Marketing::where('created_by', $staffId)
    //         ->whereBetween('start_date', [$startDate, $endDate])
    //         ->count();

    //     // Get actual number of leads created by this staff in the month (status != 2,4)
    //     $actualLeads = Lead::where('created_by', $staffId)
    //         ->whereNotIn('status', [2, 4]) // Exclude deleted/inactive
    //         ->whereBetween('created_at', [$startDate, $endDate])
    //         ->count();

    //     // Get actual number of walk-ins (sub_status == 'Walkin')
    //     $actualWalkins = Lead::where('created_by', $staffId)
    //         ->where('sub_status', 'Walkin')
    //         ->whereNotIn('status', [2, 4])
    //         ->whereBetween('created_at', [$startDate, $endDate])
    //         ->count();

    //     // Initialize variables from KPI config
    //     $eventsTarget = 0;
    //     $leadsTarget = 0;
    //     $walkinsTarget = 0;
    //     $eventsBenchmark = 80;
    //     $leadsBenchmark = 80;
    //     $walkinsBenchmark = 80;
    //     $eventsWeightage = 0;
    //     $leadsWeightage = 0;
    //     $walkinsWeightage = 0;
    //     $eventsValueSet = 0;
    //     $leadsValueSet = 0;
    //     $walkinsValueSet = 0;

    //     // Extract targets, benchmarks, weightages, and value_set from KPI config
    //     foreach ($kpis as $kpi) {
    //         if ($kpi->metric_name == 'No. of Events') {
    //             $eventsTarget = floatval($kpi->target ?? 1);
    //             $eventsBenchmark = intval($kpi->benchmark ?? 80);
    //             $eventsWeightage = intval($kpi->weightage ?? 0);
    //             $eventsValueSet = floatval($kpi->value_set ?? 0);
    //         }
    //         if ($kpi->metric_name == 'No. of Leads') {
    //             $leadsTarget = floatval($kpi->target ?? 1);
    //             $leadsBenchmark = intval($kpi->benchmark ?? 80);
    //             $leadsWeightage = intval($kpi->weightage ?? 0);
    //             $leadsValueSet = floatval($kpi->value_set ?? 0);
    //         }
    //         if ($kpi->metric_name == 'No. of Walk-ins') {
    //             $walkinsTarget = floatval($kpi->target ?? 1);
    //             $walkinsBenchmark = intval($kpi->benchmark ?? 80);
    //             $walkinsWeightage = intval($kpi->weightage ?? 0);
    //             $walkinsValueSet = floatval($kpi->value_set ?? 0);
    //         }
    //     }

    //     // ========== EVENTS PERFORMANCE ==========
    //     $eventsAchievementPercent = $eventsTarget > 0 ? ($actualEvents / $eventsTarget) * 100 : 0;
    //     $eventsScore = $eventsTarget > 0 ? min(100, ($eventsAchievementPercent / $eventsBenchmark) * 100) : 0;

    //     // Calculate incentive for events based on value_set
    //     $eventsIncentive = 0;
    //     if ($eventsValueSet > 0 && $eventsAchievementPercent >= $eventsBenchmark) {
    //         $eventsIncentive = $eventsValueSet * ($eventsWeightage / 100);
    //     }

    //     $results[] = [
    //         'metric_name' => 'No. of Events',
    //         'target' => $eventsTarget,
    //         'achieved' => $actualEvents,
    //         'weightage' => $eventsWeightage,
    //         'benchmark' => $eventsBenchmark,
    //         'value_set' => $eventsValueSet,
    //         'achievement_percent' => round($eventsAchievementPercent, 2),
    //         'score' => round($eventsScore, 2),
    //         'incentive_earned' => round($eventsIncentive, 2),
    //         'incentive_formula' => "{$eventsValueSet} × ({$eventsWeightage}/100) = " . round($eventsIncentive, 2),
    //         'eligible_for_incentive' => $eventsAchievementPercent >= $eventsBenchmark
    //     ];

    //     // ========== LEADS PERFORMANCE ==========
    //     $leadsAchievementPercent = $leadsTarget > 0 ? ($actualLeads / $leadsTarget) * 100 : 0;
    //     $leadsScore = $leadsTarget > 0 ? min(100, ($leadsAchievementPercent / $leadsBenchmark) * 100) : 0;

    //     // Calculate incentive for leads based on value_set
    //     $leadsIncentive = 0;
    //     if ($leadsValueSet > 0 && $leadsAchievementPercent >= $leadsBenchmark) {
    //         $leadsIncentive = $leadsValueSet * ($leadsWeightage / 100);
    //     }

    //     $results[] = [
    //         'metric_name' => 'No. of Leads',
    //         'target' => $leadsTarget,
    //         'achieved' => $actualLeads,
    //         'weightage' => $leadsWeightage,
    //         'benchmark' => $leadsBenchmark,
    //         'value_set' => $leadsValueSet,
    //         'achievement_percent' => round($leadsAchievementPercent, 2),
    //         'score' => round($leadsScore, 2),
    //         'incentive_earned' => round($leadsIncentive, 2),
    //         'incentive_formula' => "{$leadsValueSet} × ({$leadsWeightage}/100) = " . round($leadsIncentive, 2),
    //         'eligible_for_incentive' => $leadsAchievementPercent >= $leadsBenchmark
    //     ];

    //     // ========== WALK-INS PERFORMANCE ==========
    //     $walkinsAchievementPercent = $walkinsTarget > 0 ? ($actualWalkins / $walkinsTarget) * 100 : 0;
    //     $walkinsScore = $walkinsTarget > 0 ? min(100, ($walkinsAchievementPercent / $walkinsBenchmark) * 100) : 0;

    //     // Calculate incentive for walk-ins based on value_set
    //     $walkinsIncentive = 0;
    //     if ($walkinsValueSet > 0 && $walkinsAchievementPercent >= $walkinsBenchmark) {
    //         $walkinsIncentive = $walkinsValueSet * ($walkinsWeightage / 100);
    //     }

    //     $results[] = [
    //         'metric_name' => 'No. of Walk-ins',
    //         'target' => $walkinsTarget,
    //         'achieved' => $actualWalkins,
    //         'weightage' => $walkinsWeightage,
    //         'benchmark' => $walkinsBenchmark,
    //         'value_set' => $walkinsValueSet,
    //         'achievement_percent' => round($walkinsAchievementPercent, 2),
    //         'score' => round($walkinsScore, 2),
    //         'incentive_earned' => round($walkinsIncentive, 2),
    //         'incentive_formula' => "{$walkinsValueSet} × ({$walkinsWeightage}/100) = " . round($walkinsIncentive, 2),
    //         'eligible_for_incentive' => $walkinsAchievementPercent >= $walkinsBenchmark
    //     ];

    //     // ========== CALCULATE TOTALS ==========
    //     // Calculate total score with weightage
    //     $totalScore = ($eventsScore * ($eventsWeightage / 100)) +
    //                 ($leadsScore * ($leadsWeightage / 100)) +
    //                 ($walkinsScore * ($walkinsWeightage / 100));
    //     $totalWeightage = $eventsWeightage + $leadsWeightage + $walkinsWeightage;
    //     $overallScore = $totalWeightage > 0 ? ($totalScore / $totalWeightage) * 100 : 0;

    //     // Calculate total incentive
    //     $totalIncentive = $eventsIncentive + $leadsIncentive + $walkinsIncentive;

    //     // Determine incentive eligibility status
    //     $incentiveEligible = ($eventsAchievementPercent >= $eventsBenchmark) ||
    //                         ($leadsAchievementPercent >= $leadsBenchmark) ||
    //                         ($walkinsAchievementPercent >= $walkinsBenchmark);

    //     return [
    //         'overall_score' => round($overallScore, 2),
    //         'total_incentive' => round($totalIncentive, 2),
    //         'incentive_eligible' => $incentiveEligible,
    //         'kpis' => $results,
    //         'summary' => [
    //             'total_kpis' => count($results),
    //             'total_weightage' => $totalWeightage,
    //             'average_score' => round($overallScore, 2),
    //             'actual_events' => $actualEvents,
    //             'actual_leads' => $actualLeads,
    //             'actual_walkins' => $actualWalkins,
    //             'events_target' => $eventsTarget,
    //             'leads_target' => $leadsTarget,
    //             'walkins_target' => $walkinsTarget,
    //             'events_incentive' => round($eventsIncentive, 2),
    //             'leads_incentive' => round($leadsIncentive, 2),
    //             'walkins_incentive' => round($walkinsIncentive, 2),
    //             'incentive_formula' => 'Incentive = (Weightage/100) × Value_Set (if Achievement% ≥ Benchmark%)'
    //         ]
    //     ];
    // }
    
    private function calculateMarketingPerformance($kpis, $staffId, $yearNum, $monthNum)
    {
        $results = [];
        $totalScore = 0;
        $totalWeightage = 0;
 
        // Calculate actual values from database for the selected month
        $startDate = Carbon::create($yearNum, $monthNum, 1)->startOfMonth();
        $endDate = Carbon::create($yearNum, $monthNum, 1)->endOfMonth();
 
        // Get actual number of events created by this staff in the month
        $actualEvents = Marketing::where('created_by', $staffId)
            ->whereBetween('start_date', [$startDate, $endDate])
            ->count();
 
        // Get actual number of leads created by this staff in the month (status != 2,4)
        $actualLeads = Lead::where('created_by', $staffId)
            ->whereNotIn('status', [2, 4]) // Exclude deleted/inactive
            ->whereBetween('created_at', [$startDate, $endDate])
            ->count();
 
        // Get actual number of walk-ins (sub_status == 'Walkin')
        $actualWalkins = Lead::where('created_by', $staffId)
            ->where('sub_status', 'Walkin')
            ->whereNotIn('status', [2, 4])
            ->whereBetween('created_at', [$startDate, $endDate])
            ->count();
 
        // Initialize variables from KPI config
        $eventsTarget = 0;
        $leadsTarget = 0;
        $walkinsTarget = 0;
        $eventsBenchmark = 80;
        $leadsBenchmark = 80;
        $walkinsBenchmark = 80;
        $eventsWeightage = 0;
        $leadsWeightage = 0;
        $walkinsWeightage = 0;
        $eventsValueSet = 0;
        $leadsValueSet = 0;
        $walkinsValueSet = 0;
 
        // Separate static and batch KPIs
        $batchKPIs = [];
        $batchTotalScore = 0;
        $batchTotalWeightage = 0;
        $batchTotalIncentive = 0;
 
        // Extract targets, benchmarks, weightages, and value_set from KPI config
        foreach ($kpis as $kpi) {
            // Check if this is a batch KPI
            if ($kpi->metric_name == 'Batch List' && $kpi->batch_id) {
                $batchKPIs[] = $kpi;
                continue;
            }
 
            // Static KPIs
            if ($kpi->metric_name == 'No. of Events') {
                $eventsTarget = floatval($kpi->target ?? 1);
                $eventsBenchmark = intval($kpi->benchmark ?? 80);
                $eventsWeightage = intval($kpi->weightage ?? 0);
                $eventsValueSet = floatval($kpi->value_set ?? 0);
            }
            if ($kpi->metric_name == 'No. of Leads') {
                $leadsTarget = floatval($kpi->target ?? 1);
                $leadsBenchmark = intval($kpi->benchmark ?? 80);
                $leadsWeightage = intval($kpi->weightage ?? 0);
                $leadsValueSet = floatval($kpi->value_set ?? 0);
            }
            if ($kpi->metric_name == 'No. of Walk-ins') {
                $walkinsTarget = floatval($kpi->target ?? 1);
                $walkinsBenchmark = intval($kpi->benchmark ?? 80);
                $walkinsWeightage = intval($kpi->weightage ?? 0);
                $walkinsValueSet = floatval($kpi->value_set ?? 0);
            }
        }
 
        // ========== EVENTS PERFORMANCE ==========
        $eventsAchievementPercent = $eventsTarget > 0 ? ($actualEvents / $eventsTarget) * 100 : 0;
        $eventsScore = $eventsTarget > 0 ? min(100, ($eventsAchievementPercent / $eventsBenchmark) * 100) : 0;
 
        // Calculate incentive for events based on value_set
        $eventsIncentive = 0;
        if ($eventsValueSet > 0 && $eventsAchievementPercent >= $eventsBenchmark) {
            $eventsIncentive = $eventsValueSet * ($eventsWeightage / 100);
        }
 
        $results[] = [
            'metric_name' => 'No. of Events',
            'target' => $eventsTarget,
            'achieved' => $actualEvents,
            'weightage' => $eventsWeightage,
            'benchmark' => $eventsBenchmark,
            'value_set' => $eventsValueSet,
            'achievement_percent' => round($eventsAchievementPercent, 2),
            'score' => round($eventsScore, 2),
            'incentive_earned' => round($eventsIncentive, 2),
            'incentive_formula' => "{$eventsValueSet} × ({$eventsWeightage}/100) = " . round($eventsIncentive, 2),
            'eligible_for_incentive' => $eventsAchievementPercent >= $eventsBenchmark
        ];
 
        // ========== LEADS PERFORMANCE ==========
        $leadsAchievementPercent = $leadsTarget > 0 ? ($actualLeads / $leadsTarget) * 100 : 0;
        $leadsScore = $leadsTarget > 0 ? min(100, ($leadsAchievementPercent / $leadsBenchmark) * 100) : 0;
 
        // Calculate incentive for leads based on value_set
        $leadsIncentive = 0;
        if ($leadsValueSet > 0 && $leadsAchievementPercent >= $leadsBenchmark) {
            $leadsIncentive = $leadsValueSet * ($leadsWeightage / 100);
        }
 
        $results[] = [
            'metric_name' => 'No. of Leads',
            'target' => $leadsTarget,
            'achieved' => $actualLeads,
            'weightage' => $leadsWeightage,
            'benchmark' => $leadsBenchmark,
            'value_set' => $leadsValueSet,
            'achievement_percent' => round($leadsAchievementPercent, 2),
            'score' => round($leadsScore, 2),
            'incentive_earned' => round($leadsIncentive, 2),
            'incentive_formula' => "{$leadsValueSet} × ({$leadsWeightage}/100) = " . round($leadsIncentive, 2),
            'eligible_for_incentive' => $leadsAchievementPercent >= $leadsBenchmark
        ];
 
        // ========== WALK-INS PERFORMANCE ==========
        $walkinsAchievementPercent = $walkinsTarget > 0 ? ($actualWalkins / $walkinsTarget) * 100 : 0;
        $walkinsScore = $walkinsTarget > 0 ? min(100, ($walkinsAchievementPercent / $walkinsBenchmark) * 100) : 0;
 
        // Calculate incentive for walk-ins based on value_set
        $walkinsIncentive = 0;
        if ($walkinsValueSet > 0 && $walkinsAchievementPercent >= $walkinsBenchmark) {
            $walkinsIncentive = $walkinsValueSet * ($walkinsWeightage / 100);
        }
 
        $results[] = [
            'metric_name' => 'No. of Walk-ins',
            'target' => $walkinsTarget,
            'achieved' => $actualWalkins,
            'weightage' => $walkinsWeightage,
            'benchmark' => $walkinsBenchmark,
            'value_set' => $walkinsValueSet,
            'achievement_percent' => round($walkinsAchievementPercent, 2),
            'score' => round($walkinsScore, 2),
            'incentive_earned' => round($walkinsIncentive, 2),
            'incentive_formula' => "{$walkinsValueSet} × ({$walkinsWeightage}/100) = " . round($walkinsIncentive, 2),
            'eligible_for_incentive' => $walkinsAchievementPercent >= $walkinsBenchmark
        ];
 
        // ========== PROCESS BATCH KPIs ==========
        foreach ($batchKPIs as $batchKpi) {
            $batch = Batch::find($batchKpi->batch_id);
            if (!$batch) continue;
 
            $target = floatval($batchKpi->target ?? 0);
            $weightage = intval($batchKpi->weightage ?? 0);
            $benchmark = intval($batchKpi->benchmark ?? 80);
            $valueSet = floatval($batchKpi->value_set ?? 0);
 
            // ========== CALCULATE ACHIEVED FOR BATCH ==========
            // For Marketing: Get leads created by this staff that converted (status = 5)
            $convertedLeads = Lead::where('created_by', $staffId)
                ->where('status', 5)
                ->whereBetween('created_at', [$startDate, $endDate])
                ->get();
 
            // Get student IDs from these leads
            $studentIds = $convertedLeads->pluck('student_id')->filter()->toArray();
 
            // Count how many of these students are enrolled in this batch
            $achieved = 0;
            if (!empty($studentIds)) {
                $achieved = Training::where('batch_id', $batch->id)
                    ->whereIn('student_id', $studentIds)
                    ->where('status', 'active')
                    ->count();
            }
 
            // Get total enrolled count for display
            $enrolledCount = Training::where('batch_id', $batch->id)
                ->where('status', 'active')
                ->count();
 
            // Calculate achievement percentage
            $achievementPercent = $target > 0 ? ($achieved / $target) * 100 : 0;
            $score = $target > 0 ? min(100, ($achievementPercent / $benchmark) * 100) : 0;
 
            // Calculate incentive
            $incentive = 0;
            if ($valueSet > 0 && $achievementPercent >= $benchmark) {
                if ($weightage > 0) {
                    $incentive = $valueSet * ($weightage / 100);
                } else {
                    $incentive = $valueSet;
                }
            }
 
            $isAchieved = ($target > 0 && $achieved >= $target);
 
            $results[] = [
                'metric_name' => 'Batch List - ' . $batch->batch_name,
                'batch_id' => $batch->id,
                'batch_name' => $batch->batch_name,
                'batch_code' => $batch->batch_code,
                'target' => $target,
                'achieved' => $achieved,
                'total_converted_leads' => $convertedLeads->count(),
                'enrolled_count' => $enrolledCount,
                'capacity' => $batch->capacity ?? 0,
                'weightage' => $weightage,
                'benchmark' => $benchmark,
                'value_set' => $valueSet,
                'achievement_percent' => round($achievementPercent, 2),
                'score' => round($score, 2),
                'is_achieved' => $isAchieved,
                'incentive_earned' => round($incentive, 2),
                'incentive_formula' => $weightage > 0
                    ? "{$valueSet} × ({$weightage}/100) = " . round($incentive, 2)
                    : "{$valueSet} (Full Incentive) = " . round($incentive, 2),
                'eligible_for_incentive' => $achievementPercent >= $benchmark,
                'kpi_target_month_end' => $batch->kpi_target_month_end,
                'has_kpi' => true,
                'is_batch' => true,
            ];
 
            $batchTotalScore += $score * ($weightage / 100);
            $batchTotalWeightage += $weightage;
            $batchTotalIncentive += $incentive;
        }
 
        // ========== CALCULATE TOTALS ==========
        $staticTotalScore = ($eventsScore * ($eventsWeightage / 100)) +
                            ($leadsScore * ($leadsWeightage / 100)) +
                            ($walkinsScore * ($walkinsWeightage / 100));
        $staticTotalWeightage = $eventsWeightage + $leadsWeightage + $walkinsWeightage;
 
        $totalScore = $staticTotalScore + $batchTotalScore;
        $totalWeightage = $staticTotalWeightage + $batchTotalWeightage;
        $overallScore = $totalWeightage > 0 ? ($totalScore / $totalWeightage) * 100 : 0;
 
        // Calculate total incentive
        $totalIncentive = $eventsIncentive + $leadsIncentive + $walkinsIncentive + $batchTotalIncentive;
 
        // Check if any batch is eligible for incentive
        $batchIncentiveEligible = false;
        foreach ($results as $result) {
            if (isset($result['is_batch']) && $result['is_batch'] && $result['eligible_for_incentive']) {
                $batchIncentiveEligible = true;
                break;
            }
        }
 
        // Determine incentive eligibility status
        $incentiveEligible = ($eventsAchievementPercent >= $eventsBenchmark) ||
                            ($leadsAchievementPercent >= $leadsBenchmark) ||
                            ($walkinsAchievementPercent >= $walkinsBenchmark) ||
                            $batchIncentiveEligible;
 
        // Count achieved batches
        $achievedBatches = 0;
        foreach ($results as $result) {
            if (isset($result['is_batch']) && $result['is_batch'] && $result['is_achieved']) {
                $achievedBatches++;
            }
        }
 
        return [
            'overall_score' => round($overallScore, 2),
            'total_incentive' => round($totalIncentive, 2),
            'incentive_eligible' => $incentiveEligible,
            'kpis' => $results,
            'summary' => [
                'total_kpis' => count($results),
                'total_weightage' => $totalWeightage,
                'average_score' => round($overallScore, 2),
                'actual_events' => $actualEvents,
                'actual_leads' => $actualLeads,
                'actual_walkins' => $actualWalkins,
                'events_target' => $eventsTarget,
                'leads_target' => $leadsTarget,
                'walkins_target' => $walkinsTarget,
                'events_incentive' => round($eventsIncentive, 2),
                'leads_incentive' => round($leadsIncentive, 2),
                'walkins_incentive' => round($walkinsIncentive, 2),
                'batch_incentive' => round($batchTotalIncentive, 2),
                'total_batches' => count($batchKPIs),
                'achieved_batches' => $achievedBatches,
                'incentive_formula' => 'Incentive = (Weightage/100) × Value_Set (if Achievement% ≥ Benchmark%) for static KPIs, and (Achieved/Target) × Value_Set for dynamic batch KPIs'
            ]
        ];
    }
    

    /**
     * Sales Department Performance
     * Metrics: No. of Leads, No. of Walk-ins, No. of Conversions, Batch List (Dynamic)
     * Actual values are calculated from database records
     */
    private function calculateSalesPerformance($kpis, $staffId, $yearNum, $monthNum)
    {
        $results = [];
        $totalScore = 0;
        $totalWeightage = 0;

        // Calculate actual values from database for the selected month
        $startDate = Carbon::create($yearNum, $monthNum, 1)->startOfMonth();
        $endDate = Carbon::create($yearNum, $monthNum, 1)->endOfMonth();

        // Get actual number of leads created by this staff in the month
        $actualLeads = Lead::where(function ($q) use ($staffId) {
                $q->where('assign_to', $staffId)
                ->orWhere('created_by', $staffId);
            })
            ->whereNotIn('status', [2, 4])
            ->whereBetween('created_at', [$startDate, $endDate])
            ->count();

        // Get actual number of walk-ins
        $actualWalkins = Lead::where(function ($q) use ($staffId) {
                $q->where('assign_to', $staffId)
                ->orWhere('created_by', $staffId);
            })
            ->where('sub_status', 'Walkin')
            ->whereNotIn('status', [2, 4])
            ->whereBetween('created_at', [$startDate, $endDate])
            ->count();

        // Get actual number of conversions (leads with status 5)
        $actualConversions = Lead::where(function ($q) use ($staffId) {
                $q->where('assign_to', $staffId)
                ->orWhere('created_by', $staffId);
            })
            ->where('status', 5)
            ->whereBetween('created_at', [$startDate, $endDate])
            ->count();

        // Initialize variables from KPI config
        $leadsTarget = 0;
        $walkinsTarget = 0;
        $conversionsTarget = 0;
        $leadsBenchmark = 80;
        $walkinsBenchmark = 80;
        $conversionsBenchmark = 80;
        $leadsWeightage = 0;
        $walkinsWeightage = 0;
        $conversionsWeightage = 0;
        $leadsValueSet = 0;
        $walkinsValueSet = 0;
        $conversionsValueSet = 0;

        // Separate static and batch KPIs
        $batchKPIs = [];
        $batchTotalScore = 0;
        $batchTotalWeightage = 0;
        $batchTotalIncentive = 0;

        foreach ($kpis as $kpi) {
            // Check if this is a batch KPI
            if ($kpi->metric_name == 'Batch List' && $kpi->batch_id) {
                $batchKPIs[] = $kpi;
                continue;
            }

            // Static KPIs
            if ($kpi->metric_name == 'No. of Leads') {
                $leadsTarget = floatval($kpi->target ?? 1);
                $leadsBenchmark = intval($kpi->benchmark ?? 80);
                $leadsWeightage = intval($kpi->weightage ?? 0);
                $leadsValueSet = floatval($kpi->value_set ?? 0);
            }
            if ($kpi->metric_name == 'No. of Walk-ins') {
                $walkinsTarget = floatval($kpi->target ?? 1);
                $walkinsBenchmark = intval($kpi->benchmark ?? 80);
                $walkinsWeightage = intval($kpi->weightage ?? 0);
                $walkinsValueSet = floatval($kpi->value_set ?? 0);
            }
            if ($kpi->metric_name == 'No. of Conversions') {
                $conversionsTarget = floatval($kpi->target ?? 1);
                $conversionsBenchmark = intval($kpi->benchmark ?? 80);
                $conversionsWeightage = intval($kpi->weightage ?? 0);
                $conversionsValueSet = floatval($kpi->value_set ?? 0);
            }
        }

        // ========== LEADS PERFORMANCE ==========
        $leadsAchievementPercent = $leadsTarget > 0 ? ($actualLeads / $leadsTarget) * 100 : 0;
        $leadsScore = $leadsTarget > 0 ? min(100, ($leadsAchievementPercent / $leadsBenchmark) * 100) : 0;

        $leadsIncentive = 0;
        if ($leadsValueSet > 0 && $leadsAchievementPercent >= $leadsBenchmark) {
            $leadsIncentive = $leadsValueSet * ($leadsWeightage / 100);
        }

        $results[] = [
            'metric_name' => 'No. of Leads',
            'target' => $leadsTarget,
            'achieved' => $actualLeads,
            'weightage' => $leadsWeightage,
            'benchmark' => $leadsBenchmark,
            'value_set' => $leadsValueSet,
            'achievement_percent' => round($leadsAchievementPercent, 2),
            'score' => round($leadsScore, 2),
            'incentive_earned' => round($leadsIncentive, 2),
            'incentive_formula' => "{$leadsValueSet} × ({$leadsWeightage}/100) = " . round($leadsIncentive, 2),
            'eligible_for_incentive' => $leadsAchievementPercent >= $leadsBenchmark
        ];

        // ========== WALK-INS PERFORMANCE ==========
        $walkinsAchievementPercent = $walkinsTarget > 0 ? ($actualWalkins / $walkinsTarget) * 100 : 0;
        $walkinsScore = $walkinsTarget > 0 ? min(100, ($walkinsAchievementPercent / $walkinsBenchmark) * 100) : 0;

        $walkinsIncentive = 0;
        if ($walkinsValueSet > 0 && $walkinsAchievementPercent >= $walkinsBenchmark) {
            $walkinsIncentive = $walkinsValueSet * ($walkinsWeightage / 100);
        }

        $results[] = [
            'metric_name' => 'No. of Walk-ins',
            'target' => $walkinsTarget,
            'achieved' => $actualWalkins,
            'weightage' => $walkinsWeightage,
            'benchmark' => $walkinsBenchmark,
            'value_set' => $walkinsValueSet,
            'achievement_percent' => round($walkinsAchievementPercent, 2),
            'score' => round($walkinsScore, 2),
            'incentive_earned' => round($walkinsIncentive, 2),
            'incentive_formula' => "{$walkinsValueSet} × ({$walkinsWeightage}/100) = " . round($walkinsIncentive, 2),
            'eligible_for_incentive' => $walkinsAchievementPercent >= $walkinsBenchmark
        ];

        // ========== CONVERSIONS PERFORMANCE ==========
        $conversionRate = $actualLeads > 0 ? ($actualConversions / $actualLeads) * 100 : 0;
        $conversionsAchievementPercent = $conversionsTarget > 0 ? ($actualConversions / $conversionsTarget) * 100 : 0;
        $conversionsScore = $conversionsTarget > 0 ? min(100, ($conversionsAchievementPercent / $conversionsBenchmark) * 100) : 0;

        $bonusApplied = 0;
        $originalConversionsScore = $conversionsScore;
        if ($actualLeads > 0 && $conversionsTarget > 0) {
            if ($conversionRate >= 30) {
                $bonusApplied = 10;
                $conversionsScore = min(100, $conversionsScore + 10);
            } elseif ($conversionRate >= 20) {
                $bonusApplied = 5;
                $conversionsScore = min(100, $conversionsScore + 5);
            }
        }

        $conversionsIncentive = 0;
        if ($conversionsValueSet > 0 && $conversionsAchievementPercent >= $conversionsBenchmark) {
            $conversionsIncentive = $conversionsValueSet * ($actualConversions / $conversionsTarget);
        }

        $results[] = [
            'metric_name' => 'No. of Conversions',
            'target' => $conversionsTarget,
            'achieved' => $actualConversions,
            'weightage' => $conversionsWeightage,
            'benchmark' => $conversionsBenchmark,
            'value_set' => $conversionsValueSet,
            'achievement_percent' => round($conversionsAchievementPercent, 2),
            'score' => round($conversionsScore, 2),
            'original_score' => round($originalConversionsScore, 2),
            'bonus_applied' => $bonusApplied,
            'conversion_rate' => round($conversionRate, 2),
            'incentive_earned' => round($conversionsIncentive, 2),
            'incentive_formula' => "{$conversionsValueSet} × ({$actualConversions}/{$conversionsTarget}) = " . round($conversionsIncentive, 2),
            'eligible_for_incentive' => $conversionsAchievementPercent >= $conversionsBenchmark
        ];

        // ========== PROCESS BATCH KPIs ==========
        foreach ($batchKPIs as $batchKpi) {
            $batch = Batch::find($batchKpi->batch_id);
            if (!$batch) continue;

            $target = floatval($batchKpi->target ?? 0);
            $weightage = intval($batchKpi->weightage ?? 0);
            $benchmark = intval($batchKpi->benchmark ?? 80);
            $valueSet = floatval($batchKpi->value_set ?? 0);

            // ========== CALCULATE ACHIEVED FOR BATCH ==========
            // Get all converted leads (status = 5) created by this staff
            $convertedLeads = Lead::where(function ($q) use ($staffId) {
                    $q->where('assign_to', $staffId)
                    ->orWhere('created_by', $staffId);
                })
                ->where('status', 5)
                ->whereBetween('created_at', [$startDate, $endDate])
                ->get();

            // Get student IDs from these leads
            $studentIds = $convertedLeads->pluck('student_id')->filter()->toArray();

            // Count how many of these students are enrolled in this batch
            $achieved = 0;
            if (!empty($studentIds)) {
                $achieved = Training::where('batch_id', $batch->id)
                    ->whereIn('student_id', $studentIds)
                    ->where('status', 'active')
                    ->count();
            }

            // Get total enrolled count for display
            $enrolledCount = Training::where('batch_id', $batch->id)
                ->where('status', 'active')
                ->count();

            // Calculate achievement percentage
            $achievementPercent = $target > 0 ? ($achieved / $target) * 100 : 0;
            $score = $target > 0 ? min(100, ($achievementPercent / $benchmark) * 100) : 0;

            // Calculate incentive
            $incentive = 0;
            if ($valueSet > 0 && $achievementPercent >= $benchmark) {
                if ($weightage > 0) {
                    $incentive = $valueSet * ($weightage / 100);
                } else {
                    $incentive = $valueSet;
                }
            }

            $isAchieved = ($target > 0 && $achieved >= $target);

            $results[] = [
                'metric_name' => 'Batch List - ' . $batch->batch_name,
                'batch_id' => $batch->id,
                'batch_name' => $batch->batch_name,
                'batch_code' => $batch->batch_code,
                'target' => $target,
                'achieved' => $achieved,
                'total_converted_leads' => $convertedLeads->count(),
                'enrolled_count' => $enrolledCount,
                'capacity' => $batch->capacity ?? 0,
                'weightage' => $weightage,
                'benchmark' => $benchmark,
                'value_set' => $valueSet,
                'achievement_percent' => round($achievementPercent, 2),
                'score' => round($score, 2),
                'is_achieved' => $isAchieved,
                'incentive_earned' => round($incentive, 2),
                'incentive_formula' => $weightage > 0
                    ? "{$valueSet} × ({$weightage}/100) = " . round($incentive, 2)
                    : "{$valueSet} (Full Incentive) = " . round($incentive, 2),
                'eligible_for_incentive' => $achievementPercent >= $benchmark,
                'kpi_target_month_end' => $batch->kpi_target_month_end,
                'has_kpi' => true,
                'is_batch' => true,
            ];

            $batchTotalScore += $score * ($weightage / 100);
            $batchTotalWeightage += $weightage;
            $batchTotalIncentive += $incentive;
        }

        // ========== CALCULATE TOTALS ==========
        $staticTotalScore = ($leadsScore * ($leadsWeightage / 100)) +
                            ($walkinsScore * ($walkinsWeightage / 100)) +
                            ($conversionsScore * ($conversionsWeightage / 100));
        $staticTotalWeightage = $leadsWeightage + $walkinsWeightage + $conversionsWeightage;

        $totalScore = $staticTotalScore + $batchTotalScore;
        $totalWeightage = $staticTotalWeightage + $batchTotalWeightage;
        $overallScore = $totalWeightage > 0 ? ($totalScore / $totalWeightage) * 100 : 0;

        $totalIncentive = $leadsIncentive + $walkinsIncentive + $conversionsIncentive + $batchTotalIncentive;

        // Check if any batch is eligible for incentive
        $batchIncentiveEligible = false;
        foreach ($results as $result) {
            if (isset($result['is_batch']) && $result['is_batch'] && $result['eligible_for_incentive']) {
                $batchIncentiveEligible = true;
                break;
            }
        }

        $incentiveEligible = ($leadsAchievementPercent >= $leadsBenchmark) ||
                            ($walkinsAchievementPercent >= $walkinsBenchmark) ||
                            ($conversionsAchievementPercent >= $conversionsBenchmark) ||
                            $batchIncentiveEligible;

        // Count achieved batches
        $achievedBatches = 0;
        foreach ($results as $result) {
            if (isset($result['is_batch']) && $result['is_batch'] && $result['is_achieved']) {
                $achievedBatches++;
            }
        }

        return [
            'overall_score' => round($overallScore, 2),
            'total_incentive' => round($totalIncentive, 2),
            'incentive_eligible' => $incentiveEligible,
            'kpis' => $results,
            'summary' => [
                'total_kpis' => count($results),
                'total_weightage' => $totalWeightage,
                'average_score' => round($overallScore, 2),
                'conversion_rate' => round($conversionRate, 2),
                'actual_leads' => $actualLeads,
                'actual_walkins' => $actualWalkins,
                'actual_conversions' => $actualConversions,
                'leads_target' => $leadsTarget,
                'walkins_target' => $walkinsTarget,
                'conversions_target' => $conversionsTarget,
                'leads_incentive' => round($leadsIncentive, 2),
                'walkins_incentive' => round($walkinsIncentive, 2),
                'conversions_incentive' => round($conversionsIncentive, 2),
                'batch_incentive' => round($batchTotalIncentive, 2),
                'total_batches' => count($batchKPIs),
                'achieved_batches' => $achievedBatches,
                'incentive_formula' => 'Incentive = (Weightage/100) × Value_Set (if Achievement% ≥ Benchmark%) for static KPIs, and (Achieved/Target) × Value_Set for dynamic batch KPIs'
            ]
        ];
    }

    /**
     * CRE Department Performance
     * Metrics: Overall Attendance Percentage, Collection Value
     * Actual values are calculated from database records
    */
    private function calculateCREPerformance($kpis, $staffId, $yearNum, $monthNum)
    {
        $results = [];
        $totalScore = 0;
        $totalWeightage = 0;

        // Calculate actual values from database for the selected month
        $startDate = Carbon::create($yearNum, $monthNum, 1)->startOfMonth();
        $endDate = Carbon::create($yearNum, $monthNum, 1)->endOfMonth();
        $staff = Staff::find($staffId);
        $branchId = $staff->branch_ids ?? null;
        // ========== OVERALL ATTENDANCE PERCENTAGE ==========
        // Get all students in batches where this staff is the CRE (trainer/staff)
        // Get students under this staff's supervision
        $students = Student::where('branch_id', $branchId)
        ->where('status', 0) // 0 = active
        ->get();

        $totalAttendancePercentage = 0;
        $studentCount = 0;

        foreach ($students as $student) {
            // Get attendance for the student for the selected month
            $totalDays = StudentAttendance::where('student_id', $student->id)
                ->whereBetween('date', [$startDate, $endDate])
                ->count();

            $presentDays = StudentAttendance::where('student_id', $student->id)
                ->where('attendance', 'present')
                ->whereBetween('date', [$startDate, $endDate])
                ->count();

            if ($totalDays > 0) {
                $attendancePercentage = ($presentDays / $totalDays) * 100;
                $totalAttendancePercentage += $attendancePercentage;
                $studentCount++;
            }
        }

        // Calculate overall attendance percentage
        $actualAttendancePercentage = $studentCount > 0 ? $totalAttendancePercentage / $studentCount : 0;

        // ========== COLLECTION VALUE ==========
        // Get total collection from fee management for the month
        $actualCollectionValue = FeeManagement::whereBetween('paid_date', [$startDate, $endDate])
            ->where('installment_status', 'paid')
            ->sum('paid_amount');

        // Initialize variables from KPI config
        $attendanceTarget = 0;
        $collectionTarget = 0;
        $attendanceBenchmark = 80;
        $collectionBenchmark = 80;
        $attendanceWeightage = 0;
        $collectionWeightage = 0;
        $attendanceValueSet = 0;
        $collectionValueSet = 0;

        // Extract targets, benchmarks, weightages, and value_set from KPI config
        foreach ($kpis as $kpi) {
            if ($kpi->metric_name == 'Overall Attendance Percentage') {
                $attendanceTarget = floatval($kpi->target ?? 1);
                $attendanceBenchmark = intval($kpi->benchmark ?? 80);
                $attendanceWeightage = intval($kpi->weightage ?? 0);
                $attendanceValueSet = floatval($kpi->value_set ?? 0);
            }
            if ($kpi->metric_name == 'Collection Value (INR)') {
                $collectionTarget = floatval($kpi->target ?? 1);
                $collectionBenchmark = intval($kpi->benchmark ?? 80);
                $collectionWeightage = intval($kpi->weightage ?? 0);
                $collectionValueSet = floatval($kpi->value_set ?? 0);
            }
        }

        // ========== ATTENDANCE PERFORMANCE ==========
        // For attendance, compare actual percentage against target
        $attendanceAchievementPercent = $attendanceTarget > 0 ? ($actualAttendancePercentage / $attendanceTarget) * 100 : 0;
        $attendanceScore = $attendanceTarget > 0 ? min(100, ($attendanceAchievementPercent / $attendanceBenchmark) * 100) : 0;

        // Calculate incentive for attendance based on value_set
        $attendanceIncentive = 0;
        if ($attendanceValueSet > 0 && $attendanceAchievementPercent >= $attendanceBenchmark) {
            $attendanceIncentive = $attendanceValueSet * ($attendanceWeightage / 100);
        }

        $results[] = [
            'metric_name' => 'Overall Attendance Percentage',
            'target' => "{$attendanceTarget}%",
            'achieved' => round($actualAttendancePercentage, 2) . "%",
            'target_numeric' => $attendanceTarget,
            'achieved_numeric' => round($actualAttendancePercentage, 2),
            'weightage' => $attendanceWeightage,
            'benchmark' => $attendanceBenchmark,
            'value_set' => $attendanceValueSet,
            'achievement_percent' => round($attendanceAchievementPercent, 2),
            'score' => round($attendanceScore, 2),
            'incentive_earned' => round($attendanceIncentive, 2),
            'incentive_formula' => "{$attendanceValueSet} × ({$attendanceWeightage}/100) = " . round($attendanceIncentive, 2),
            'eligible_for_incentive' => $attendanceAchievementPercent >= $attendanceBenchmark,
            'student_count' => $studentCount,
            'total_students' => $students->count()
        ];

        // ========== COLLECTION VALUE PERFORMANCE ==========
        $collectionAchievementPercent = $collectionTarget > 0 ? ($actualCollectionValue / $collectionTarget) * 100 : 0;
        $collectionScore = $collectionTarget > 0 ? min(100, ($collectionAchievementPercent / $collectionBenchmark) * 100) : 0;

        // Calculate incentive for collection based on value_set
        $collectionIncentive = 0;
        if ($collectionValueSet > 0 && $collectionAchievementPercent >= $collectionBenchmark) {
            $collectionIncentive = $collectionValueSet * ($actualCollectionValue / $collectionTarget);
        }

        $results[] = [
            'metric_name' => 'Collection Value',
            'target' => "₹" . number_format($collectionTarget),
            'achieved' => "₹" . number_format($actualCollectionValue),
            'target_numeric' => $collectionTarget,
            'achieved_numeric' => $actualCollectionValue,
            'weightage' => $collectionWeightage,
            'benchmark' => $collectionBenchmark,
            'value_set' => $collectionValueSet,
            'achievement_percent' => round($collectionAchievementPercent, 2),
            'score' => round($collectionScore, 2),
            'incentive_earned' => round($collectionIncentive, 2),
            'incentive_formula' => "{$collectionValueSet} × ({$actualCollectionValue}/{$collectionTarget}) = " . round($collectionIncentive, 2),
            'eligible_for_incentive' => $collectionAchievementPercent >= $collectionBenchmark
        ];

        // ========== CALCULATE TOTALS ==========
        // Calculate total score with weightage
        $totalScore = ($attendanceScore * ($attendanceWeightage / 100)) +
                    ($collectionScore * ($collectionWeightage / 100));
        $totalWeightage = $attendanceWeightage + $collectionWeightage;
        $overallScore = $totalWeightage > 0 ? ($totalScore / $totalWeightage) * 100 : 0;

        // Calculate total incentive
        $totalIncentive = $attendanceIncentive + $collectionIncentive;

        // Determine incentive eligibility status
        $incentiveEligible = ($attendanceAchievementPercent >= $attendanceBenchmark) ||
                            ($collectionAchievementPercent >= $collectionBenchmark);

        return [
            'overall_score' => round($overallScore, 2),
            'total_incentive' => round($totalIncentive, 2),
            'incentive_eligible' => $incentiveEligible,
            'kpis' => $results,
            'summary' => [
                'total_kpis' => count($results),
                'total_weightage' => $totalWeightage,
                'average_score' => round($overallScore, 2),
                'actual_attendance_percentage' => round($actualAttendancePercentage, 2),
                'actual_collection_value' => $actualCollectionValue,
                'attendance_target' => $attendanceTarget,
                'collection_target' => $collectionTarget,
                'attendance_incentive' => round($attendanceIncentive, 2),
                'collection_incentive' => round($collectionIncentive, 2),
                'students_count' => $studentCount,
                'total_students_under_cre' => $students->count(),
                'incentive_formula' => 'Attendance: (Weightage/100) × Value_Set (if Achievement% ≥ Benchmark%), Collection: (Actual/Target) × Value_Set'
            ]
        ];
    }

    /**
     * Trainer Department Performance
     * Metrics: Student Rating, Active Student Count, No. of Batches, Overall Attendance, Extended Batches
     * Actual values are calculated from database records
    */
    private function calculateTrainerPerformance($kpis, $staffId, $yearNum, $monthNum)
    {
        $results = [];
        $totalScore = 0;
        $totalWeightage = 0;

        // Calculate actual values from database for the selected month
        $startDate = Carbon::create($yearNum, $monthNum, 1)->startOfMonth();
        $endDate = Carbon::create($yearNum, $monthNum, 1)->endOfMonth();

        // Get the staff member (trainer)
        $staff = Staff::find($staffId);
        $branchId = $staff->branch_ids ?? null;

        // ========== NO. OF BATCHES ==========
        // Count batches assigned to this trainer for the month
        $actualBatches = Batch::where('trainer_id', $staffId)
            ->where(function($query) use ($startDate, $endDate) {
                $query->whereBetween('start_date', [$startDate, $endDate])
                    ->orWhereBetween('end_date', [$startDate, $endDate]);
            })
            ->count();

        // ========== ACTIVE STUDENT COUNT ==========
        // Count active students in batches assigned to this trainer
        // Condition: batch start date and end date - if end date passed, batch is not active
        $activeStudents = 0;
        $currentDate = Carbon::now();

        $batches = Batch::where('trainer_id', $staffId)->get();

        foreach ($batches as $batch) {
            // Check if batch is currently active (end_date not passed)
            $isBatchActive = true;
            if ($batch->end_date && Carbon::parse($batch->end_date)->lt($currentDate)) {
                $isBatchActive = false; // Batch end date has passed, not active
            }

            if ($isBatchActive) {
                // Count students with active training in this batch
                $batchStudents = Training::where('batch_id', $batch->id)
                    ->where('status', 'active')
                    ->count();
                $activeStudents += $batchStudents;
            }
        }

        // ========== STUDENT RATING ==========
        // Get average student rating from feedback for this trainer's classes
        $averageRating = StudentFeedback::where('staff_id', $staffId)
            ->whereBetween('created_at', [$startDate, $endDate])
            ->avg('rating') ?? 0;

        // ========== OVERALL ATTENDANCE ==========
        // Get attendance percentage for students in this trainer's batches
        $totalAttendancePercentage = 0;
        $studentCount = 0;

        $students = Student::whereHas('trainings', function($query) use ($staffId) {
            $query->whereHas('batch', function($q) use ($staffId) {
                $q->where('trainer_id', $staffId);
            });
        })->get();

        foreach ($students as $student) {
            $totalDays = StudentAttendance::where('student_id', $student->id)
                ->whereBetween('date', [$startDate, $endDate])
                ->count();

            $presentDays = StudentAttendance::where('student_id', $student->id)
                ->where('attendance', 'present')
                ->whereBetween('date', [$startDate, $endDate])
                ->count();

            if ($totalDays > 0) {
                $attendancePercentage = ($presentDays / $totalDays) * 100;
                $totalAttendancePercentage += $attendancePercentage;
                $studentCount++;
            }
        }

        $actualAttendancePercentage = $studentCount > 0 ? $totalAttendancePercentage / $studentCount : 0;

        // ========== EXTENDED BATCHES ==========
        // Count unique extended batches for this trainer (group by batch_id)
        // Opposite logic: more extensions = worse performance
        // Target 0 means no extensions allowed, if trainer has extensions, they fail
        $actualExtendedBatches = ExtendedBatch::where('staff_id', $staffId)
            ->whereBetween('date', [$startDate, $endDate])
            ->distinct('batch_id')  // Group by batch_id to count unique batches
            ->count('batch_id');

        // Initialize variables from KPI config
        $batchesTarget = 0;
        $activeStudentsTarget = 0;
        $ratingTarget = 0;
        $attendanceTarget = 0;
        $extendedBatchesTarget = 0;

        $batchesBenchmark = 0;
        $activeStudentsBenchmark = 0;
        $ratingBenchmark = 0;
        $attendanceBenchmark = 0;
        $extendedBatchesBenchmark = 0;

        $batchesWeightage = 0;
        $activeStudentsWeightage = 0;
        $ratingWeightage = 0;
        $attendanceWeightage = 0;
        $extendedBatchesWeightage = 0;

        $batchesValueSet = 0;
        $activeStudentsValueSet = 0;
        $ratingValueSet = 0;
        $attendanceValueSet = 0;
        $extendedBatchesValueSet = 0;

        // Extract targets, benchmarks, weightages, and value_set from KPI config
        foreach ($kpis as $kpi) {
            if ($kpi->metric_name == 'No. of Batches') {
                $batchesTarget = floatval($kpi->target ?? 0);
                $batchesBenchmark = intval($kpi->benchmark ?? 0);
                $batchesWeightage = intval($kpi->weightage ?? 0);
                $batchesValueSet = floatval($kpi->value_set ?? 0);
            }
            if ($kpi->metric_name == 'Active Student Count') {
                $activeStudentsTarget = floatval($kpi->target ?? 1);
                $activeStudentsBenchmark = intval($kpi->benchmark ?? 0);
                $activeStudentsWeightage = intval($kpi->weightage ?? 0);
                $activeStudentsValueSet = floatval($kpi->value_set ?? 0);
            }
            if ($kpi->metric_name == 'Student Rating') {
                $ratingTarget = floatval($kpi->target ?? 0);
                $ratingBenchmark = intval($kpi->benchmark ?? 0);
                $ratingWeightage = intval($kpi->weightage ?? 0);
                $ratingValueSet = floatval($kpi->value_set ?? 0);
            }
            if ($kpi->metric_name == 'Overall Attendance') {
                $attendanceTarget = floatval($kpi->target ?? 1);
                $attendanceBenchmark = intval($kpi->benchmark ?? 0);
                $attendanceWeightage = intval($kpi->weightage ?? 0);
                $attendanceValueSet = floatval($kpi->value_set ?? 0);
            }
            if ($kpi->metric_name == 'Extended Batches') {
                $extendedBatchesTarget = floatval($kpi->target ?? 0);
                $extendedBatchesBenchmark = intval($kpi->benchmark ?? 0);
                $extendedBatchesWeightage = intval($kpi->weightage ?? 0);
                $extendedBatchesValueSet = floatval($kpi->value_set ?? 0);
            }
        }

        // ========== NO. OF BATCHES PERFORMANCE ==========
        $batchesAchievementPercent = $batchesTarget > 0 ? ($actualBatches / $batchesTarget) * 100 : 0;
        $batchesScore = $batchesTarget > 0 ? min(100, ($batchesAchievementPercent / $batchesBenchmark) * 100) : 0;

        $batchesIncentive = 0;
        if ($batchesValueSet > 0 && $batchesAchievementPercent >= $batchesBenchmark) {
            $batchesIncentive = $batchesValueSet * ($batchesWeightage / 100);
        }

        $results[] = [
            'metric_name' => 'No. of Batches',
            'target' => $batchesTarget,
            'achieved' => $actualBatches,
            'weightage' => $batchesWeightage,
            'benchmark' => $batchesBenchmark,
            'value_set' => $batchesValueSet,
            'achievement_percent' => round($batchesAchievementPercent, 2),
            'score' => round($batchesScore, 2),
            'incentive_earned' => round($batchesIncentive, 2),
            'incentive_formula' => "{$batchesValueSet} × ({$batchesWeightage}/100) = " . round($batchesIncentive, 2),
            'eligible_for_incentive' => $batchesAchievementPercent >= $batchesBenchmark
        ];

        // ========== ACTIVE STUDENT COUNT PERFORMANCE ==========
        $activeStudentsAchievementPercent = $activeStudentsTarget > 0 ? ($activeStudents / $activeStudentsTarget) * 100 : 0;
        $activeStudentsScore = $activeStudentsTarget > 0 ? min(100, ($activeStudentsAchievementPercent / $activeStudentsBenchmark) * 100) : 0;

        $activeStudentsIncentive = 0;
        if ($activeStudentsValueSet > 0 && $activeStudentsAchievementPercent >= $activeStudentsBenchmark) {
            $activeStudentsIncentive = $activeStudentsValueSet * ($activeStudentsWeightage / 100);
        }

        $results[] = [
            'metric_name' => 'Active Student Count',
            'target' => $activeStudentsTarget,
            'achieved' => $activeStudents,
            'weightage' => $activeStudentsWeightage,
            'benchmark' => $activeStudentsBenchmark,
            'value_set' => $activeStudentsValueSet,
            'achievement_percent' => round($activeStudentsAchievementPercent, 2),
            'score' => round($activeStudentsScore, 2),
            'incentive_earned' => round($activeStudentsIncentive, 2),
            'incentive_formula' => "{$activeStudentsValueSet} × ({$activeStudentsWeightage}/100) = " . round($activeStudentsIncentive, 2),
            'eligible_for_incentive' => $activeStudentsAchievementPercent >= $activeStudentsBenchmark
        ];

        // ========== STUDENT RATING PERFORMANCE ==========
        $ratingAchievementPercent = ($averageRating / 5) * 100;
        $ratingScore = min(100, ($ratingAchievementPercent / $ratingBenchmark) * 100);

        $ratingIncentive = 0;
        if ($ratingValueSet > 0 && $ratingAchievementPercent >= $ratingBenchmark) {
            $ratingIncentive = $ratingValueSet * ($ratingWeightage / 100);
        }

        $results[] = [
            'metric_name' => 'Student Rating',
            'target' => "{$ratingTarget}/5",
            'achieved' => round($averageRating, 2) . "/5",
            'target_numeric' => $ratingTarget,
            'achieved_numeric' => round($averageRating, 2),
            'weightage' => $ratingWeightage,
            'benchmark' => $ratingBenchmark,
            'value_set' => $ratingValueSet,
            'achievement_percent' => round($ratingAchievementPercent, 2),
            'score' => round($ratingScore, 2),
            'incentive_earned' => round($ratingIncentive, 2),
            'incentive_formula' => "{$ratingValueSet} × ({$ratingWeightage}/100) = " . round($ratingIncentive, 2),
            'eligible_for_incentive' => $ratingAchievementPercent >= $ratingBenchmark
        ];

        // ========== OVERALL ATTENDANCE PERFORMANCE ==========
        $attendanceAchievementPercent = $attendanceTarget > 0 ? ($actualAttendancePercentage / $attendanceTarget) * 100 : 0;
        $attendanceScore = $attendanceTarget > 0 ? min(100, ($attendanceAchievementPercent / $attendanceBenchmark) * 100) : 0;

        $attendanceIncentive = 0;
        if ($attendanceValueSet > 0 && $attendanceAchievementPercent >= $attendanceBenchmark) {
            $attendanceIncentive = $attendanceValueSet * ($attendanceWeightage / 100);
        }

        $results[] = [
            'metric_name' => 'Overall Attendance',
            'target' => "{$attendanceTarget}%",
            'achieved' => round($actualAttendancePercentage, 2) . "%",
            'target_numeric' => $attendanceTarget,
            'achieved_numeric' => round($actualAttendancePercentage, 2),
            'weightage' => $attendanceWeightage,
            'benchmark' => $attendanceBenchmark,
            'value_set' => $attendanceValueSet,
            'achievement_percent' => round($attendanceAchievementPercent, 2),
            'score' => round($attendanceScore, 2),
            'incentive_earned' => round($attendanceIncentive, 2),
            'incentive_formula' => "{$attendanceValueSet} × ({$attendanceWeightage}/100) = " . round($attendanceIncentive, 2),
            'eligible_for_incentive' => $attendanceAchievementPercent >= $attendanceBenchmark
        ];

        // ========== EXTENDED BATCHES PERFORMANCE ==========
        // Opposite logic: target 0 means no extensions allowed
        // If actual > target, achievement is 0%
        $extendedBatchesAchievementPercent = 0;
        if ($extendedBatchesTarget == 0) {
            // Target 0 means should have NO extensions
            $extendedBatchesAchievementPercent = $actualExtendedBatches == 0 ? 100 : 0;
        } else {
            $extendedBatchesAchievementPercent = ($extendedBatchesTarget - $actualExtendedBatches) / $extendedBatchesTarget * 100;
            $extendedBatchesAchievementPercent = max(0, $extendedBatchesAchievementPercent);
        }

        $extendedBatchesScore = $extendedBatchesTarget > 0 ? min(100, ($extendedBatchesAchievementPercent / $extendedBatchesBenchmark) * 100) :
                                ($actualExtendedBatches == 0 ? 100 : 0);

        // Calculate incentive for extended batches
        // For target 0, full incentive if actual = 0, otherwise 0
        $extendedBatchesIncentive = 0;
        if ($extendedBatchesValueSet > 0) {
            if ($extendedBatchesTarget == 0) {
                // Target 0: Full incentive only if NO extended batches
                $extendedBatchesIncentive = ($actualExtendedBatches == 0) ? $extendedBatchesValueSet : 0;
            } else {
                // Normal calculation with weightage
                if ($extendedBatchesAchievementPercent >= $extendedBatchesBenchmark) {
                    $extendedBatchesIncentive = $extendedBatchesValueSet * ($extendedBatchesWeightage / 100);
                }
            }
        }

        $results[] = [
            'metric_name' => 'Extended Batches',
            'target' => $extendedBatchesTarget == 0 ? '0 (No Extensions)' : $extendedBatchesTarget,
            'achieved' => $actualExtendedBatches,
            'weightage' => $extendedBatchesWeightage,
            'benchmark' => $extendedBatchesBenchmark,
            'value_set' => $extendedBatchesValueSet,
            'achievement_percent' => round($extendedBatchesAchievementPercent, 2),
            'score' => round($extendedBatchesScore, 2),
            'incentive_earned' => round($extendedBatchesIncentive, 2),
            'incentive_formula' => $extendedBatchesTarget == 0
                ? ($actualExtendedBatches == 0 ? "{$extendedBatchesValueSet} (Full Incentive - No Extensions)" : "0 (Has Extensions, Target is 0)")
                : "{$extendedBatchesValueSet} × ({$extendedBatchesWeightage}/100) = " . round($extendedBatchesIncentive, 2),
            'eligible_for_incentive' => $extendedBatchesAchievementPercent >= $extendedBatchesBenchmark
        ];

        // ========== CALCULATE TOTALS ==========
        $totalScore = ($batchesScore * ($batchesWeightage / 100)) +
                    ($activeStudentsScore * ($activeStudentsWeightage / 100)) +
                    ($ratingScore * ($ratingWeightage / 100)) +
                    ($attendanceScore * ($attendanceWeightage / 100)) +
                    ($extendedBatchesScore * ($extendedBatchesWeightage / 100));

        $totalWeightage = $batchesWeightage + $activeStudentsWeightage + $ratingWeightage + $attendanceWeightage + $extendedBatchesWeightage;
        $overallScore = $totalWeightage > 0 ? ($totalScore / $totalWeightage) * 100 : 0;

        $totalIncentive = $batchesIncentive + $activeStudentsIncentive + $ratingIncentive + $attendanceIncentive + $extendedBatchesIncentive;

        $incentiveEligible = ($batchesAchievementPercent >= $batchesBenchmark) ||
                            ($activeStudentsAchievementPercent >= $activeStudentsBenchmark) ||
                            ($ratingAchievementPercent >= $ratingBenchmark) ||
                            ($attendanceAchievementPercent >= $attendanceBenchmark) ||
                            ($extendedBatchesAchievementPercent >= $extendedBatchesBenchmark);

        return [
            'overall_score' => round($overallScore, 2),
            'total_incentive' => round($totalIncentive, 2),
            'incentive_eligible' => $incentiveEligible,
            'kpis' => $results,
            'summary' => [
                'total_kpis' => count($results),
                'total_weightage' => $totalWeightage,
                'average_score' => round($overallScore, 2),
                'actual_batches' => $actualBatches,
                'actual_active_students' => $activeStudents,
                'actual_rating' => round($averageRating, 2),
                'actual_attendance' => round($actualAttendancePercentage, 2),
                'actual_extended_batches' => $actualExtendedBatches,
                'batches_target' => $batchesTarget,
                'active_students_target' => $activeStudentsTarget,
                'rating_target' => $ratingTarget,
                'attendance_target' => $attendanceTarget,
                'extended_batches_target' => $extendedBatchesTarget,
                'batches_incentive' => round($batchesIncentive, 2),
                'active_students_incentive' => round($activeStudentsIncentive, 2),
                'rating_incentive' => round($ratingIncentive, 2),
                'attendance_incentive' => round($attendanceIncentive, 2),
                'extended_batches_incentive' => round($extendedBatchesIncentive, 2)
            ]
        ];
    }


    /**
     * HR Department Performance
     * Metrics: Overall Staff Score (Average of all department performances)
     * Actual values are calculated from all department scores
     */
    private function calculateHRPerformance($kpis, $staffId, $yearNum, $monthNum)
    {
        $results = [];
        $totalScore = 0;
        $totalWeightage = 0;

        // Calculate actual values from database for the selected month
        $startDate = Carbon::create($yearNum, $monthNum, 1)->startOfMonth();
        $endDate = Carbon::create($yearNum, $monthNum, 1)->endOfMonth();

        // Get the staff member (HR)
        $staff = Staff::find($staffId);
        $branchId = $staff->branch_ids ?? null;

        // ========== OVERALL STAFF SCORE ==========
        // Calculate average performance score of ALL departments in the branch for the month
        $departmentScores = [];

        // Get all staff members by department
        $departments = [
            DepartmentKPIConfig::DEPARTMENT_MARKETING => 'Marketing',
            DepartmentKPIConfig::DEPARTMENT_SALES => 'Sales',
            DepartmentKPIConfig::DEPARTMENT_CRE => 'CRE',
            DepartmentKPIConfig::DEPARTMENT_TRAINER => 'Trainer',
            DepartmentKPIConfig::DEPARTMENT_PLACEMENT => 'Placement'
        ];

        foreach ($departments as $deptId => $deptName) {
            // Get department head/staff for this department
            $deptStaff = Staff::where('branch_ids', $branchId)
                ->whereHas('departments', function($q) use ($deptId) {
                    $q->where('department_id', $deptId);
                })
                ->first();

            if ($deptStaff) {
                // Get KPIs for this department staff for the selected month
                $deptKpis = StaffKPI::where('staff_id', $deptStaff->id)
                    ->where('month', $monthNum)
                    ->where('year', $yearNum)
                    ->get();

                if ($deptKpis->isNotEmpty()) {
                    // Calculate department score using the respective department calculation
                    $deptPerformance = $this->calculateDepartmentPerformance($deptId, $deptKpis, $deptStaff->id, $yearNum, $monthNum);
                    $departmentScores[] = [
                        'department' => $deptName,
                        'score' => $deptPerformance['overall_score'],
                        'staff_id' => $deptStaff->id,
                        'staff_name' => $deptStaff->staff_name
                    ];
                }
            }
        }

        // Calculate overall average department score
        $actualStaffScore = !empty($departmentScores) ? array_sum(array_column($departmentScores, 'score')) / count($departmentScores) : 0;

        // Initialize variables from KPI config
        $staffScoreTarget = 0;
        $staffScoreBenchmark = 80;
        $staffScoreWeightage = 0;
        $staffScoreValueSet = 0;

        // Extract targets, benchmarks, weightages, and value_set from KPI config
        foreach ($kpis as $kpi) {
            if ($kpi->metric_name == 'Overall Staff Score') {
                $staffScoreTarget = floatval($kpi->target ?? 1);
                $staffScoreBenchmark = intval($kpi->benchmark ?? 80);
                $staffScoreWeightage = intval($kpi->weightage ?? 0);
                $staffScoreValueSet = floatval($kpi->value_set ?? 0);
            }
        }

        // ========== OVERALL STAFF SCORE PERFORMANCE ==========
        $staffScoreAchievementPercent = $staffScoreTarget > 0 ? ($actualStaffScore / $staffScoreTarget) * 100 : 0;
        $staffScoreScore = $staffScoreTarget > 0 ? min(100, ($staffScoreAchievementPercent / $staffScoreBenchmark) * 100) : 0;

        // Calculate incentive for staff score based on value_set
        $staffScoreIncentive = 0;
        if ($staffScoreValueSet > 0 && $staffScoreAchievementPercent >= $staffScoreBenchmark) {
            if ($staffScoreWeightage > 0) {
                $staffScoreIncentive = $staffScoreValueSet * ($staffScoreWeightage / 100);
            } else {
                $staffScoreIncentive = $staffScoreValueSet;
            }
        }

        $results[] = [
            'metric_name' => 'Overall Staff Score',
            'target' => "{$staffScoreTarget}%",
            'achieved' => round($actualStaffScore, 2) . "%",
            'target_numeric' => $staffScoreTarget,
            'achieved_numeric' => round($actualStaffScore, 2),
            'weightage' => $staffScoreWeightage,
            'benchmark' => $staffScoreBenchmark,
            'value_set' => $staffScoreValueSet,
            'achievement_percent' => round($staffScoreAchievementPercent, 2),
            'score' => round($staffScoreScore, 2),
            'incentive_earned' => round($staffScoreIncentive, 2),
            'incentive_formula' => $staffScoreWeightage > 0
                ? "{$staffScoreValueSet} × ({$staffScoreWeightage}/100) = " . round($staffScoreIncentive, 2)
                : "{$staffScoreValueSet} (Full Incentive) = " . round($staffScoreIncentive, 2),
            'eligible_for_incentive' => $staffScoreAchievementPercent >= $staffScoreBenchmark,
            'department_scores' => $departmentScores,
            'departments_count' => count($departmentScores)
        ];

        // ========== CALCULATE TOTALS ==========
        $totalScore = $staffScoreScore * ($staffScoreWeightage / 100);
        $totalWeightage = $staffScoreWeightage;
        $overallScore = $totalWeightage > 0 ? ($totalScore / $totalWeightage) * 100 : 0;

        $totalIncentive = $staffScoreIncentive;

        $incentiveEligible = $staffScoreAchievementPercent >= $staffScoreBenchmark;

        return [
            'overall_score' => round($overallScore, 2),
            'total_incentive' => round($totalIncentive, 2),
            'incentive_eligible' => $incentiveEligible,
            'kpis' => $results,
            'summary' => [
                'total_kpis' => count($results),
                'total_weightage' => $totalWeightage,
                'average_score' => round($overallScore, 2),
                'actual_staff_score' => round($actualStaffScore, 2),
                'staff_score_target' => $staffScoreTarget,
                'staff_score_benchmark' => $staffScoreBenchmark,
                'staff_score_incentive' => round($staffScoreIncentive, 2),
                'departments_count' => count($departmentScores),
                'department_breakdown' => $departmentScores,
                'incentive_formula' => 'Incentive = Value_Set × (Weightage/100) if Achievement% ≥ Benchmark%, else 0'
            ]
        ];
    }


   /**
     * Placement Department Performance
     * Metrics: No. of Interviews, No. of Placed Students
     * Incentive is calculated based on Benchmark and Value_Set
     */
    private function calculatePlacementPerformance($kpis, $staffId, $yearNum, $monthNum)
    {
        $results = [];
        $totalScore = 0;
        $totalWeightage = 0;

        // Calculate actual values from database for the selected month
        $startDate = Carbon::create($yearNum, $monthNum, 1)->startOfMonth();
        $endDate = Carbon::create($yearNum, $monthNum, 1)->endOfMonth();

        // Get actual number of interviews conducted by this staff in the month
        $actualInterviews = ScheduleInterview::where('created_by', $staffId)
            ->whereBetween('created_at', [$startDate, $endDate])
            ->count();

        // Get actual number of placed students by this staff in the month
        $actualPlacedStudents = PlacedStudent::where('created_by', $staffId)
            ->whereBetween('created_at', [$startDate, $endDate])
            ->count();

        $interviewsTarget = 0;
        $placedTarget = 0;
        $interviewsBenchmark = 80;
        $placedBenchmark = 80;
        $interviewsWeightage = 0;
        $placedWeightage = 0;
        $interviewsValueSet = 0;
        $placedValueSet = 0;

        // Extract targets, benchmarks, weightages, and value_set from KPI config
        foreach ($kpis as $kpi) {
            if ($kpi->metric_name == 'No. of Interviews') {
                $interviewsTarget = floatval($kpi->target ?? 1);
                $interviewsBenchmark = intval($kpi->benchmark ?? 80);
                $interviewsWeightage = intval($kpi->weightage ?? 0);
                $interviewsValueSet = floatval($kpi->value_set ?? 0);
            }
            if ($kpi->metric_name == 'No. of Placed Students') {
                $placedTarget = floatval($kpi->target ?? 1);
                $placedBenchmark = intval($kpi->benchmark ?? 80);
                $placedWeightage = intval($kpi->weightage ?? 0);
                $placedValueSet = floatval($kpi->value_set ?? 0);
            }
        }

        // ========== INTERVIEWS PERFORMANCE ==========
        $interviewsAchievementPercent = $interviewsTarget > 0 ? ($actualInterviews / $interviewsTarget) * 100 : 0;
        $interviewsScore = $interviewsTarget > 0 ? min(100, ($interviewsAchievementPercent / $interviewsBenchmark) * 100) : 0;

        // Calculate incentive for interviews based on value_set
        $interviewsIncentive = 0;
        if ($interviewsValueSet > 0 && $interviewsAchievementPercent >= $interviewsBenchmark) {
            // Check if weightage is greater than 0 to avoid division by zero
            if ($interviewsWeightage > 0) {
                $interviewsIncentive = $interviewsValueSet * ($interviewsWeightage / 100);
            } else {
                $interviewsIncentive = $interviewsValueSet;
            }
        }

        $results[] = [
            'metric_name' => 'No. of Interviews',
            'target' => $interviewsTarget,
            'achieved' => $actualInterviews,
            'weightage' => $interviewsWeightage,
            'benchmark' => $interviewsBenchmark,
            'value_set' => $interviewsValueSet,
            'achievement_percent' => round($interviewsAchievementPercent, 2),
            'score' => round($interviewsScore, 2),
            'incentive_earned' => round($interviewsIncentive, 2),
            'incentive_formula' => "{$interviewsValueSet} × ({$interviewsWeightage}/{100}) = " . round($interviewsIncentive, 2),
            'eligible_for_incentive' => $interviewsAchievementPercent >= $interviewsBenchmark
        ];

        // ========== PLACED STUDENTS PERFORMANCE ==========
        $placementRate = $actualInterviews > 0 ? ($actualPlacedStudents / $actualInterviews) * 100 : 0;
        $placedAchievementPercent = $placedTarget > 0 ? ($actualPlacedStudents / $placedTarget) * 100 : 0;
        $placedScore = $placedTarget > 0 ? min(100, ($placedAchievementPercent / $placedBenchmark) * 100) : 0;

        // Placement rate bonus (only for score calculation, not incentive)
        $bonusApplied = 0;
        $originalPlacedScore = $placedScore;
        if ($actualInterviews > 0 && $placedTarget > 0) {
            if ($placementRate >= 70) {
                $bonusApplied = 15;
                $placedScore = min(100, $placedScore + 15);
            } elseif ($placementRate >= 50) {
                $bonusApplied = 10;
                $placedScore = min(100, $placedScore + 10);
            } elseif ($placementRate >= 30) {
                $bonusApplied = 5;
                $placedScore = min(100, $placedScore + 5);
            }
        }

        // Calculate incentive for placed students based on value_set
        // Incentive = (Actual / Target) * Value_Set, but only if Achievement% >= Benchmark%
        $placedIncentive = 0;
        if ($placedValueSet > 0 && $placedAchievementPercent >= $placedBenchmark) {
            $placedIncentive = $placedValueSet * ($actualPlacedStudents / $placedTarget);
        }

        $results[] = [
            'metric_name' => 'No. of Placed Students',
            'target' => $placedTarget,
            'achieved' => $actualPlacedStudents,
            'weightage' => $placedWeightage,
            'benchmark' => $placedBenchmark,
            'value_set' => $placedValueSet,
            'achievement_percent' => round($placedAchievementPercent, 2),
            'score' => round($placedScore, 2),
            'original_score' => round($originalPlacedScore, 2),
            'bonus_applied' => $bonusApplied,
            'placement_rate' => round($placementRate, 2),
            'incentive_earned' => round($placedIncentive, 2),
            'incentive_formula' => "{$placedValueSet} × ({$actualPlacedStudents}/{$placedTarget}) = " . round($placedIncentive, 2),
            'eligible_for_incentive' => $placedAchievementPercent >= $placedBenchmark
        ];

        // ========== CALCULATE TOTALS ==========
        // Calculate total score with weightage
        $totalScore = ($interviewsScore * ($interviewsWeightage / 100)) + ($placedScore * ($placedWeightage / 100));
        $totalWeightage = $interviewsWeightage + $placedWeightage;
        $overallScore = $totalWeightage > 0 ? ($totalScore / $totalWeightage) * 100 : 0;

        // Calculate total incentive
        $totalIncentive = $interviewsIncentive + $placedIncentive;

        // Determine incentive eligibility status
        $incentiveEligible = ($interviewsAchievementPercent >= $interviewsBenchmark) ||
                            ($placedAchievementPercent >= $placedBenchmark);

        return [
            'overall_score' => round($overallScore, 2),
            'total_incentive' => round($totalIncentive, 2),
            'incentive_eligible' => $incentiveEligible,
            'kpis' => $results,
            'summary' => [
                'total_kpis' => count($results),
                'total_weightage' => $totalWeightage,
                'average_score' => round($overallScore, 2),
                'placement_rate' => round($placementRate, 2),
                'actual_interviews' => $actualInterviews,
                'actual_placed' => $actualPlacedStudents,
                'interviews_target' => $interviewsTarget,
                'placed_target' => $placedTarget,
                'interviews_incentive' => round($interviewsIncentive, 2),
                'placed_incentive' => round($placedIncentive, 2),
                'incentive_formula' => 'Incentive = (Achieved / Target) × Value_Set (only if Achievement% ≥ Benchmark%)'
            ]
        ];
    }

    /**
     * Default Performance Calculation
     */
    private function calculateDefaultPerformance($kpis)
    {
        $results = [];
        $totalScore = 0;
        $totalWeightage = 0;

        foreach ($kpis as $kpi) {
            $achieved = floatval($kpi->value_set ?? 0);
            $target = floatval($kpi->target ?? 1);
            $weightage = intval($kpi->weightage ?? 0);
            $benchmark = intval($kpi->benchmark ?? 80);

            $achievementPercent = $target > 0 ? ($achieved / $target) * 100 : 0;
            $score = $target > 0 ? min(100, ($achievementPercent / $benchmark) * 100) : 0;

            $results[] = [
                'metric_name' => $kpi->metric_name,
                'target' => $target,
                'achieved' => $achieved,
                'weightage' => $weightage,
                'benchmark' => $benchmark,
                'achievement_percent' => round($achievementPercent, 2),
                'score' => round($score, 2)
            ];

            $totalScore += $score * ($weightage / 100);
            $totalWeightage += $weightage;
        }

        $overallScore = $totalWeightage > 0 ? ($totalScore / $totalWeightage) * 100 : 0;

        return [
            'overall_score' => round($overallScore, 2),
            'kpis' => $results,
            'summary' => [
                'total_kpis' => count($results),
                'total_weightage' => $totalWeightage,
                'average_score' => round($overallScore, 2)
            ]
        ];
    }

    /**
     * Get single staff performance details
     */

}
