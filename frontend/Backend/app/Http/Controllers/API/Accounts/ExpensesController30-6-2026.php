<?php

namespace App\Http\Controllers\API\Accounts;

use App\Http\Controllers\Controller;
use App\Models\Expense;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Facades\Storage;

class ExpensesController extends Controller
{
    /**
     * Get expenses list with search and pagination
     */
    public function expensesList(Request $request)
    {
        try {
            $user = $request->user();
            $query = Expense::where('branch_id', $user->branch_id);

            // Apply status filter
            if ($request->has('filter_type') && $request->filter_type) {
                $filterType = $request->filter_type;

                if ($filterType === 'pending') {
                    $query->where('status', 2)
                        ->where('date', '<', Carbon::now());
                } elseif ($filterType === 'paid') {
                    $query->where('status', 1)
                        ->where('date', '<', Carbon::now());
                } elseif ($filterType === 'total_expense') {
                    // All expenses - no additional filter
                }
            }

            // Search filter
            if ($request->filled('search')) {
                $search = $request->search;
                $query->where(function ($q) use ($search) {
                    $q->where('expense_name', 'like', "%{$search}%")
                    ->orWhere('category', 'like', "%{$search}%")
                    ->orWhere('amount', 'like', "%{$search}%")
                    ->orWhere('description', 'like', "%{$search}%");
                });
            }

            // Pagination
            $perPage = $request->per_page ?? 25;
            $expenses = $query->orderBy('date', 'desc')
                            ->orderBy('id', 'desc')
                            ->paginate($perPage);

            // Get dashboard totals
            $totalExpense = Expense::where('branch_id', $user->branch_id)->sum('amount');
            $totalPaid = Expense::where('branch_id', $user->branch_id)->where('status', 1)->sum('amount');
            $totalPending = Expense::where('branch_id', $user->branch_id)->where('status', 2)->sum('amount');

            return response()->json([
                'status' => true,
                'data' => $expenses->items(), // document_url will be automatically included
                'pagination' => [
                    'current_page' => $expenses->currentPage(),
                    'per_page' => $expenses->perPage(),
                    'total' => $expenses->total(),
                    'last_page' => $expenses->lastPage(),
                    'from' => $expenses->firstItem(),
                    'to' => $expenses->lastItem(),
                ],
                'dashboard_totals' => [
                    'total_expense' => $totalExpense,
                    'total_paid' => $totalPaid,
                    'total_pending' => $totalPending,
                ]
            ], 200);

        } catch (\Exception $e) {
            return response()->json([
                'status' => false,
                'message' => 'Failed to fetch expenses',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Add new expense
     */
    public function expensesAdd(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'expense_name' => 'required|string|min:3|max:255',
            'category' => 'required|string',
            'amount' => 'required|numeric|min:0',
            'start_date' => 'required',
            'description' => 'nullable|string',
            'document' => 'nullable|file|mimes:pdf,doc,docx,xls,xlsx,ppt,pptx,jpg,jpeg,png|max:5120',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'status' => false,
                'errors' => $validator->errors()
            ], 422);
        }

        try {
            $user = $request->user();

            // Handle file upload
            $documentPath = null;
            $documentName = null;

            if ($request->hasFile('document')) {
                $file = $request->file('document');
                $documentName = $file->getClientOriginalName();
                $folderPath = 'expenses/' . date('Y') . '/' . date('m');
                $fileName = time() . '_' . uniqid() . '_' . preg_replace('/[^a-zA-Z0-9._-]/', '_', $documentName);
                $documentPath = $file->storeAs($folderPath, $fileName, 'public');
            }

            // Parse date - handle multiple formats
            $date = $request->start_date;

            // If it's a string like "Sat Jun 20 2026 00:00:00 GMT+0530"
            if (is_string($date)) {
                // Try to parse with Carbon
                try {
                    $parsedDate = Carbon::parse($date);
                } catch (\Exception $e) {
                    // If Carbon fails, try DateTime
                    try {
                        $datetime = new \DateTime($date);
                        $parsedDate = Carbon::instance($datetime);
                    } catch (\Exception $e2) {
                        // If all fails, try to extract date from string
                        $date = preg_replace('/GMT.*$/', '', $date);
                        $parsedDate = Carbon::parse(trim($date));
                    }
                }
            } else {
                $parsedDate = Carbon::parse($date);
            }

            $expense = Expense::create([
                'expense_name' => ucfirst($request->expense_name),
                'category' => $request->category,
                'amount' => $request->amount,
                'date' => $parsedDate->format('Y-m-d'),
                'description' => $request->description,
                'document' => $documentPath,
                'document_name' => $documentName,
                'branch_id' => $user->branch_id,
                'status' => 3,
                'created_by' => $user->staff_id ?? 0,
            ]);

            return response()->json([
                'status' => true,
                'message' => 'Expense created successfully',
                'data' => $expense,
                'document_url' => $documentPath ? asset('storage/' . $documentPath) : null,
                'document_name' => $documentName
            ], 201);

        } catch (\Exception $e) {
            // Delete uploaded file if expense creation fails
            if (isset($documentPath) && Storage::disk('public')->exists($documentPath)) {
                Storage::disk('public')->delete($documentPath);
            }

            return response()->json([
                'status' => false,
                'message' => 'Failed to create expense',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Update expense
     */
    public function expensesUpdate(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'id' => 'required|exists:expenses,id',
            'expense_name' => 'required|string|min:3|max:255',
            'category' => 'required|string',
            'amount' => 'required|numeric|min:0',
            'date' => 'required|date',
            'description' => 'nullable|string',
            'document' => 'nullable|file|mimes:pdf,doc,docx,xls,xlsx,ppt,pptx,jpg,jpeg,png|max:5120',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'status' => false,
                'errors' => $validator->errors()
            ], 422);
        }

        try {
            $user = $request->user();
            $id = $request->id;

            $expense = Expense::find($id);

            if (!$expense) {
                return response()->json([
                    'status' => false,
                    'message' => 'Expense not found'
                ], 404);
            }

            // Handle file upload
            $documentPath = $expense->document; // Keep existing document by default
            $documentName = $expense->document_name;

            if ($request->hasFile('document')) {
                // Delete old document if exists
                if ($expense->document && Storage::disk('public')->exists($expense->document)) {
                    Storage::disk('public')->delete($expense->document);
                }

                $file = $request->file('document');
                $documentName = $file->getClientOriginalName();
                $folderPath = 'expenses/' . date('Y') . '/' . date('m');
                $fileName = time() . '_' . uniqid() . '_' . preg_replace('/[^a-zA-Z0-9._-]/', '_', $documentName);
                $documentPath = $file->storeAs($folderPath, $fileName, 'public');
            }

            // Parse date
            $date = $request->date;
            if (is_string($date)) {
                try {
                    $parsedDate = Carbon::parse($date);
                } catch (\Exception $e) {
                    $date = preg_replace('/GMT.*$/', '', $date);
                    $parsedDate = Carbon::parse(trim($date));
                }
            } else {
                $parsedDate = Carbon::parse($date);
            }

            $expense->update([
                'expense_name' => ucfirst($request->expense_name),
                'category' => $request->category,
                'amount' => $request->amount,
                'date' => $parsedDate->format('Y-m-d'),
                'description' => $request->description,
                'document' => $documentPath,
                'document_name' => $documentName,
                'updated_by' => $user->staff_id ?? 0,
            ]);

            return response()->json([
                'status' => true,
                'message' => 'Expense updated successfully',
                'data' => $expense,
                'document_url' => $documentPath ? asset('storage/' . $documentPath) : null,
            ], 200);

        } catch (\Exception $e) {
            return response()->json([
                'status' => false,
                'message' => 'Failed to update expense',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Update expense status
     */
    public function expensesStatusUpdate(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'id' => 'required|exists:expenses,id',
            'status' => 'required|in:1,2,3' // 1=Paid, 2=Pending, 3=Requested
        ]);

        if ($validator->fails()) {
            return response()->json([
                'status' => false,
                'errors' => $validator->errors()
            ], 422);
        }

        try {
            $expense = Expense::find($request->id);
            $user = $request->user();

            if (!$expense) {
                return response()->json([
                    'status' => false,
                    'message' => 'Expense not found'
                ], 404);
            }

            $expense->update([
                'status' => $request->status,
                'updated_by' => $user->staff_id ?? 1
            ]);

            return response()->json([
                'status' => true,
                'message' => 'Expense status updated successfully',
                'data' => $expense
            ], 200);

        } catch (\Exception $e) {
            return response()->json([
                'status' => false,
                'message' => 'Failed to update status',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Delete expense
     */
    public function expensesDelete(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'id' => 'required|exists:expenses,id'
        ]);

        if ($validator->fails()) {
            return response()->json([
                'status' => false,
                'errors' => $validator->errors()
            ], 422);
        }

        try {
            $expense = Expense::find($request->id);

            if (!$expense) {
                return response()->json([
                    'status' => false,
                    'message' => 'Expense not found'
                ], 404);
            }

            $expense->delete();

            return response()->json([
                'status' => true,
                'message' => 'Expense deleted successfully'
            ], 200);

        } catch (\Exception $e) {
            return response()->json([
                'status' => false,
                'message' => 'Failed to delete expense',
                'error' => $e->getMessage()
            ], 500);
        }
    }
}

// ALTER TABLE `expenses` ADD `document` TEXT NULL DEFAULT NULL AFTER `description`;
// ALTER TABLE `expenses` ADD `document_name` TEXT NULL DEFAULT NULL AFTER `document`;
