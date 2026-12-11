<?php

namespace App\Http\Controllers\API\Accounts;

use App\Http\Controllers\Controller;
use App\Models\FeeManagement;
use App\Models\Student;
use App\Models\Training;
use App\Models\Transaction;
use App\Models\PaymentMode;
use App\Models\Branch;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Validator;

class PaymentController extends Controller
{

    public function paymentList(Request $request)
    {
         $user = $request->user();
        // Get current month by default
        $currentMonth = Carbon::now()->format('Y-m');
        $selectedMonth = $request->month ?? $currentMonth;
        $filterType = $request->filter_type;

        // Parse selected month
        $year = substr($selectedMonth, 0, 4);
        $month = substr($selectedMonth, 5, 2);

        // Initialize response data
        $formattedTransactions = [];
        $dashboardData = [];

        // For collected and all - use Transactions
        // For upcoming and overdue - use FeeManagement
        if ($filterType === 'upcoming' || $filterType === 'overdue') {
            // Query from FeeManagement for upcoming/overdue
            $query = FeeManagement::with(['student'])
                ->where('type', 'installment')
                ->whereHas('student', function ($q) use ($user) {
                    $q->where('branch_id', $user->branch_id);
                });

            // Apply status filter
            if ($filterType === 'upcoming') {
                $query->where('installment_status', 'pending')
                      ->where('due_date', '>', Carbon::now());
            } elseif ($filterType === 'overdue') {
                $query->where(function($q) {
                    $q->where('installment_status', 'overdue')
                      ->orWhere(function($sub) {
                          $sub->where('installment_status', 'pending')
                              ->where('due_date', '<', Carbon::now());
                      });
                });
            }

            // Apply month filter to due_date
            if ($selectedMonth === 'current_month') {
                $query->whereMonth('due_date', Carbon::now()->month)
                      ->whereYear('due_date', Carbon::now()->year);
            } elseif ($selectedMonth !== 'over_all') {
                $query->whereYear('due_date', $year)
                      ->whereMonth('due_date', $month);
            }

            // Search filter for FeeManagement
            if ($request->filled('search')) {
                $search = $request->search;
                $query->whereHas('student', function ($s) use ($search) {
                    $s->where('student_name', 'like', "%{$search}%")
                      ->orWhere('std_id', 'like', "%{$search}%")
                      ->orWhere('student_mobile', 'like', "%{$search}%");
                });
            }

            // Pagination
            $perPage = $request->per_page ?? 10;
            $feeManagements = $query->orderBy('due_date', 'desc')
                ->paginate($perPage);

            // Format FeeManagement data as transactions
            $formattedTransactions = $feeManagements->map(function($fee) {
                return [
                    'id' => $fee->id,
                    'receipt_no' => '-',
                    'student' => [
                        'id' => $fee->student->id ?? null,
                        'name' => $fee->student->student_name ?? 'N/A',
                        'std_id' => $fee->student->std_id ?? 'N/A',
                        'avatar' => $fee->student->image ?? null,
                    ],
                    'amount' => (float)$fee->amount,
                    'method' => 'Pending',
                    'date' => $fee->due_date,
                    'status' => $fee->installment_status === 'pending' && Carbon::parse($fee->due_date)->isPast() ? 'overdue' : 'upcoming',
                ];
            });

            $paginationData = [
                'current_page' => $feeManagements->currentPage(),
                'per_page' => $feeManagements->perPage(),
                'total' => $feeManagements->total(),
                'last_page' => $feeManagements->lastPage(),
                'from' => $feeManagements->firstItem(),
                'to' => $feeManagements->lastItem(),
            ];

        } else {
            // Query from Transactions for collected/all
            $query = Transaction::with(['student','mode'])
                ->where('type', 'credit')
                ->where('status', 'completed')
                ->whereHas('student', function ($q) use ($user) {
                    $q->where('branch_id', $user->branch_id);
                });

            // Apply month filter
            if ($selectedMonth === 'current_month') {
                $query->whereMonth('transaction_date', Carbon::now()->month)
                      ->whereYear('transaction_date', Carbon::now()->year);
            } elseif ($selectedMonth !== 'over_all') {
                $query->whereYear('transaction_date', $year)
                      ->whereMonth('transaction_date', $month);
            }

            // Search filter
            if ($request->filled('search')) {
                $search = $request->search;
                $query->where(function ($q) use ($search) {
                    $q->where('invoice_no', 'like', "%{$search}%")
                      ->orWhereHas('student', function ($s) use ($search) {
                          $s->where('student_name', 'like', "%{$search}%")
                            ->orWhere('std_id', 'like', "%{$search}%")
                            ->orWhere('student_mobile', 'like', "%{$search}%");
                      });
                });
            }

            // Pagination
            $perPage = $request->per_page ?? 10;
            $transactions = $query->orderBy('transaction_date', 'desc')
                ->paginate($perPage);

            // Format transactions
            $formattedTransactions = $transactions->map(function($transaction) {
                return [
                    'id' => $transaction->id,
                    'receipt_no' => $transaction->invoice_no,
                    'student' => [
                        'id' => $transaction->student->id ?? null,
                        'name' => $transaction->student->student_name ?? 'N/A',
                        'std_id' => $transaction->student->std_id ?? 'N/A',
                        'avatar' => $transaction->student->image ?? null,
                    ],
                    'amount' => (float)$transaction->credit,
                    'method' => ucfirst($transaction->mode->name),
                    'date' => $transaction->transaction_date,
                    'status' => 'paid',
                ];
            });

            $paginationData = [
                'current_page' => $transactions->currentPage(),
                'per_page' => $transactions->perPage(),
                'total' => $transactions->total(),
                'last_page' => $transactions->lastPage(),
                'from' => $transactions->firstItem(),
                'to' => $transactions->lastItem(),
            ];
        }

        // Dashboard calculations
        // Total Collected (from Transactions)
        $totalCollected = Transaction::where('type', 'credit')
            ->where('status', 'completed')
            ->where('branch_id', $user->branch_id)
            ->when($selectedMonth !== 'over_all', function($q) use ($year, $month, $selectedMonth) {
                if ($selectedMonth === 'current_month') {
                    $q->whereMonth('transaction_date', Carbon::now()->month)
                      ->whereYear('transaction_date', Carbon::now()->year);
                } else {
                    $q->whereYear('transaction_date', $year)
                      ->whereMonth('transaction_date', $month);
                }
            })
            ->sum('credit');

        // Total Upcoming (from FeeManagement)
        $totalUpcoming = FeeManagement::with(['student'])->where('type', 'installment')
            ->where('installment_status', 'pending')
            ->where('due_date', '>', Carbon::now())
            ->whereHas('student', function ($q) use ($user) {
                $q->where('branch_id', $user->branch_id);
            })
            ->when($selectedMonth !== 'over_all', function($q) use ($year, $month, $selectedMonth) {
                if ($selectedMonth === 'current_month') {
                    $q->whereMonth('due_date', Carbon::now()->month)
                      ->whereYear('due_date', Carbon::now()->year);
                } else {
                    $q->whereYear('due_date', $year)
                      ->whereMonth('due_date', $month);
                }
            })
            ->sum('amount');

        // Total Overdue (from FeeManagement)
        $totalOverdue = FeeManagement::with(['student'])->where('type', 'installment')
            ->where(function($q) {
                $q->where('installment_status', 'overdue')
                  ->orWhere(function($sub) {
                      $sub->where('installment_status', 'pending')
                          ->where('due_date', '<', Carbon::now());
                  });
            })
              ->whereHas('student', function ($q) use ($user) {
                $q->where('branch_id', $user->branch_id);
            })
            ->when($selectedMonth !== 'over_all', function($q) use ($year, $month, $selectedMonth) {
                if ($selectedMonth === 'current_month') {
                    $q->whereMonth('due_date', Carbon::now()->month)
                      ->whereYear('due_date', Carbon::now()->year);
                } else {
                    $q->whereYear('due_date', $year)
                      ->whereMonth('due_date', $month);
                }
            })
             ->whereHas('student', function ($q) use ($user) {
                $q->where('branch_id', $user->branch_id);
            })
            ->sum('amount');

        // Overall total (all time)
        $overAllTotal = Transaction::with(['student'])->where('type', 'credit')
            ->whereHas('student', function ($q) use ($user) {
                $q->where('branch_id', $user->branch_id);
            })
            ->where('status', 'completed')
            ->sum('credit');

        $dashboardData = [
            'total_collected' => (float)$totalCollected,
            'total_upcoming' => (float)$totalUpcoming,
            'total_overdue' => (float)$totalOverdue,
            'over_all' => (float)$overAllTotal,
        ];

        return response()->json([
            'status' => true,
            'message' => 'Payment list retrieved successfully',
            'data' => [
                'transactions' => $formattedTransactions,
                'dashboard' => $dashboardData,
                'pagination' => $paginationData
            ]
        ], 200);
    }
     private function getPaymentStatus($transaction)
    {
        // Check if there's any related overdue fee management
        $feeManagement = FeeManagement::where('transaction_id', $transaction->id)->first();

        if ($feeManagement) {
            if ($feeManagement->installment_status === 'paid') {
                return 'paid';
            } elseif ($feeManagement->installment_status === 'overdue') {
                return 'overdue';
            }
        }

        // Default status based on transaction date
        $transactionDate = Carbon::parse($transaction->transaction_date);
        if ($transactionDate->addDays(30)->isPast()) {
            return 'completed';
        }

        return 'paid';
    }

