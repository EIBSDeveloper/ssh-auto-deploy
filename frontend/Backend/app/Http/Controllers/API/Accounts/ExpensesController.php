<?php

namespace App\Http\Controllers\API\Accounts;

use App\Http\Controllers\Controller;
use App\Models\Expense;
use App\Models\ExpenseDocument;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Facades\Storage;

class ExpensesController extends Controller
{
    
    // public function expensesList(Request $request)
    // {
    //     try {
    //         $user = $request->user();
    //         $query = Expense::with('documents') // Load documents relationship
    //             ->where('branch_id', $user->branch_id);

    //         // Apply status filter
    //         if ($request->has('filter_type') && $request->filter_type) {
    //             $filterType = $request->filter_type;

    //             if ($filterType === 'pending') {
    //                 $query->where('status', 2)
    //                     ->where('date', '<', Carbon::now());
    //             } elseif ($filterType === 'paid') {
    //                 $query->where('status', 1)
    //                     ->where('date', '<', Carbon::now());
    //             } elseif ($filterType === 'total_expense') {
    //                 // All expenses - no additional filter
    //             }
    //         }

    //         // Search filter
    //         if ($request->filled('search')) {
    //             $search = $request->search;
    //             $query->where(function ($q) use ($search) {
    //                 $q->where('expense_name', 'like', "%{$search}%")
    //                 ->orWhere('category', 'like', "%{$search}%")
    //                 ->orWhere('amount', 'like', "%{$search}%")
    //                 ->orWhere('description', 'like', "%{$search}%");
    //             });
    //         }

    //         // Pagination
    //         $perPage = $request->per_page ?? 25;
    //         $expenses = $query->orderBy('date', 'desc')
    //                         ->orderBy('id', 'desc')
    //                         ->paginate($perPage);

    //         // Transform the data to include document URLs
    //         $expenses->getCollection()->transform(function ($expense) {
    //             // Add document URLs to each document
    //             if ($expense->documents) {
    //                 $expense->documents->transform(function ($doc) {
    //                     $doc->document_url = $doc->document_path ? asset('storage/' . $doc->document_path) : null;
    //                     return $doc;
    //                 });
    //             }

    //             // Also handle legacy document
    //             if ($expense->document) {
    //                 $expense->document_url = asset('storage/' . $expense->document);
    //             }

    //             return $expense;
    //         });

    //         // Get dashboard totals
    //         $totalExpense = Expense::where('branch_id', $user->branch_id)->sum('amount');
    //         $totalPaid = Expense::where('branch_id', $user->branch_id)->where('status', 1)->sum('amount');
    //         $totalPending = Expense::where('branch_id', $user->branch_id)->where('status', 2)->sum('amount');

    //         return response()->json([
    //             'status' => true,
    //             'data' => $expenses->items(),
    //             'pagination' => [
    //                 'current_page' => $expenses->currentPage(),
    //                 'per_page' => $expenses->perPage(),
    //                 'total' => $expenses->total(),
    //                 'last_page' => $expenses->lastPage(),
    //                 'from' => $expenses->firstItem(),
    //                 'to' => $expenses->lastItem(),
    //             ],
    //             'dashboard_totals' => [
    //                 'total_expense' => $totalExpense,
    //                 'total_paid' => $totalPaid,
    //                 'total_pending' => $totalPending,
    //             ]
    //         ], 200);

    //     } catch (\Exception $e) {
    //         return response()->json([
    //             'status' => false,
    //             'message' => 'Failed to fetch expenses',
    //             'error' => $e->getMessage()
    //         ], 500);
    //     }
    // }
    
