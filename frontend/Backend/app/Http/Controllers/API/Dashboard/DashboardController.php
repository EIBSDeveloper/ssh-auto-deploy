<?php

namespace App\Http\Controllers\API\Dashboard;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use App\Models\Branch;
use App\Models\Staff;
use App\Models\Marketing;
use App\Models\Lead;
use App\Models\Reminder;
use App\Models\LeadSource;
use App\Models\CallLog;
use App\Models\Student;
use App\Models\Training;
use App\Models\Transaction;
use App\Models\Expense;
use App\Models\Batch;
use App\Models\StudentFeedback;
use App\Models\PlacedStudent;
use App\Models\ScheduleInterview;
use App\Models\StaffAttendance;
use App\Models\StaffKPI;
use Carbon\Carbon;
use App\Models\Schedule;
use App\Models\CourseCategeory;
use App\Models\Course;


class DashboardController extends Controller
{
     public function dashboardOverView(Request $request)
    {
        try {
            $user = $request->user();
            $year = (int) $request->input('year', Carbon::now()->year);
            $month = (int) $request->input('month', Carbon::now()->month);
            $search = $request->input('search', '');

            // Current month date range
            $currentMonthStart = Carbon::createFromDate($year, $month, 1)->startOfMonth();
            $currentMonthEnd = Carbon::createFromDate($year, $month, 1)->endOfMonth();

            // Previous month date range
            $previousMonthStart = Carbon::createFromDate($year, $month, 1)->subMonth()->startOfMonth();
            $previousMonthEnd = Carbon::createFromDate($year, $month, 1)->subMonth()->endOfMonth();

            // Card Data - Current Month
            $currentLeads = Lead::whereBetween('created_at', [$currentMonthStart, $currentMonthEnd])->whereNotIn('status', [2, 7])->count();
            $previousLeads = Lead::whereBetween('created_at', [$previousMonthStart, $previousMonthEnd])->whereNotIn('status', [2, 7])->count();

            $currentActiveStudents = Student::where('status', 0)->where('branch_id', $user->branch_id)
                ->whereBetween('created_at', [$currentMonthStart, $currentMonthEnd])
                ->count();
            $previousActiveStudents = Student::where('status', 0)->where('branch_id', $user->branch_id)
                ->whereBetween('created_at', [$previousMonthStart, $previousMonthEnd])
                ->count();

            $currentConvertedStudents = Student::whereBetween('created_at', [$currentMonthStart, $currentMonthEnd])->where('branch_id', $user->branch_id)->count();
            $previousConvertedStudents = Student::whereBetween('created_at', [$previousMonthStart, $previousMonthEnd])->where('branch_id', $user->branch_id)->count();

            $currentOngoingBatches = Batch::where('status', 0)->where('branch_id', $user->branch_id)
                ->where('start_date', '<=', $currentMonthEnd)
                ->where('end_date', '>=', $currentMonthStart)
                ->count();
            $previousOngoingBatches = Batch::where('status', 0)->where('branch_id', $user->branch_id)
                ->where('start_date', '<=', $previousMonthEnd)
                ->where('end_date', '>=', $previousMonthStart)
                ->count();

            $currentNewBatches = Batch::where('status', 0)->where('branch_id', $user->branch_id)
                ->whereBetween('start_date', [$currentMonthStart, $currentMonthEnd])
                ->count();
            $previousNewBatches = Batch::where('status', 0)->where('branch_id', $user->branch_id)
                ->whereBetween('start_date', [$previousMonthStart, $previousMonthEnd])
                ->count();

            $currentCompletedBatches = Batch::where('status', 0)->where('branch_id', $user->branch_id)
                ->whereBetween('end_date', [$currentMonthStart, $currentMonthEnd])
                ->count();
            $previousCompletedBatches = Batch::where('status', 0)->where('branch_id', $user->branch_id)
                ->whereBetween('end_date', [$previousMonthStart, $previousMonthEnd])
                ->count();

            // ─── FINANCIAL CARDS: Total Revenue, Total Expense, Net Profit ───
            // Total Revenue (from Transactions)
            $currentTotalRevenue = Transaction::where('branch_id', $user->branch_id)
                ->whereBetween('created_at', [$currentMonthStart, $currentMonthEnd])
                ->sum('credit');
            $previousTotalRevenue = Transaction::where('branch_id', $user->branch_id)
                ->whereBetween('created_at', [$previousMonthStart, $previousMonthEnd])
                ->sum('credit');

            // Total Expense (from Expenses)
            $currentTotalExpense = Expense::where('branch_id', $user->branch_id)
                ->whereBetween('created_at', [$currentMonthStart, $currentMonthEnd])
                ->sum('amount');
            $previousTotalExpense = Expense::where('branch_id', $user->branch_id)
                ->whereBetween('created_at', [$previousMonthStart, $previousMonthEnd])
                ->sum('amount');

            // Net Profit = Total Revenue - Total Expense
            $currentNetProfit = $currentTotalRevenue - $currentTotalExpense;
            $previousNetProfit = $previousTotalRevenue - $previousTotalExpense;

            // Transaction Revenue (keeping existing for backward compatibility)
            $currentSalesRevenue = Transaction::where('branch_id', $user->branch_id)
                ->whereBetween('created_at', [$currentMonthStart, $currentMonthEnd])
                ->sum('credit');
            $previousSalesRevenue = Transaction::where('branch_id', $user->branch_id)
                ->whereBetween('created_at', [$previousMonthStart, $previousMonthEnd])
                ->sum('credit');

            $currentTuitionRevenue = Transaction::where('branch_id', $user->branch_id)
                ->whereBetween('created_at', [$currentMonthStart, $currentMonthEnd])
                ->sum('credit');
            $previousTuitionRevenue = Transaction::where('branch_id', $user->branch_id)
                ->whereBetween('created_at', [$previousMonthStart, $previousMonthEnd])
                ->sum('credit');

            // Conversion rate
            $conversionRate = $currentLeads > 0
                ? round(($currentConvertedStudents / $currentLeads) * 100, 1)
                : 0;
            $previousConversionRate = $previousLeads > 0
                ? round(($previousConvertedStudents / $previousLeads) * 100, 1)
                : 0;

            // Chart Data - Current Year (Jan to Current Month)
            $chartData = [];
            for ($i = 1; $i <= $month; $i++) {
                $monthStart = Carbon::createFromDate($year, $i, 1)->startOfMonth();
                $monthEnd = Carbon::createFromDate($year, $i, 1)->endOfMonth();

                $chartData[] = [
                    'month' => Carbon::createFromDate($year, $i, 1)->format('M'),
                    'leads' => Lead::whereBetween('created_at', [$monthStart, $monthEnd])->whereNotIn('status', [2, 7])->count(),
                    'enrollments' => Student::whereBetween('created_at', [$monthStart, $monthEnd])->count(),
                    'revenue' => Transaction::whereBetween('created_at', [$monthStart, $monthEnd])->sum('credit'),
                ];
            }

            // Staff Attendance
            $currentMonthDays = $currentMonthStart->daysInMonth;
            $totalStaff = Staff::where('branch_ids', $user->branch_id)->count();

            $presentDays = StaffAttendance::whereBetween('date', [$currentMonthStart, $currentMonthEnd])
                ->where('status', 'present')->where('branch_id', $user->branch_id)
                ->count();
            $absentDays = StaffAttendance::whereBetween('date', [$currentMonthStart, $currentMonthEnd])
                ->where('status', 'absent')->where('branch_id', $user->branch_id)
                ->count();

            $totalPossibleAttendance = $totalStaff * $currentMonthDays;
            $attendancePercentage = $totalPossibleAttendance > 0
                ? round(($presentDays / $totalPossibleAttendance) * 100, 1)
                : 0;

            $previousPresentDays = StaffAttendance::whereBetween('date', [$previousMonthStart, $previousMonthEnd])
                ->where('status', 'present')->where('branch_id', $user->branch_id)
                ->count();
            $previousTotalPossible = $totalStaff * $previousMonthStart->daysInMonth;
            $previousAttendancePercentage = $previousTotalPossible > 0
                ? round(($previousPresentDays / $previousTotalPossible) * 100, 1)
                : 0;

            // Staff Ratings
            $staffRatings = StudentFeedback::whereBetween('created_at', [$currentMonthStart, $currentMonthEnd])->where('branch_id', $user->branch_id)
                ->select('staff_id', DB::raw('AVG(rating) as avg_rating'))
                ->groupBy('staff_id')
                ->with('staff')
                ->get();

            $overallRating = StudentFeedback::whereBetween('created_at', [$currentMonthStart, $currentMonthEnd])->where('branch_id', $user->branch_id)
                ->avg('rating');
            $overallRating = round($overallRating ?? 0, 1);

            // Latest Placements
            $latestPlacements = PlacedStudent::with(['student', 'interview'])->where('branch_id', $user->branch_id)
                ->orderBy('created_at', 'desc')
                ->take(5)
                ->get()
                ->map(function ($placement) {
                    return [
                        'name' => optional($placement->student)->student_name ?? 'N/A',
                        'role' => optional($placement->interview)->job_role ?? 'N/A',
                        'company' => optional($placement->interview)->company_name ?? 'N/A',
                        'salary' => optional($placement->interview)->package ?? 'N/A',
                    ];
                })->toArray();

            // Latest Interviews
            $latestInterviews = ScheduleInterview::orderBy('date', 'desc')->where('branch_id', $user->branch_id)
                ->take(5)
                ->get()
                ->map(function ($interview) {
                    return [
                        'company' => $interview->company_name ?? 'N/A',
                        'job_role' => $interview->job_role ?? 'N/A',
                        'salary' => $interview->package ?? 'N/A',
                        'date' => Carbon::parse($interview->date)->format('Y-m-d'),
                        'time' => Carbon::parse($interview->date)->format('h:i A'),
                    ];
                })->toArray();

            // Branch Wise Lead Source Analysis
            $branchSourceAnalysis = Branch::get()->map(function ($branch) use ($currentMonthStart, $currentMonthEnd) {
                $branchLeads = Lead::where('branch_id', $branch->id)->whereNotIn('status', [2, 7])
                    ->whereBetween('created_at', [$currentMonthStart, $currentMonthEnd])
                    ->with('leadSource')
                    ->get();

                $sources = $branchLeads->groupBy('lead_source_id')->map(function ($leads, $sourceId) {
                    $source = $leads->first()->leadSource;
                    return [
                        'source_name' => $source->name ?? 'Unknown',
                        'lead_count' => $leads->count(),
                    ];
                })->values();

                return [
                    'branch_name' => $branch->branch_name,
                    'branch_code' => $branch->code ?? 'N/A',
                    'sources' => $sources,
                    'total_leads' => $branchLeads->count(),
                ];
            })->toArray();

            // Branch Comparison Data
            $branches = Branch::get();
            $branchComparison = [];
            foreach ($branches as $index => $branch) {
                $branchLeads = Lead::where('branch_id', $branch->id)->whereNotIn('status', [2, 7])
                    ->whereBetween('created_at', [$currentMonthStart, $currentMonthEnd])
                    ->count();
                $branchStudents = Student::where('branch_id', $branch->id)
                    ->whereBetween('created_at', [$currentMonthStart, $currentMonthEnd])
                    ->count();
                $branchConversion = $branchLeads > 0 ? round(($branchStudents / $branchLeads) * 100, 1) : 0;

                $branchPresent = StaffAttendance::where('branch_id', $branch->id)
                    ->whereBetween('date', [$currentMonthStart, $currentMonthEnd])
                    ->where('status', 'present')
                    ->count();
                $branchStaffCount = Staff::where('branch_ids', $branch->id)->count();
                $branchTotalPossible = $branchStaffCount * $currentMonthDays;
                $branchAttendance = $branchTotalPossible > 0 ? round(($branchPresent / $branchTotalPossible) * 100) : 0;

                $branchRating = StudentFeedback::whereHas('student', function ($q) use ($branch) {
                    $q->where('branch_id', $branch->id);
                })->avg('rating') ?? 0;

                $branchPlacements = PlacedStudent::whereHas('student', function ($q) use ($branch) {
                    $q->where('branch_id', $branch->id);
                })->whereBetween('created_at', [$currentMonthStart, $currentMonthEnd])->count();

                $branchComparison[] = [
                    'branch_name' => $branch->branch_name,
                    'branch_code' => $branch->code ?? 'B00' . ($index + 1),
                    'leads' => $branchLeads,
                    'students' => $branchStudents,
                    'conversion' => $branchConversion,
                    'attendance' => $branchAttendance,
                    'rating' => round($branchRating, 1),
                    'placements' => $branchPlacements,
                ];
            }

            // Calculate growth percentages
            $calculateGrowth = function ($current, $previous) {
                if ($previous == 0) return $current > 0 ? 100 : 0;
                return round((($current - $previous) / $previous) * 100, 1);
            };

            return response()->json([
                'success' => true,
                'data' => [
                    'cards' => [
                        'total_leads' => [
                            'current' => $currentLeads,
                            'previous' => $previousLeads,
                            'growth' => $calculateGrowth($currentLeads, $previousLeads),
                        ],
                        'active_students' => [
                            'current' => $currentActiveStudents,
                            'previous' => $previousActiveStudents,
                            'growth' => $calculateGrowth($currentActiveStudents, $previousActiveStudents),
                        ],
                        'conversion_rate' => [
                            'current' => $conversionRate,
                            'previous' => $previousConversionRate,
                            'growth' => $calculateGrowth($conversionRate, $previousConversionRate),
                        ],
                        'ongoing_batches' => [
                            'current' => $currentOngoingBatches,
                            'previous' => $previousOngoingBatches,
                            'growth' => $calculateGrowth($currentOngoingBatches, $previousOngoingBatches),
                        ],
                        'new_batches' => [
                            'current' => $currentNewBatches,
                            'previous' => $previousNewBatches,
                            'growth' => $calculateGrowth($currentNewBatches, $previousNewBatches),
                        ],
                        'completed_batches' => [
                            'current' => $currentCompletedBatches,
                            'previous' => $previousCompletedBatches,
                            'growth' => $calculateGrowth($currentCompletedBatches, $previousCompletedBatches),
                        ],
                        'sales_revenue' => [
                            'current' => $currentSalesRevenue,
                            'previous' => $previousSalesRevenue,
                            'growth' => $calculateGrowth($currentSalesRevenue, $previousSalesRevenue),
                        ],
                        'tuition_revenue' => [
                            'current' => $currentTuitionRevenue,
                            'previous' => $previousTuitionRevenue,
                            'growth' => $calculateGrowth($currentTuitionRevenue, $previousTuitionRevenue),
                        ],
                        // ─── NEW FINANCIAL CARDS ───
                        'total_revenue' => [
                            'current' => $currentTotalRevenue,
                            'previous' => $previousTotalRevenue,
                            'growth' => $calculateGrowth($currentTotalRevenue, $previousTotalRevenue),
                        ],
                        'total_expense' => [
                            'current' => $currentTotalExpense,
                            'previous' => $previousTotalExpense,
                            'growth' => $calculateGrowth($currentTotalExpense, $previousTotalExpense),
                        ],
                        'net_profit' => [
                            'current' => $currentNetProfit,
                            'previous' => $previousNetProfit,
                            'growth' => $calculateGrowth($currentNetProfit, $previousNetProfit),
                        ],
                    ],
                    'chart_data' => $chartData,
                    'attendance' => [
                        'present' => $presentDays,
                        'absent' => $absentDays,
                        'percentage' => $attendancePercentage,
                        'previous_percentage' => $previousAttendancePercentage,
                    ],
                    'ratings' => [
                        'overall' => $overallRating,
                        'staff_ratings' => $staffRatings,
                    ],
                    'latest_placements' => $latestPlacements,
                    'latest_interviews' => $latestInterviews,
                    'branch_source_analysis' => $branchSourceAnalysis,
                    'branch_comparison' => $branchComparison,
                ],
            ], 200);

        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Error fetching dashboard data',
                'error' => $e->getMessage(),
            ], 500);
        }
    }

    public function dashboardMarketing(Request $request)
    {
        try {
            $user = $request->user();
            $year = (int) $request->input('year', Carbon::now()->year);
            $month = (int) $request->input('month', Carbon::now()->month);
            $search = $request->input('search', '');

            $currentMonthStart = Carbon::createFromDate($year, $month, 1)->startOfMonth();
            $currentMonthEnd = Carbon::createFromDate($year, $month, 1)->endOfMonth();

            // Previous month for growth comparison
            $previousMonthStart = Carbon::createFromDate($year, $month, 1)->subMonth()->startOfMonth();
            $previousMonthEnd = Carbon::createFromDate($year, $month, 1)->subMonth()->endOfMonth();

            // Lead Sources with count for pie chart
            $leadSources = LeadSource::withCount(['leads' => function ($query) use ($currentMonthStart, $currentMonthEnd) {

            $query->whereBetween('created_at', [$currentMonthStart, $currentMonthEnd])
        
                  ->where('status', '!=', 2);  // Exclude status = 2
        
        }])->get()->map(function ($source) {
        
            return [
        
                'name' => $source->name,
        
                'value' => $source->leads_count ?? 0,
        
                'color' => $source->color_code ?? null,
        
            ];
        
        });



            // Leads with status for funnel
            $totalLeads = Lead::whereBetween('created_at', [$currentMonthStart, $currentMonthEnd])->where('branch_id', $user->branch_id)->whereNotIn('status', [2, 7])->count();
            $contactedLeads = Lead::whereBetween('created_at', [$currentMonthStart, $currentMonthEnd])->where('branch_id', $user->branch_id)
                ->where('status', 1) // Adjust based on your status field
                ->count();
            $qualifiedLeads = Lead::whereBetween('created_at', [$currentMonthStart, $currentMonthEnd])->where('branch_id', $user->branch_id)
                ->where('status', 3) // Adjust based on your status field
                ->count();
            $convertedLeads = Lead::whereBetween('created_at', [$currentMonthStart, $currentMonthEnd])->where('branch_id', $user->branch_id)
                ->where('status', 5) // Adjust based on your status field
                ->count();

            // Calculate funnel percentages
            $funnelData = [
                [
                    'label' => 'Prospect Captured (New Leads)',
                    'value' => $totalLeads > 0 ? 100 : 0,
                    'count' => $totalLeads,
                    'color' => 'bg-blue-500',
                ],
                [
                    'label' => 'Contacted & Counseled',
                    'value' => $totalLeads > 0 ? round(($contactedLeads / $totalLeads) * 100) : 0,
                    'count' => $contactedLeads,
                    'color' => 'bg-purple-500',
                ],
                [
                    'label' => 'Portfolio Assessment (Qualified)',
                    'value' => $totalLeads > 0 ? round(($qualifiedLeads / $totalLeads) * 100) : 0,
                    'count' => $qualifiedLeads,
                    'color' => 'bg-pink-500',
                ],
                [
                    'label' => 'Converted & Enrolled',
                    'value' => $totalLeads > 0 ? round(($convertedLeads / $totalLeads) * 100) : 0,
                    'count' => $convertedLeads,
                    'color' => 'bg-emerald-500',
                ],
            ];

            // Marketing Events List
            $marketingList = Marketing::where('branch_id', $user->branch_id)
                 ->where('start_date', '<=', $currentMonthEnd)
                ->where('end_date', '>=', $currentMonthStart)
                ->with(['eventTypes'])
                ->withCount(['leads' => function ($query) {
                    $query->where('status', '!=', 'lost'); // Adjust based on your logic
                }])
                ->get()
                ->map(function ($marketing) {
                    // Calculate achievement percentage
                    $targetLeads = $marketing->target_lead ?? 0;
                    $achievedLeads = $marketing->leads_count ?? 0;
                    $achievementPercentage = $targetLeads > 0 ? round(($achievedLeads / $targetLeads) * 100, 1) : 0;

                    // Determine status based on date
                    $now = Carbon::now();
                    $eventDate = Carbon::parse($marketing->end_date);
                    $status = 'Upcoming';
                    if ($eventDate->isPast()) {
                        $status = $achievementPercentage >= 100 ? 'Completed' : 'Completed';
                    } elseif ($eventDate->isToday()) {
                        $status = 'In Progress';
                    }

                    return [
                        'id' => $marketing->id,
                        'name' => $marketing->event_name ?? $marketing->name ?? 'N/A',
                        'venue' => $marketing->location ?? $marketing->venue ?? 'N/A',
                        'type' => $marketing->eventTypes->name ?? $marketing->eventTypes ?? 'N/A',
                        'status' => $status,
                        'leads' => $achievedLeads,
                        'target_leads' => $targetLeads,
                        'achievement' => $achievementPercentage,
                        'conversion' => $status === 'Completed' ? ($achievedLeads > 0 ? round(($achievedLeads / $targetLeads) * 100, 1) : 0) : null,
                        'date' => $marketing->start_date ? Carbon::parse($marketing->start_date)->format('Y-m-d') : 'N/A',
                        'priority' => $marketing->priority ?? 'Medium',
                    ];
                });

                // Reminders Statistics - Corrected
                $totalReminders = Reminder::whereBetween('created_at', [$currentMonthStart, $currentMonthEnd])
                    ->where('branch_id', $user->branch_id)
                    ->count();
                $previousTotalReminders = Reminder::whereBetween('created_at', [$previousMonthStart, $previousMonthEnd])
                    ->where('branch_id', $user->branch_id)
                    ->count();

                // Completed Reminders
                $completedReminders = Reminder::whereBetween('created_at', [$currentMonthStart, $currentMonthEnd])
                    ->where('branch_id', $user->branch_id)
                    ->where('status', 'completed')
                    ->count();
                $previousCompletedReminders = Reminder::whereBetween('created_at', [$previousMonthStart, $previousMonthEnd])
                    ->where('branch_id', $user->branch_id)
                    ->where('status', 'completed')
                    ->count();

                // Pending/Overdue Reminders (status is pending AND date has passed OR status is pending)
                $pendingReminders = Reminder::whereBetween('created_at', [$currentMonthStart, $currentMonthEnd])
                    ->where('branch_id', $user->branch_id)
                    ->where('status', 'pending')
                    ->where(function ($query) {
                        $query->whereDate('reminder_date', '<', Carbon::now()->toDateString())
                            ->orWhere(function ($q) {
                                $q->whereDate('reminder_date', Carbon::now()->toDateString())
                                    ->whereTime('reminder_time', '<', Carbon::now()->format('H:i:s'));
                            });
                    })
                    ->count();
                $previousPendingReminders = Reminder::whereBetween('created_at', [$previousMonthStart, $previousMonthEnd])
                    ->where('branch_id', $user->branch_id)
                    ->where('status', 'pending')
                    ->where(function ($query) {
                        $query->whereDate('reminder_date', '<', Carbon::now()->toDateString())
                            ->orWhere(function ($q) {
                                $q->whereDate('reminder_date', Carbon::now()->toDateString())
                                    ->whereTime('reminder_time', '<', Carbon::now()->format('H:i:s'));
                            });
                    })
                    ->count();

                // Scheduled Reminders (status is pending AND date has NOT reached yet - future)
                $scheduledReminders = Reminder::whereBetween('created_at', [$currentMonthStart, $currentMonthEnd])
                    ->where('branch_id', $user->branch_id)
                    ->where('status', 'pending')
                    ->where(function ($query) {
                        $query->whereDate('reminder_date', '>', Carbon::now()->toDateString())
                            ->orWhere(function ($q) {
                                $q->whereDate('reminder_date', Carbon::now()->toDateString())
                                    ->whereTime('reminder_time', '>=', Carbon::now()->format('H:i:s'));
                            });
                    })
                    ->count();
                $previousScheduledReminders = Reminder::whereBetween('created_at', [$previousMonthStart, $previousMonthEnd])
                    ->where('branch_id', $user->branch_id)
                    ->where('status', 'pending')
                    ->where(function ($query) {
                        $query->whereDate('reminder_date', '>', Carbon::now()->toDateString())
                            ->orWhere(function ($q) {
                                $q->whereDate('reminder_date', Carbon::now()->toDateString())
                                    ->whereTime('reminder_time', '>=', Carbon::now()->format('H:i:s'));
                            });
                    })
                    ->count();

            // Growth calculation helper
            $calculateGrowth = function ($current, $previous) {
                if ($previous == 0) return $current > 0 ? 100 : 0;
                return round((($current - $previous) / $previous) * 100, 1);
            };

            return response()->json([
                'success' => true,
                'data' => [
                    'lead_sources' => $leadSources,
                    'funnel_data' => $funnelData,
                    'marketing_list' => $marketingList,
                    'total_marketing_events' => $marketingList->count(),
                    'reminders' => [
                        'cards' => [
                            'total' => [
                                'current' => $totalReminders,
                                'previous' => $previousTotalReminders,
                                'growth' => $calculateGrowth($totalReminders, $previousTotalReminders),
                            ],
                            'completed' => [
                                'current' => $completedReminders,
                                'previous' => $previousCompletedReminders,
                                'growth' => $calculateGrowth($completedReminders, $previousCompletedReminders),
                            ],
                            'pending' => [
                                'current' => $pendingReminders,
                                'previous' => $previousPendingReminders,
                                'growth' => $calculateGrowth($pendingReminders, $previousPendingReminders),
                            ],
                            'scheduled' => [
                                'current' => $scheduledReminders,
                                'previous' => $previousScheduledReminders,
                                'growth' => $calculateGrowth($scheduledReminders, $previousScheduledReminders),
                            ],
                        ]
                    ],
                ],
            ], 200);

        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Error fetching marketing dashboard data',
                'error' => $e->getMessage(),
            ], 500);
        }
    }

    public function dashboardAcademic(Request $request)
    {
        try {
            $user = $request->user();
            $year = (int) $request->input('year', Carbon::now()->year);
            $month = (int) $request->input('month', Carbon::now()->month);
            $search = $request->input('search', '');

            $currentMonthStart = Carbon::createFromDate($year, $month, 1)->startOfMonth();
            $currentMonthEnd = Carbon::createFromDate($year, $month, 1)->endOfMonth();

            // Previous month for growth comparison
            $previousMonthStart = Carbon::createFromDate($year, $month, 1)->subMonth()->startOfMonth();
            $previousMonthEnd = Carbon::createFromDate($year, $month, 1)->subMonth()->endOfMonth();

           // Batch Capacity Data - Active batches for selected month
            // Active = status 0 AND end_date is in the future (not completed yet)
            $activeBatches = Batch::where('status', 0)
                ->where('branch_id', $user->branch_id)
                ->where('end_date', '>=', Carbon::now()) // Only batches that haven't ended yet
                ->where(function ($query) use ($currentMonthStart, $currentMonthEnd) {
                    // Batches that are active during the selected month
                    $query->whereBetween('start_date', [$currentMonthStart, $currentMonthEnd])
                        ->orWhereBetween('end_date', [$currentMonthStart, $currentMonthEnd])
                        ->orWhere(function ($q) use ($currentMonthStart, $currentMonthEnd) {
                            $q->where('start_date', '<=', $currentMonthStart)
                                ->where('end_date', '>=', $currentMonthEnd);
                        });
                })
                ->withCount(['trainings as students_count' => function ($query) use ($currentMonthStart, $currentMonthEnd) {
                    $query->whereBetween('created_at', [$currentMonthStart, $currentMonthEnd])
                        ->where('status', '!=', 'dropped'); // Exclude dropped students if applicable
                }])
                ->get();

            $totalCapacity = $activeBatches->sum('capacity');
            $totalStudents = $activeBatches->sum('students_count');
            $capacityPercentage = $totalCapacity > 0 ? round(($totalStudents / $totalCapacity) * 100, 1) : 0;

            // Previous month comparison (also only active batches)
            $previousActiveBatches = Batch::where('status', 0)
                ->where('branch_id', $user->branch_id)
                ->where('end_date', '>=', Carbon::now()->subMonth()) // Batches that weren't completed by last month
                ->where(function ($query) use ($previousMonthStart, $previousMonthEnd) {
                    $query->whereBetween('start_date', [$previousMonthStart, $previousMonthEnd])
                        ->orWhereBetween('end_date', [$previousMonthStart, $previousMonthEnd])
                        ->orWhere(function ($q) use ($previousMonthStart, $previousMonthEnd) {
                            $q->where('start_date', '<=', $previousMonthStart)
                                ->where('end_date', '>=', $previousMonthEnd);
                        });
                })
                ->withCount(['trainings as students_count' => function ($query) use ($previousMonthStart, $previousMonthEnd) {
                    $query->whereBetween('created_at', [$previousMonthStart, $previousMonthEnd])
                        ->where('status', '!=', 'dropped');
                }])
                ->get();

            $previousTotalStudents = $previousActiveBatches->sum('students_count');
            $previousTotalCapacity = $previousActiveBatches->sum('capacity');

            // Batch Student Count for visualization
            $batchStudentCounts = $activeBatches->map(function ($batch) {
                return [
                    'batch_name' => $batch->batch_name ?? 'N/A',
                    'batch_id' => $batch->batch_code ?? $batch->id,
                    'students' => $batch->students_count ?? 0,
                    'capacity' => $batch->capacity ?? 0,
                    'percentage' => $batch->capacity > 0 ? round(($batch->students_count / $batch->capacity) * 100, 1) : 0,
                ];
            });

            // Batch Reviews - For batches that are active/not finished in selected month
            $batchReviews = Batch::where('branch_id', $user->branch_id)->with('course')
                ->where('end_date', '>=', $currentMonthStart)
                ->whereHas('schedules', function ($q) use ($currentMonthStart, $currentMonthEnd) {
                    // Only batches that have schedules with feedback in selected month
                    $q->whereHas('feedbacks', function ($f) use ($currentMonthStart, $currentMonthEnd) {
                        $f->whereBetween('created_at', [$currentMonthStart, $currentMonthEnd]);
                    });
                })
                ->with(['schedules.feedbacks' => function ($query) use ($currentMonthStart, $currentMonthEnd) {
                    $query->whereBetween('created_at', [$currentMonthStart, $currentMonthEnd]);
                }])
                ->get()
                ->map(function ($batch) use ($currentMonthStart, $currentMonthEnd) {
                    // Get all feedbacks for this batch through schedules
                    $allFeedbacks = collect();
                    foreach ($batch->schedules as $schedule) {
                        $allFeedbacks = $allFeedbacks->merge($schedule->feedbacks);
                    }

                    $avgRating = $allFeedbacks->avg('rating') ?? 0;
                    $totalReviews = $allFeedbacks->count();

                    // Get student count from training
                    $studentCount = Training::where('batch_id', $batch->id)
                        ->whereBetween('created_at', [$currentMonthStart, $currentMonthEnd])
                        ->count();

                    return [
                        'batch_name' => $batch->batch_name ?? 'N/A',
                        'batch_id' => $batch->batch_code ?? $batch->id,
                        'course' => $batch->course->course_name ?? 'N/A',
                        'rating' => round($avgRating, 1),
                        'total_reviews' => $totalReviews,
                        'student_count' => $studentCount,
                        'end_date' => Carbon::parse($batch->end_date)->format('Y-m-d'),
                    ];
                })
                ->filter(function ($review) {
                    return $review['total_reviews'] > 0;
                })
                ->sortByDesc('rating')
                ->take(10)
                ->values();


            // Staff List with Statistics for selected month
            $staffList = Staff::where('branch_ids', $user->branch_id)
                ->when($search, function ($query) use ($search) {
                    return $query->where('staff_name', 'like', "%{$search}%")
                        ->orWhereHas('role_permissions', function ($q) use ($search) {
                            $q->where('role_name', 'like', "%{$search}%");
                        });
                })
                ->get()
                ->map(function ($staff) use ($currentMonthStart, $currentMonthEnd) {
                    // Get batches where this staff is trainer
                    $staffBatches = Batch::where('trainer_id', $staff->id)
                        ->where('branch_id', $staff->branch_ids ?? $staff->branch_id)
                        ->where(function ($query) use ($currentMonthStart, $currentMonthEnd) {
                            // Batches that are active during the selected month
                            $query->whereBetween('start_date', [$currentMonthStart, $currentMonthEnd])
                                ->orWhereBetween('end_date', [$currentMonthStart, $currentMonthEnd])
                                ->orWhere(function ($q) use ($currentMonthStart, $currentMonthEnd) {
                                    $q->where('start_date', '<=', $currentMonthStart)
                                        ->where('end_date', '>=', $currentMonthEnd);
                                });
                        })
                        ->get();

                    // Active batches: status = 0 AND end_date not yet passed
                    $activeBatchesCount = $staffBatches->filter(function ($batch) {
                        return $batch->status == 0 && Carbon::parse($batch->end_date)->isFuture();
                    })->count();

                    // Completed batches: status = 3 OR end_date has passed
                    $completedBatchesCount = $staffBatches->filter(function ($batch) {
                        return $batch->status == 3 || Carbon::parse($batch->end_date)->isPast();
                    })->count();

                    // Get active batch IDs
                    $activeBatchIds = $staffBatches->where('status', 0)
                        ->filter(function ($batch) {
                            return Carbon::parse($batch->end_date)->isFuture();
                        })
                        ->pluck('id');

                    // Active students = unique students in training for active batches
                    $activeStudents = Training::whereIn('batch_id', $activeBatchIds)
                        ->where('status', 'active')
                        ->whereHas('batch', function ($query) use ($currentMonthStart, $currentMonthEnd) {
                            $query->where(function ($q) use ($currentMonthStart, $currentMonthEnd) {
                                $q->whereBetween('start_date', [$currentMonthStart, $currentMonthEnd])
                                    ->orWhereBetween('end_date', [$currentMonthStart, $currentMonthEnd])
                                    ->orWhere(function ($q) use ($currentMonthStart, $currentMonthEnd) {
                                        $q->where('start_date', '<=', $currentMonthStart)
                                            ->where('end_date', '>=', $currentMonthEnd);
                                    });
                            });
                        })
                        ->distinct('student_id')
                        ->count('student_id');

                    // Completed students = students who completed training in selected month
                    $completedStudents = Training::whereIn('batch_id', $staffBatches->pluck('id'))
                        ->where('status', 'completed')
                        ->whereBetween('updated_at', [$currentMonthStart, $currentMonthEnd])
                        ->distinct('student_id')
                        ->count('student_id');

                    // Also get students from trainings table where staff is directly assigned
                    $staffDirectTrainings = Training::where('staff_id', $staff->id)
                        ->whereBetween('created_at', [$currentMonthStart, $currentMonthEnd])
                        ->get();

                    // If staff is assigned as trainer in training table
                    if ($staffDirectTrainings->isNotEmpty()) {
                        $directActiveStudents = $staffDirectTrainings
                            ->where('status', 'active')
                            ->unique('student_id')
                            ->count();
                        $directCompletedStudents = $staffDirectTrainings
                            ->where('status', 'completed')
                            ->unique('student_id')
                            ->count();

                        $activeStudents = max($activeStudents, $directActiveStudents);
                        $completedStudents = max($completedStudents, $directCompletedStudents);
                    }

                    // Average rating from feedbacks in selected month
                    $avgRating = StudentFeedback::where('staff_id', $staff->id)
                        ->whereBetween('created_at', [$currentMonthStart, $currentMonthEnd])
                        ->avg('rating') ?? 0;

                    return [
                        'id' => $staff->id,
                        'name' => $staff->staff_name ?? 'N/A',
                        'role' => $staff->role_permissions->role_name ?? $staff->designation ?? 'N/A',
                        'image' => $staff->staff_pic ?? $staff->profile_image_url ?? null,
                        'rating' => round($avgRating, 1),
                        'active_students' => $activeStudents,
                        'completed_students' => $completedStudents,
                        'active_batches' => $activeBatchesCount,
                        'completed_batches' => $completedBatchesCount,
                        'total_batches' => $staffBatches->count(),
                    ];
                })
                ->filter(function ($staff) {
                    // Only show staff who have some activity
                    return $staff['total_batches'] > 0 || $staff['active_students'] > 0 || $staff['completed_students'] > 0 || $staff['rating'] > 0;
                })
                ->sortByDesc('rating')
                ->values();

                // All Batches List - filtered by selected month
                $batches = Batch::where('branch_id', $user->branch_id)
                    ->when($search, function ($query) use ($search) {
                        return $query->where('batch_name', 'like', "%{$search}%")
                            ->orWhere('batch_code', 'like', "%{$search}%");
                    })
                    ->where(function ($query) use ($currentMonthStart, $currentMonthEnd) {
                        // Batches that have any activity in selected month
                        $query->whereBetween('start_date', [$currentMonthStart, $currentMonthEnd])
                            ->orWhereBetween('end_date', [$currentMonthStart, $currentMonthEnd])
                            ->orWhere(function ($q) use ($currentMonthStart, $currentMonthEnd) {
                                $q->where('start_date', '<=', $currentMonthStart)
                                    ->where('end_date', '>=', $currentMonthEnd);
                            });
                    })
                    ->with(['course', 'room'])
                    ->withCount(['trainings as students_count' => function ($query) use ($currentMonthStart, $currentMonthEnd) {
                        $query->whereBetween('created_at', [$currentMonthStart, $currentMonthEnd]);
                    }])
                    ->get()
                    ->map(function ($batch) use ($currentMonthStart, $currentMonthEnd) {
                        $startDate = Carbon::parse($batch->start_date);
                        $endDate = Carbon::parse($batch->end_date);
                        $selectedMonthStart = Carbon::parse($currentMonthStart);
                        $selectedMonthEnd = Carbon::parse($currentMonthEnd);
                        $today = Carbon::now();

                        // Determine status based on end_date relative to selected month
                        if ($endDate->lt($selectedMonthStart)) {
                            // Batch ended BEFORE the selected month started
                            $status = 'Completed';
                        } elseif ($startDate->gt($selectedMonthEnd)) {
                            // Batch starts AFTER the selected month ends
                            $status = 'Scheduled';
                        } elseif ($startDate->lte($selectedMonthEnd) && $endDate->gte($selectedMonthStart)) {
                            // Batch is active during the selected month
                            // Further check if it's currently ongoing or completed
                            if ($endDate->isPast()) {
                                // Batch has ended (in the past relative to today)
                                $status = 'Completed';
                            } elseif ($startDate->isFuture()) {
                                // Batch hasn't started yet
                                $status = 'Scheduled';
                            } else {
                                // Batch is currently active
                                $status = 'Ongoing';
                            }
                        } else {
                            $status = 'Ongoing';
                        }

                        return [
                            'id' => $batch->id,
                            'batch_code' => $batch->batch_code ?? 'BATCH-' . $batch->id,
                            'name' => $batch->batch_name ?? 'N/A',
                            'status' => $status,
                            'course' => $batch->course->course_name ?? 'N/A',
                            'room' => $batch->room->name ?? 'N/A',
                            'start_date' => Carbon::parse($batch->start_date)->format('d M Y'),
                            'end_date' => Carbon::parse($batch->end_date)->format('d M Y'),
                            'capacity' => $batch->capacity ?? 0,
                            'students_count' => $batch->students_count ?? 0,
                            'occupancy_rate' => $batch->capacity > 0 ? round(($batch->students_count / $batch->capacity) * 100, 1) : 0,
                        ];
                    })
                    ->sortBy(function ($batch) {
                        // Sort by status priority: Ongoing > Scheduled > Completed
                        $statusOrder = ['Ongoing' => 0, 'Scheduled' => 1, 'Completed' => 2];
                        return $statusOrder[$batch['status']] ?? 3;
                    })
                    ->values();

            // Calculate growth percentages
            $calculateGrowth = function ($current, $previous) {
                if ($previous == 0) return $current > 0 ? 100 : 0;
                return round((($current - $previous) / $previous) * 100, 1);
            };

            // Total students from Training table for selected month
            $totalStudentsCount = Training::where('branch_id', $user->branch_id)
                ->whereBetween('created_at', [$currentMonthStart, $currentMonthEnd])
                ->where('status', '!=', 'dropped')
                ->distinct('student_id')
                ->count('student_id');

            $previousTotalStudentsCount = Training::where('branch_id', $user->branch_id)
                ->whereBetween('created_at', [$previousMonthStart, $previousMonthEnd])
                ->where('status', '!=', 'dropped')
                ->distinct('student_id')
                ->count('student_id');
                       
            // ==========================================
            // Course-wise Batch Summary with Student Status
            // ==========================================
            $courseSummary = [];

            // Get ALL active courses (status = 0)
            $courses = Course::where('status', 0)
                ->where('branch_id', $user->branch_id)
                ->get();

            // Get all categories for reference
            $categories = CourseCategeory::where('status', 0)
                ->get()
                ->keyBy('id');

            foreach ($courses as $course) {
                // Initialize arrays for this course
                $notAssigned = [];
                $pending = [];
                $completed = [];

                // Get category name
                $categoryName = $categories[$course->course_category_id]->name ?? 'N/A';

                // ==========================================
                // 1. Get students who have this course assigned via trainings
                // ==========================================
                $studentsWithCourse = Student::where('branch_id', $user->branch_id)
                    ->whereHas('trainings', function($query) use ($course) {
                        $query->where('course_id', $course->id)
                            ->where('status', '!=', 'dropped');
                    })
                    ->with(['trainings' => function($query) use ($course) {
                        $query->where('course_id', $course->id)
                            ->where('status', '!=', 'dropped')
                            ->with(['batch', 'batch.schedules']);
                    }])
                    ->get();

                // ==========================================
                // 2. Get students who have the category but NO course assigned yet
                //    These students should appear in "Not Assigned" for ALL courses in their category
                // ==========================================
                $studentsWithCategoryOnly = Student::where('branch_id', $user->branch_id)
                    ->where('course_category_id', $course->course_category_id)
                    ->whereDoesntHave('trainings', function($query) use ($course) {
                        $query->where('course_id', $course->id)
                            ->where('status', '!=', 'dropped');
                    })
                    ->get();

                // ==========================================
                // 3. Merge both collections (avoid duplicates)
                // ==========================================
                $allStudents = collect();
                
                // Add students with course assigned
                foreach ($studentsWithCourse as $student) {
                    $allStudents->put($student->id, $student);
                }
                
                // Add students with category only (if not already added)
                foreach ($studentsWithCategoryOnly as $student) {
                    if (!$allStudents->has($student->id)) {
                        $allStudents->put($student->id, $student);
                    }
                }

                // If no students for this course, add empty entry
                if ($allStudents->isEmpty()) {
                    $courseSummary[] = [
                        'course_id' => $course->id,
                        'course_name' => $course->course_name,
                        'course_category_id' => $course->course_category_id,
                        'category_name' => $categoryName, // Add category name
                        'not_assigned' => [],
                        'pending' => [],
                        'completed' => [],
                        'not_assigned_count' => 0,
                        'pending_count' => 0,
                        'completed_count' => 0,
                        'total' => 0,
                    ];
                    continue;
                }

                // Get active batches for this course
                $validBatchIds = Batch::where('course_id', $course->id)
                    ->where('branch_id', $user->branch_id)
                    ->where('status', 0)
                    ->pluck('id')
                    ->toArray();

                // Get schedules for the selected month for this course's batches
                $schedules = Schedule::whereIn('batch_id', $validBatchIds)
                    ->where('course_id', $course->id)
                    ->whereBetween('date', [$currentMonthStart, $currentMonthEnd])
                    ->get()
                    ->groupBy('batch_id');

                // Process each student
                foreach ($allStudents as $student) {
                    // Check if student has trainings for this specific course
                    $hasTrainingForCourse = $student->trainings->contains(function($training) use ($course) {
                        return $training->course_id == $course->id && $training->status != 'dropped';
                    });

                    // ==========================================
                    // CASE 1: Student has NO training for this course
                    // (They only have the category)
                    // ==========================================
                    if (!$hasTrainingForCourse) {
                        $notAssigned[] = [
                            'name' => $student->student_name,
                            'email' => $student->student_email,
                            'batch' => 'Not Assigned',
                            'student_id' => $student->id,
                            'status' => 'not_assigned',
                            'reason' => 'category_only_no_course_assigned',
                            'category_name' => $categoryName, // Add category name
                            'course_name' => $course->course_name, // Add course name for reference
                        ];
                        continue;
                    }

                    // Get trainings for this specific course
                    $courseTrainings = $student->trainings->filter(function($training) use ($course) {
                        return $training->course_id == $course->id && $training->status != 'dropped';
                    });

                    // Check if student has NULL batch training for this course
                    $hasNullBatchTraining = $courseTrainings->first(function($training) {
                        return is_null($training->batch_id);
                    });

                    // Get valid batch trainings (with actual batch_id) for this course
                    $validTrainings = $courseTrainings->filter(function($training) use ($validBatchIds) {
                        return !is_null($training->batch_id) &&
                            in_array($training->batch_id, $validBatchIds);
                    });

                    // ==========================================
                    // CASE 2: Student has course but NO valid batch assigned
                    // ==========================================
                    if ($validTrainings->isEmpty()) {
                        if ($hasNullBatchTraining) {
                            // Has initial enrollment but no batch assigned - NOT ASSIGNED
                            $notAssigned[] = [
                                'name' => $student->student_name,
                                'email' => $student->student_email,
                                'batch' => 'Not Assigned Yet',
                                'student_id' => $student->id,
                                'status' => 'not_assigned',
                                'reason' => 'pending_batch_assignment',
                                'category_name' => $categoryName, // Add category name
                                'course_name' => $course->course_name, // Add course name
                                'enrollment_date' => $hasNullBatchTraining->enrollment_date 
                                    ? date('d M Y', strtotime($hasNullBatchTraining->enrollment_date)) 
                                    : 'N/A',
                            ];
                        } else {
                            // Has training but not in valid batches - NOT ASSIGNED
                            $notAssigned[] = [
                                'name' => $student->student_name,
                                'email' => $student->student_email,
                                'batch' => 'N/A',
                                'student_id' => $student->id,
                                'status' => 'not_assigned',
                                'reason' => 'invalid_batch',
                                'category_name' => $categoryName, // Add category name
                                'course_name' => $course->course_name, // Add course name
                            ];
                        }
                        continue;
                    }

                    // ==========================================
                    // CASE 3: Student has valid batch trainings - check schedules
                    // ==========================================
                    $hasSchedules = false;
                    $totalSchedules = 0;
                    $completedSchedules = 0;

                    foreach ($validTrainings as $training) {
                        $batchSchedules = $schedules->get($training->batch_id, collect());
                        $totalSchedules += $batchSchedules->count();
                        $completedSchedules += $batchSchedules->filter(function($schedule) {
                            return $schedule->status == 2;
                        })->count();

                        if ($batchSchedules->isNotEmpty()) {
                            $hasSchedules = true;
                        }
                    }

                    // Get primary batch name
                    $primaryBatch = $validTrainings->first()?->batch?->batch_name ?? 'N/A';

                    if ($hasSchedules && $totalSchedules == $completedSchedules && $totalSchedules > 0) {
                        // All schedules completed
                        $completed[] = [
                            'name' => $student->student_name,
                            'email' => $student->student_email,
                            'batch' => $primaryBatch,
                            'student_id' => $student->id,
                            'status' => 'completed',
                            'category_name' => $categoryName, // Add category name
                            'course_name' => $course->course_name, // Add course name
                            'total_schedules' => $totalSchedules,
                            'completed_schedules' => $completedSchedules,
                        ];
                    } else {
                        // Has schedules but not all completed OR no schedules yet
                        $pending[] = [
                            'name' => $student->student_name,
                            'email' => $student->student_email,
                            'batch' => $primaryBatch,
                            'student_id' => $student->id,
                            'status' => $hasSchedules ? 'in_progress' : 'pending_schedules',
                            'category_name' => $categoryName, // Add category name
                            'course_name' => $course->course_name, // Add course name
                            'total_schedules' => $totalSchedules,
                            'completed_schedules' => $completedSchedules,
                        ];
                    }
                }

                // Add course summary
                $courseSummary[] = [
                    'course_id' => $course->id,
                    'course_name' => $course->course_name,
                    'course_category_id' => $course->course_category_id,
                    'category_name' => $categoryName, // Add category name at course level
                    'not_assigned' => $notAssigned,
                    'pending' => $pending,
                    'completed' => $completed,
                    'not_assigned_count' => count($notAssigned),
                    'pending_count' => count($pending),
                    'completed_count' => count($completed),
                    'total' => count($notAssigned) + count($pending) + count($completed),
                ];
            }

            // Optional: Sort courses by name
            usort($courseSummary, function($a, $b) {
                return strcmp($a['course_name'], $b['course_name']);
            });


            return response()->json([
                'success' => true,
                'data' => [
                    'batch_capacity' => [
                        'total_capacity' => $totalCapacity,
                        'total_students' => $totalStudents,
                        'percentage' => $capacityPercentage,
                        'previous_students' => $previousTotalStudents,
                        'growth' => $calculateGrowth($totalStudents, $previousTotalStudents),
                        'batch_student_counts' => $batchStudentCounts,
                    ],
                    'batch_reviews' => $batchReviews,
                    'staff_list' => $staffList,
                    'total_staff' => $staffList->count(),
                    'batches' => $batches,
                    'total_batches' => $batches->count(),
                    'active_batches_count' => $activeBatches->count(),
                    'total_students' => [
                        'current' => $totalStudentsCount,
                        'previous' => $previousTotalStudentsCount,
                        'growth' => $calculateGrowth($totalStudentsCount, $previousTotalStudentsCount),
                    ],
                    'selected_month' => $currentMonthStart->format('F Y'),
                    'course_summary' => $courseSummary,
                ],
            ], 200);

        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Error fetching academic dashboard data',
                'error' => $e->getMessage(),
                'file' => $e->getFile(),
                'line' => $e->getLine(),
            ], 500);
        }
    }

    public function dashboardPlacement(Request $request)
    {
        try {
            $user = $request->user();
            $year = (int) $request->input('year', Carbon::now()->year);
            $month = (int) $request->input('month', Carbon::now()->month);

            $currentMonthStart = Carbon::createFromDate($year, $month, 1)->startOfMonth();
            $currentMonthEnd = Carbon::createFromDate($year, $month, 1)->endOfMonth();

            // Previous month for growth comparison
            $previousMonthStart = Carbon::createFromDate($year, $month, 1)->subMonth()->startOfMonth();
            $previousMonthEnd = Carbon::createFromDate($year, $month, 1)->subMonth()->endOfMonth();

            // Total Interviews (upcoming + completed in selected month)
            $totalInterviews = ScheduleInterview::where('branch_id', $user->branch_id)
                ->whereBetween('date', [$currentMonthStart, $currentMonthEnd])
                ->count();

            $previousTotalInterviews = ScheduleInterview::where('branch_id', $user->branch_id)
                ->whereBetween('date', [$previousMonthStart, $previousMonthEnd])
                ->count();

                // Total Students (Active students in selected month)
                $totalStudents = Student::where('branch_id', $user->branch_id)
                    ->whereBetween('enrollment_date', [$currentMonthStart, $currentMonthEnd])
                    ->count();

                $previousTotalStudents = Student::where('branch_id', $user->branch_id)
                    ->whereBetween('enrollment_date', [$previousMonthStart, $previousMonthEnd])
                    ->count();

                // Total Placed Students (Joined status in selected month)
                $totalPlacedStudents = PlacedStudent::where('branch_id', $user->branch_id)
                    ->whereBetween('selected_date', [$currentMonthStart, $currentMonthEnd])
                    ->count();

                $previousTotalPlaced = PlacedStudent::where('branch_id', $user->branch_id)
                    ->whereBetween('selected_date', [$previousMonthStart, $previousMonthEnd])
                    ->count();

                // Total Pending Alumni = Total Students - Placed Students (Students not yet placed)
                $totalPendingAlumni = max(0, $totalStudents - $totalPlacedStudents);
                $previousPendingAlumni = max(0, $previousTotalStudents - $previousTotalPlaced);

            // Overall Placement Ratio
            $totalStudentsInPlacement = Student::where('branch_id', $user->branch_id)
                ->whereBetween('created_at', [$currentMonthStart, $currentMonthEnd])
                ->count();



            $placementRatio = $totalStudentsInPlacement > 0
                ? round(($totalPlacedStudents / $totalStudentsInPlacement) * 100, 1)
                : 0;
            // Placed Students List - With eager loading for better performance
            $placedStudents = PlacedStudent::with([
                    'student' => function ($query) {
                        $query->with(['trainings.course', 'batch.course']);
                    },
                    'interview'
                ])
                ->where('branch_id', $user->branch_id)
                ->whereBetween('selected_date', [$currentMonthStart, $currentMonthEnd])
                ->latest('selected_date')
                ->take(25)
                ->get()
                ->map(function ($placement) {
                    $student = $placement->student;
                    $interview = $placement->interview;

                    $name = $student->student_name ?? 'N/A';
                    $initials = collect(explode(' ', $name))
                        ->map(fn($n) => strtoupper(substr($n, 0, 1)))
                        ->join('');

                    // Get course name from various possible relationships
                    $courseName = 'N/A';
                    if ($student) {
                        // Try from course() HasOneThrough relationship
                        if ($student->course) {
                            $courseName = $student->course->course_name;
                        }
                        // Try from latest training
                        elseif ($student->trainings->isNotEmpty()) {
                            $latestTraining = $student->trainings->sortByDesc('created_at')->first();
                            $courseName = $latestTraining->course->course_name ?? 'N/A';
                        }
                        // Try from batch
                        elseif ($student->batch) {
                            $courseName = $student->batch->course->course_name ?? 'N/A';
                        }
                    }

                    return [
                        'id' => $placement->id,
                        'name' => $name,
                        'initials' => $initials,
                        'profile_image' => $student->profile_image_url ?? null,
                        'department' => $courseName,
                        'package' => $interview->package ?? 'N/A',
                        'company' => $interview->company_name ?? 'N/A',
                        'role' => $interview->job_role ?? 'N/A',
                        'selected_date' => Carbon::parse($placement->selected_date)->format('d M Y'),
                        'status' => $placement->status_text,
                    ];
                });

            // Upcoming Interviews List
            $upcomingInterviews = ScheduleInterview::where('branch_id', $user->branch_id)
                ->where('status', ScheduleInterview::STATUS_UPCOMING)
                ->where('date', '>=', Carbon::now()->toDateString())
                ->withCount(['placedStudents as selected_count' => function ($query) {
                    $query->whereIn('status', [
                        PlacedStudent::STATUS_SELECTED,
                        PlacedStudent::STATUS_SHORTLISTED
                    ]);
                }])
                ->with(['placedStudents.student.course'])
                ->orderBy('date', 'asc')
                ->take(10)
                ->get()
                ->map(function ($interview) {
                    // Get unique majors/courses from placed students
                    $majors = $interview->placedStudents
                        ->map(function ($placement) {
                            return $placement->student->course->course_name ?? null;
                        })
                        ->filter()
                        ->unique()
                        ->values()
                        ->toArray();

                    return [
                        'id' => $interview->id,
                        'status' => $interview->status_text,
                        'company' => $interview->company_name ?? 'N/A',
                        'role' => $interview->job_role ?? 'N/A',
                        'package' => $interview->package ?? 'N/A',
                        'date' => Carbon::parse($interview->date)->format('Y-m-d'),
                        'time' => $interview->formatted_time ?? 'N/A',
                        'majors' => $majors ?: ['General'],
                        'selected_count' => $interview->selected_count ?? 0,
                        'selected_text' => ($interview->selected_count ?? 0) . ' STUDENTS SELECTED',
                    ];
                });

            // Calculate growth percentages
            $calculateGrowth = function ($current, $previous) {
                if ($previous == 0) return $current > 0 ? 100 : 0;
                return round((($current - $previous) / $previous) * 100, 1);
            };

            return response()->json([
                'success' => true,
                'data' => [
                    'stats' => [
                        'total_interviews' => [
                            'current' => $totalInterviews,
                            'previous' => $previousTotalInterviews,
                            'growth' => $calculateGrowth($totalInterviews, $previousTotalInterviews),
                        ],
                        'total_placed' => [
                            'current' => $totalPlacedStudents,
                            'previous' => $previousTotalPlaced,
                            'growth' => $calculateGrowth($totalPlacedStudents, $previousTotalPlaced),
                        ],
                        'pending_alumni' => [
                            'current' => $totalPendingAlumni,
                            'previous' => $previousPendingAlumni,
                            'growth' => $calculateGrowth($totalPendingAlumni, $previousPendingAlumni),
                        ],
                        'placement_ratio' => [
                            'current' => $placementRatio,
                            'display' => $placementRatio . '%',
                        ],
                    ],
                    'placed_students' => $placedStudents,
                    'upcoming_interviews' => $upcomingInterviews,
                    'total_events' => $upcomingInterviews->count(),
                ],
            ], 200);

        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Error fetching placement dashboard data',
                'error' => $e->getMessage(),
                'file' => $e->getFile(),
                'line' => $e->getLine(),
            ], 500);
        }
    }

     public function dashboardTeams(Request $request)
    {
        try {
            $user = $request->user();
            $year = (int) $request->input('year', Carbon::now()->year);
            $month = (int) $request->input('month', Carbon::now()->month);

            $currentMonthStart = Carbon::createFromDate($year, $month, 1)->startOfMonth();
            $currentMonthEnd = Carbon::createFromDate($year, $month, 1)->endOfMonth();

            // Department IDs
            $DEPARTMENT_MARKETING = 2;
            $DEPARTMENT_SALES = 3;
            $DEPARTMENT_CRE = 4;
            $DEPARTMENT_TRAINER = 5;
            $DEPARTMENT_HR = 6;
            $DEPARTMENT_PLACEMENT = 7;

            // ─── 1. Staff Vs Active Students ────────────────────────────────
            // Get all trainers in the branch with their role
            $trainers = Staff::with('role_permissions')
                ->where('department_id', $DEPARTMENT_TRAINER)
                ->where('branch_ids', $user->branch_id)
                ->get();

            $staffData = $trainers->map(function ($trainer) use ($currentMonthStart, $currentMonthEnd) {
                // Get active students for this trainer
                $activeStudents = Student::whereHas('batch', function ($query) use ($trainer, $currentMonthStart, $currentMonthEnd) {
                    $query->where('trainer_id', $trainer->id)
                        ->where('start_date', '<=', $currentMonthEnd)
                        ->where('end_date', '>=', $currentMonthStart)
                        ->where('batches.status', 0);
                })
                ->where('students.status', 0)
                ->count();

                // Get initials for avatar
                $nameParts = explode(' ', $trainer->staff_name);
                $initials = '';
                foreach ($nameParts as $part) {
                    if (!empty($part)) {
                        $initials .= strtoupper(substr($part, 0, 1));
                    }
                }
                $initials = substr($initials, 0, 2);

                // Get role name from role_permissions relationship
                $roleName = $trainer->role_permissions ? $trainer->role_permissions->role_name : 'Trainer';

                return [
                    'id' => $trainer->staff_code ?? 'STF-' . str_pad($trainer->id, 3, '0', STR_PAD_LEFT),
                    'name' => $trainer->staff_name,
                    'avatar' => $initials,
                    'role' => $roleName,
                    'activeStudents' => $activeStudents,
                ];
            })->values();

            // ─── 2. Conversions Based on Staff (Sales Team) ──────────────
            $salesStaff = Staff::with('role_permissions')
                ->where('department_id', $DEPARTMENT_SALES)
                ->where('branch_ids', $user->branch_id)
                ->get();



            $salesData = $salesStaff->map(function ($staff) use ($user, $currentMonthStart, $currentMonthEnd) {
                // Get leads assigned to this staff
                $assignedLeads = Lead::where('branch_id', $user->branch_id)
                    ->where(function ($q) use ($user, $staff) {
                        $q->where('assign_to', $staff->id)
                            ->orWhere('created_by', $staff->id);
                    })
                    ->whereBetween('created_at', [$currentMonthStart, $currentMonthEnd])
                    ->count();

                // Get converted leads (status = 5 means converted)
                $converted = Lead::where('assign_to', $staff->id)
                    ->where('branch_id', $user->branch_id)
                    ->where('leads.status', 5)
                    ->whereBetween('created_at', [$currentMonthStart, $currentMonthEnd])
                    ->count();

                // Get call logs for this staff
                $callLogs = CallLog::where('staff_id', $staff->id)
                    ->where('branch_id', $user->branch_id)
                    ->whereBetween('call_enddate', [$currentMonthStart, $currentMonthEnd])
                    ->whereNotIn('lead_calllog.status', [2])
                    ->get();

                $currentMonth = Carbon::parse($currentMonthStart)->month;
                $currentYear = Carbon::parse($currentMonthStart)->year;

                $targetConversion = StaffKPI::where('staff_id', $staff->id)
                    ->where('month', $currentMonth)
                    ->where('year', $currentYear)
                    ->where('metric_name', 'No. of Conversions')
                    ->value('target');

                $outgoing = $callLogs->where('call_type', 'outgoing')->count();
                $incoming = $callLogs->where('call_type', 'incoming')->count();
                $missed = $callLogs->where('call_type', 'missed')->count();
                $notAnswered = $callLogs->where('call_type', 'not_answered')->count();
                $rejected = $callLogs->where('call_type', 'rejected')->count();

                // Get initials for avatar
                $nameParts = explode(' ', $staff->staff_name);
                $initials = '';
                foreach ($nameParts as $part) {
                    if (!empty($part)) {
                        $initials .= strtoupper(substr($part, 0, 1));
                    }
                }
                $initials = substr($initials, 0, 2);

                // Get role name from role_permissions relationship
                $roleName = $staff->role_permissions ? $staff->role_permissions->role_name : 'Sales Executive';

                return [
                    'id' => $staff->staff_code ?? 'STF-' . str_pad($staff->id, 3, '0', STR_PAD_LEFT),
                    'name' => $staff->staff_name,
                    'avatar' => $initials,
                    'role' => $roleName,
                    'target' => (int) $targetConversion,
                    'converted' => $converted,
                    'missed' => $missed,
                    'outgoing' => $outgoing,
                    'incoming' => $incoming,
                    'notAnswered' => $notAnswered,
                    'rejected' => $rejected,
                    'assigned_leads' => $assignedLeads,
                ];
            })->values();

            // ─── 3. Call Logs (All Staff) ──────────────────────────────────
            // Get all staff (both sales and trainers) for call logs with their role
            $allStaff = Staff::with('role_permissions')
                ->where('branch_ids', $user->branch_id)
                ->whereIn('department_id', [$DEPARTMENT_SALES , $DEPARTMENT_MARKETING,  $DEPARTMENT_CRE, $DEPARTMENT_HR, $DEPARTMENT_PLACEMENT ])
                ->get();

            $callLogsData = $allStaff->map(function ($staff) use ($user, $currentMonthStart, $currentMonthEnd) {
                // Get call logs for this staff
                $callLogs = CallLog::where('staff_id', $staff->id)
                    ->where('branch_id', $user->branch_id)
                    ->whereBetween('call_enddate', [$currentMonthStart, $currentMonthEnd])
                    ->whereNotIn('lead_calllog.status', [2])
                    ->get();

                $outgoing = $callLogs->where('call_type', 'outgoing')->count();
                $incoming = $callLogs->where('call_type', 'incoming')->count();
                $missed = $callLogs->where('call_type', 'missed')->count();
                $notAnswered = $callLogs->where('call_type', 'not_answered')->count();
                $rejected = $callLogs->where('call_type', 'rejected')->count();

                // Get initials for avatar
                $nameParts = explode(' ', $staff->staff_name);
                $initials = '';
                foreach ($nameParts as $part) {
                    if (!empty($part)) {
                        $initials .= strtoupper(substr($part, 0, 1));
                    }
                }
                $initials = substr($initials, 0, 2);

                // Get role name from role_permissions relationship
                $roleName = $staff->role_permissions ? $staff->role_permissions->role_name : 'Staff';

                return [
                    'id' => $staff->staff_code ?? 'STF-' . str_pad($staff->id, 3, '0', STR_PAD_LEFT),
                    'name' => $staff->staff_name,
                    'avatar' => $initials,
                    'role' => $roleName,
                    'outgoing' => $outgoing,
                    'incoming' => $incoming,
                    'missed' => $missed,
                    'notAnswered' => $notAnswered,
                    'rejected' => $rejected,
                    'converted' => 0, // Not applicable for all staff
                    'assigned_leads' => 0, // Not applicable for all staff
                ];
            })->values();

            return response()->json([
                'success' => true,
                'data' => [
                    'staff' => $staffData,
                    'salesStaff' => $salesData,
                    'callLogs' => $callLogsData,
                ],
            ], 200);

        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Error fetching teams dashboard data',
                'error' => $e->getMessage(),
                'file' => $e->getFile(),
                'line' => $e->getLine(),
            ], 500);
        }
    }
}