    public function paymentMode()
    {

      $PaymentMode = PaymentMode::where('status', 0)->select('name','id')->get();

        if (!$PaymentMode) {
            return response()->json([
                'status' => false,
                'message' => 'Payment Mode Not found'
            ], 401);
        }

        return response()->json([
            'status'  =>  200,
            'message' => 'Payment Mode List successful',
            'data'    =>  $PaymentMode
        ], 200);
    }

     public function StudentPendingList(Request $request)
    {
        $user = $request->user();

        // Get students with overdue payments or pending installments
        $students = Student::where('status', 0)
            ->where('branch_id', $user->branch_id)
            // ->whereNotNull('due_date')
            ->with(['latestTraining', 'feeManagement' => function($query) {
                $query->where('installment_status', 'pending')
                    ->orWhere('installment_status', 'overdue');

            }])
            ->get()
            ->map(function($student) {
                // Get overdue fee management records
                $overdueFees = $student->feeManagement->filter(function($fee) {
                    return $fee->installment_status === 'overdue' ||
                           ($fee->installment_status === 'pending');
                });

                $totalOverdue = $overdueFees->sum('amount');

                return [
                    'id' => $student->id,
                    'name' => $student->student_name,
                    'std_id' => $student->std_id,
                    'total_overdue' => $totalOverdue,
                    'overdue_count' => $overdueFees->count(),
                ];
            });

        return response()->json([
            'status' => true,
            'message' => 'Student List retrieved successfully',
            'data' => $students
        ], 200);
    }

