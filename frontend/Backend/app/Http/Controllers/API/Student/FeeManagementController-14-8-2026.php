<?php

namespace App\Http\Controllers\API\Student;

use App\Http\Controllers\Controller;
use App\Models\FeeManagement;
use App\Models\Student;
use App\Models\Training;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Validator;

class FeeManagementController extends Controller
{
    public function createSchedule(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'student_id' => 'required|exists:students,id',
            // 'payment_type' => 'required|in:emi,custom',
            'total_amount' => 'required|numeric|min:0',
            'interest_rate' => 'numeric|min:0|max:100',
            // 'emi_months' => 'required_if:payment_type,emi|integer|min:1',
            'installments' => 'required|array|min:1',
            'installments.*.due_date' => 'required|date',
            'installments.*.amount' => 'required|numeric|min:0',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'status' => false,
                'errors' => $validator->errors()
            ], 422);
        }

        DB::beginTransaction();

        try {
            $totalAmount = $request->total_amount;
            $interestRate = 18 ?? 0;
            $interestAmount = ($totalAmount * $interestRate) / 100;
            $totalPayable = $totalAmount + $interestAmount;
            $Training = Training::where('student_id',$request->student_id)->where('batch_id',$request->batch_id)->first();
            // Create schedule
            $schedule = FeeManagement::create([
                'student_id' => $request->student_id,
                'training_id' => $Training->id,
                'batch_id' => $request->batch_id,
                'type' => 'schedule',
                'payment_type' => 'custom',
                'total_amount' => $totalAmount,
                'interest_rate' => $interestRate,
                'emi_months' => $request->emi_months ?? 0,
                'total_payable' => $totalPayable,
                'schedule_status' => 'pending',
                'notes' => $request->notes,
                'created_by' => auth()->user()->staff_id ?? 1,
                'updated_by' => auth()->user()->staff_id ?? 1,
            ]);

            // Create installments
            foreach ($request->installments as $installmentData) {
                FeeManagement::create([
                    'student_id' => $request->student_id,
                    'training_id' => $Training->id,
                    'batch_id' => $request->batch_id,
                    'type' => 'installment',
                    'parent_id' => $schedule->id,
                    'due_date' => $installmentData['due_date'],
                    'amount' => $installmentData['amount'],
                    'paid_amount' => 0,
                    'installment_status' => 'pending',
                    'notes' => $installmentData['notes'] ?? null,
                    'created_by' => auth()->user()->staff_id ?? 1,
                    'updated_by' => auth()->user()->staff_id ?? 1,
                ]);
            }

            $student = Student::find($request->student_id);

            if ($student) {
                $student->schedule = 1;
                $student->save();  //  Use save() instead of update() for model instance
            }


            DB::commit();

            return response()->json([
                'status' => true,
                'message' => 'Fee schedule created successfully',
                'data' => $schedule->load('installments')
            ], 201);

        } catch (\Exception $e) {
            DB::rollback();
            return response()->json([
                'status' => false,
                'message' => 'Failed to create fee schedule: ' . $e->getMessage()
            ], 500);
        }
    }

    public function getStudentFeeSchedules($studentId)
    {
        $schedules = FeeManagement::with(['installments', 'training.batch'])
            ->where('student_id', $studentId)
            ->where('type', 'schedule')
            ->orderBy('created_at', 'desc')
            ->get();

        return response()->json([
            'status' => true,
            'data' => $schedules
        ]);
    }

    public function payInstallment(Request $request, $id)
    {
        $installment = FeeManagement::where('id', $id)
            ->where('type', 'installment')
            ->first();

        if (!$installment) {
            return response()->json([
                'status' => false,
                'message' => 'Installment not found'
            ], 404);
        }

        $validator = Validator::make($request->all(), [
            'amount' => 'required|numeric|min:0|max:' . ($installment->amount - $installment->paid_amount),
            'transaction_id' => 'nullable|string',
            'payment_date' => 'required|date'
        ]);

        if ($validator->fails()) {
            return response()->json([
                'status' => false,
                'errors' => $validator->errors()
            ], 422);
        }

        DB::beginTransaction();

        try {
            $newPaidAmount = $installment->paid_amount + $request->amount;
            $status = $newPaidAmount >= $installment->amount ? 'paid' : 'partial';

            $installment->update([
                'paid_amount' => $newPaidAmount,
                'installment_status' => $status,
                'paid_date' => $request->payment_date,
                'transaction_id' => $request->transaction_id,
                'updated_by' => auth()->id()
            ]);

            // Update schedule status
            $schedule = $installment->parent;
            if ($schedule) {
                $totalPaid = $schedule->installments->sum('paid_amount');

                if ($totalPaid >= $schedule->total_payable) {
                    $schedule->update(['schedule_status' => 'completed']);
                } elseif ($totalPaid > 0) {
                    $schedule->update(['schedule_status' => 'partial']);
                }
            }

            DB::commit();

            return response()->json([
                'status' => true,
                'message' => 'Payment recorded successfully',
                'data' => $installment->load('parent')
            ]);

        } catch (\Exception $e) {
            DB::rollback();
            return response()->json([
                'status' => false,
                'message' => 'Failed to record payment: ' . $e->getMessage()
            ], 500);
        }
    }
}