    /**
     * Get expenses list with search and pagination
     */
    public function expensesList(Request $request)
    {
        try {
            $user = $request->user();
            $query = Expense::with('documents') // Remove 'category' from with
                ->where('branch_id', $user->branch_id);
 
            // Join with expenses_category to get category name
            $query->leftJoin('expenses_category', 'expenses.category', '=', 'expenses_category.id')
                ->select('expenses.*', 'expenses_category.name as category_name')->get();
 
            // Apply status filter
            if ($request->has('filter_type') && $request->filter_type) {
                $filterType = $request->filter_type;
 
                if ($filterType === 'pending') {
                    $query->where('expenses.status', 2)
                        ->where('expenses.date', '<', Carbon::now());
                } elseif ($filterType === 'paid') {
                    $query->where('expenses.status', 1)
                        ->where('expenses.date', '<', Carbon::now());
                } elseif ($filterType === 'total_expense') {
                    // All expenses - no additional filter
                }
            }
 
            // Search filter
            if ($request->filled('search')) {
                $search = $request->search;
                $query->where(function ($q) use ($search) {
                    $q->where('expenses.expense_name', 'like', "%{$search}%")
                    ->orWhere('expenses_category.name', 'like', "%{$search}%")
                    ->orWhere('expenses.amount', 'like', "%{$search}%")
                    ->orWhere('expenses.description', 'like', "%{$search}%");
                });
            }
 
            // Pagination
            $perPage = $request->per_page ?? 25;
            $expenses = $query->orderBy('expenses.date', 'desc')
                            ->orderBy('expenses.id', 'desc')
                            ->paginate($perPage);
 
            // Transform the data to include document URLs and category
            $expenses->getCollection()->transform(function ($expense) {
                // Add document URLs to each document
                if ($expense->documents) {
                    $expense->documents->transform(function ($doc) {
                        $doc->document_url = $doc->document_path ? asset('storage/' . $doc->document_path) : null;
                        return $doc;
                    });
                }
 
                // Also handle legacy document
                if ($expense->document) {
                    $expense->document_url = asset('storage/' . $expense->document);
                }
 
                // Keep category as string (not object)
                // If category_name exists from join, use it, otherwise fallback to existing category field
                // if (isset($expense->category_name)) {
                //     $expense->category = $expense->category_name;
 
                // }
 
                // Remove the temporary category_name from the response
                // unset($expense->category_name);
 
                return $expense;
            });
 
            // Get dashboard totals
            $totalExpense = Expense::where('branch_id', $user->branch_id)->sum('amount');
            $totalPaid = Expense::where('branch_id', $user->branch_id)->where('status', 1)->sum('amount');
            $totalPending = Expense::where('branch_id', $user->branch_id)->where('status', 2)->sum('amount');
 
            return response()->json([
                'status' => true,
                'data' => $expenses->items(),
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
     * Add new expense with multiple documents
     */
    public function expensesAdd(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'expense_name' => 'required|string|min:3|max:255',
            'category' => 'required|string',
            'amount' => 'required|numeric|min:0',
            'start_date' => 'required',
            'description' => 'nullable|string',
            'documents' => 'nullable|array',
            'documents.*' => 'file|mimes:pdf,doc,docx,xls,xlsx,ppt,pptx,jpg,jpeg,png|max:5120',
            // Keep legacy document field for backward compatibility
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
            $uploadedDocuments = [];

            // Parse date
            $parsedDate = $this->parseDate($request->start_date);

            // Create expense record first
            $expense = Expense::create([
                'expense_name' => ucfirst($request->expense_name),
                'category' => $request->category,
                'amount' => $request->amount,
                'date' => $parsedDate->format('Y-m-d'),
                'description' => $request->description,
                'branch_id' => $user->branch_id,
                'status' => 3,
                'created_by' => $user->staff_id ?? 0,
            ]);

            // Handle multiple documents
            if ($request->hasFile('documents')) {
                foreach ($request->file('documents') as $file) {
                    $document = $this->storeExpenseDocument($file, $expense->id, $user->staff_id);
                    if ($document) {
                        $uploadedDocuments[] = $document;
                    }
                }
            }

            // Handle legacy single document upload (backward compatibility)
            if ($request->hasFile('document')) {
                $file = $request->file('document');
                $document = $this->storeExpenseDocument($file, $expense->id, $user->staff_id, true);
                if ($document) {
                    $uploadedDocuments[] = $document;

                    // Also keep legacy fields for backward compatibility
                    $expense->update([
                        'document' => $document->document_path,
                        'document_name' => $document->document_name
                    ]);
                }
            }

            // Load documents for response
            $expense->load('documents');

            return response()->json([
                'status' => true,
                'message' => 'Expense created successfully',
                'data' => $expense,
                'documents' => $expense->all_documents
            ], 201);

        } catch (\Exception $e) {
            return response()->json([
                'status' => false,
                'message' => 'Failed to create expense',
                'error' => $e->getMessage()
            ], 500);
        }
    }


    /**
     * Get expense with documents
     */
    public function getExpense($id)
    {
        $expense = Expense::with('documents')->find($id);

        if (!$expense) {
            return response()->json([
                'status' => false,
                'message' => 'Expense not found'
            ], 404);
        }

        return response()->json([
            'status' => true,
            'data' => $expense,
            'documents' => $expense->all_documents
        ]);
    }

    /**
     * Delete a specific document from expense
     */
    public function deleteExpenseDocument($documentId)
    {
        try {
            $document = ExpenseDocument::find($documentId);

            if (!$document) {
                return response()->json([
                    'status' => false,
                    'message' => 'Document not found'
                ], 404);
            }

            // Delete file
            if (Storage::disk('public')->exists($document->document_path)) {
                Storage::disk('public')->delete($document->document_path);
            }

            $document->delete();

            return response()->json([
                'status' => true,
                'message' => 'Document deleted successfully'
            ]);
        } catch (\Exception $e) {
            return response()->json([
                'status' => false,
                'message' => 'Failed to delete document'
            ], 500);
        }
    }

    /**
     * Update expense with multiple documents
    */
    public function expensesUpdate(Request $request)
    {
        if ($request->has('date')) {
            try {
                $request->merge([
                    'date' => $this->parseDate($request->date)->format('Y-m-d'),
                ]);
            } catch (\Exception $e) {
                return response()->json([
                    'status' => false,
                    'errors' => ['date' => ['The date field must be a valid date.']]
                ], 422);
            }
        }
        
        $validator = Validator::make($request->all(), [
            'id' => 'required|exists:expenses,id',
            'expense_name' => 'required|string|min:3|max:255',
            'category' => 'required|string',
            'amount' => 'required|numeric|min:0',
            'date' => 'required',
            'description' => 'nullable|string',
            'documents' => 'nullable|array',
            'documents.*' => 'file|mimes:pdf,doc,docx,xls,xlsx,ppt,pptx,jpg,jpeg,png|max:5120',
            'delete_documents' => 'nullable|array',
            'delete_documents.*' => 'integer|exists:expense_documents,id',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'status' => false,
                'errors' => $validator->errors()
            ], 422);
        }

        try {
            $user = $request->user();
            $expense = Expense::find($request->id);

            if (!$expense) {
                return response()->json([
                    'status' => false,
                    'message' => 'Expense not found'
                ], 404);
            }

            // Delete specified documents
            if ($request->has('delete_documents')) {
                foreach ($request->delete_documents as $docId) {
                    $doc = ExpenseDocument::find($docId);
                    if ($doc && $doc->expense_id == $expense->id) {
                        // Delete file
                        if (Storage::disk('public')->exists($doc->document_path)) {
                            Storage::disk('public')->delete($doc->document_path);
                        }
                        $doc->delete();
                    }
                }
            }

            // Handle new document uploads
            if ($request->hasFile('documents')) {
                foreach ($request->file('documents') as $file) {
                    $this->storeExpenseDocument($file, $expense->id, $user->staff_id);
                }
            }

            // Parse date
            $parsedDate = $this->parseDate($request->date);

            // Update expense
            $expense->update([
                'expense_name' => ucfirst($request->expense_name),
                'category' => $request->category,
                'amount' => $request->amount,
                'date' => $parsedDate->format('Y-m-d'),
                'description' => $request->description,
                'updated_by' => $user->staff_id ?? 0,
            ]);

            // If there are documents and no legacy document, keep legacy fields
            if ($expense->documents()->count() > 0) {
                $primaryDoc = $expense->documents()->where('is_primary', true)->first();
                if ($primaryDoc) {
                    $expense->update([
                        'document' => $primaryDoc->document_path,
                        'document_name' => $primaryDoc->document_name
                    ]);
                } else {
                    // If no primary, use the first document
                    $firstDoc = $expense->documents()->first();
                    if ($firstDoc) {
                        $expense->update([
                            'document' => $firstDoc->document_path,
                            'document_name' => $firstDoc->document_name
                        ]);
                    }
                }
            }

            $expense->load('documents');

            return response()->json([
                'status' => true,
                'message' => 'Expense updated successfully',
                'data' => $expense,
                'documents' => $expense->all_documents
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
     * Store expense document
     */
    private function storeExpenseDocument($file, $expenseId, $staffId, $isPrimary = false)
    {
        try {
            $documentName = $file->getClientOriginalName();
            $extension = $file->getClientOriginalExtension();
            $folderPath = 'expenses/' . date('Y') . '/' . date('m');
            $fileName = time() . '_' . uniqid() . '_' . preg_replace('/[^a-zA-Z0-9._-]/', '_', $documentName);
            $documentPath = $file->storeAs($folderPath, $fileName, 'public');

            return ExpenseDocument::create([
                'expense_id' => $expenseId,
                'document_name' => $documentName,
                'document_path' => $documentPath,
                'document_type' => $extension,
                'file_size' => $file->getSize(),
                'uploaded_by' => $staffId,
                'is_primary' => $isPrimary
            ]);
        } catch (\Exception $e) {
            \Log::error('Failed to store expense document: ' . $e->getMessage());
            return null;
        }
    }

    /**
     * Parse date helper
     */
    private function parseDate($date)
    {
        if (is_string($date)) {
            try {
                return Carbon::parse($date);
            } catch (\Exception $e) {
                $date = preg_replace('/GMT.*$/', '', $date);
                return Carbon::parse(trim($date));
            }
        }
        return Carbon::parse($date);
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