    public function StudentCollectPay(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'student_id' => 'required|exists:students,id',
            'payment_mode' => 'required',
            'pay_amount' => 'required|numeric|min:1',
            'transaction_id' => 'nullable|string',
            'remarks' => 'nullable|string',
            'payment_date' => 'nullable|date',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'status' => false,
                'errors' => $validator->errors()
            ], 422);
        }

        DB::beginTransaction();

        try {
            $user = $request->user();
            $student = Student::findOrFail($request->student_id);

            // Get the latest training record
            $training = Training::where('student_id', $student->id)
                ->latest()
                ->first();

            if (!$training) {
                throw new \Exception("No training record found for this student");
            }

            // Get overdue fee management records
            $overdueFees = FeeManagement::where('student_id', $student->id)
                ->where(function($query) {
                    $query->where('installment_status', 'overdue')
                        ->orWhere(function($q) {
                            $q->where('installment_status', 'pending');
                            //   ->where('due_date', '<', now());
                        });
                })
                ->orderBy('due_date', 'asc')
                ->get();

            if ($overdueFees->isEmpty()) {
                throw new \Exception("No overdue payments found for this student");
            }

            $remainingAmount = $request->pay_amount;
            $updatedInstallments = [];

            // Update fee management records
            foreach ($overdueFees as $fee) {
                if ($remainingAmount <= 0) break;

                $dueAmount = $fee->amount - $fee->paid_amount;
                $amountToPay = min($remainingAmount, $dueAmount);
                $newPaidAmount = $fee->paid_amount + $amountToPay;

                // Determine new status
                $status = 'pending';
                if ($newPaidAmount >= $fee->amount) {
                    $status = 'paid';
                } elseif ($newPaidAmount > 0) {
                    $status = 'partial';
                }

                // Update fee management
                $fee->update([
                    'paid_amount' => $newPaidAmount,
                    'installment_status' => $status,
                    'paid_date' => $request->payment_date ?? now(),
                    'transaction_id' => $request->transaction_id,
                    'updated_by' => $user->staff_id ?? 1,
                ]);

                $updatedInstallments[] = $fee;
                $remainingAmount -= $amountToPay;
            }

            // Calculate total paid amount from all fee management records
            $totalPaid = FeeManagement::where('student_id', $student->id)->sum('paid_amount');
            $totalFee = FeeManagement::where('student_id', $student->id)
                ->where('type', 'schedule')
                ->sum('total_payable');
            $balanceAmount = $totalFee - $totalPaid;

            // Update training record
            $training->update([
                'fees_paid' => $totalPaid,
                'balance_amount' => $balanceAmount,
                'payment_mode' => $request->payment_mode,
                'updated_by' => $user->staff_id ?? 1,
                'status' => $balanceAmount <= 0 ? 'completed' : ($totalPaid > 0 ? 'active' : 'pending_payment'),
            ]);

            // Generate invoice number
            $invoiceNumber = $this->generateInvoiceNumber($student->branch_id);

            // Create transaction for payment
            $transaction = Transaction::create([
                'branch_id' => $student->branch_id,
                'type' => 'credit',
                'source_type' => 'training',
                'source_id' => $training->id,
                'student_id' => $student->id,
                'total' => $request->pay_amount,
                'credit' => $request->pay_amount,
                'debit' => 0,
                'invoice_no' => $invoiceNumber,
                'payment_mode' => $request->payment_mode,
                'transaction_id' => $request->transaction_id,
                'remarks' => $request->remarks,
                'transaction_date' => $request->payment_date ?? now(),
                'created_by' => $user->staff_id ?? 1,
                'status' => 'completed'
            ]);

            DB::commit();

            return response()->json([
                'status' => true,
                'message' => 'Payment collected successfully',
                'data' => [
                    'student' => $student,
                    'training' => $training,
                    'transaction' => $transaction,
                    'updated_installments' => $updatedInstallments,
                    'total_paid' => $totalPaid,
                    'balance_amount' => $balanceAmount
                ]
            ], 200);

        } catch (\Exception $e) {
            DB::rollBack();
            return response()->json([
                'status' => false,
                'message' => 'Failed to process payment: ' . $e->getMessage()
            ], 500);
        }
    }

    public function getStudentFeeDetails($studentId)
    {
        $student = Student::findOrFail($studentId);

        $feeManagement = FeeManagement::where('student_id', $studentId)
            ->with(['installments'])
            ->whereNotNull('due_date')
            ->orderBy('due_date', 'asc')
            ->get();

        $overdueFees = $feeManagement->filter(function($fee) {
            return in_array($fee->installment_status, ['overdue', 'pending']);
        });

        //  get first overdue (earliest due_date because already sorted)
        $nextOverdue = $overdueFees->first();

        //  single overdue amount (not sum)
        $totalOverdue = $nextOverdue ? $nextOverdue->amount : 0;
        $totalPaid = $feeManagement->sum('paid_amount');
        $totalDue = $feeManagement->where('type', 'schedule')->sum('total_payable') - $totalPaid;

        return response()->json([
            'status' => true,
            'data' => [
                'student' => [
                    'id' => $student->id,
                    'name' => $student->student_name,
                    'std_id' => $student->std_id,
                ],
                'fee_management' => $feeManagement,
                'overdue_fees' => $overdueFees,
                'total_overdue' => $totalOverdue,
                'total_paid' => $totalPaid,
                'total_due' => $totalDue,
            ]
        ]);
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
            $parts = explode('/', $lastInvoice->invoice_no);
            $lastNumber = end($parts);
            $newNumber = str_pad((int)$lastNumber + 1, 4, '0', STR_PAD_LEFT);
        } else {
            $newNumber = '0001';
        }

        return "INV/{$branchCode}/{$year}/{$month}/{$newNumber}";
    }



}
