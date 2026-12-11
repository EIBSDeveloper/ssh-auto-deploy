<?php

namespace App\Http\Controllers\API\Inventory;

use App\Http\Controllers\Controller;
use Illuminate\Support\Facades\Validator;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use App\Models\MaterialStock;
use App\Models\MaterialAssign;
use App\Models\Supplier;
use App\Models\Unit;
use App\Models\CourseCategeory;
use Carbon\Carbon;
use App\Models\StockTransaction;
use App\Traits\StockManagementTrait;
use Illuminate\Support\Facades\Log;

class StockController extends Controller
{

    use StockManagementTrait;

    public function listStockInOut(Request $request)
    {
        try {
            $user = $request->user();
            $branch_id = $user->branch_id ?? null;

            $query = MaterialAssign::with([
                'student.batch.course',
                'materialStock'
            ])->where('branch_id', $branch_id)
            ->whereNotNull('material_stock_id');

            if ($request->filled('search')) {
                $search = $request->search;
                $query->where(function ($q) use ($search) {
                    $q->whereHas('materialStock', function ($ms) use ($search) {
                        $ms->where('name', 'like', "%{$search}%");
                    })->orWhereHas('student', function ($s) use ($search) {
                        $s->where('student_name', 'like', "%{$search}%");
                    });
                });
            }

            $assignments = $query->orderBy('updated_at', 'desc')->get();

            // Group by batch AND material
            $batchStockData = $assignments
                ->groupBy(fn ($item) => $item->student?->batch?->id . '_' . $item->material_stock_id)
                ->map(function ($items, $key) {
                    $first = $items->first();
                    $materialStock = $first->materialStock;

                    // stock_out = count of assigned (status 0)
                    $stockOut = $items->where('status', 0)->count();

                    // stock_in = stock_count from material_stock
                    $stockIn = $materialStock ? $materialStock->stock_count : 0;

                    // consumed = stock_out
                    $consumed = $stockOut;

                    return [
                        'id' => $key,
                        'batch' => [
                            'id' => $first->student?->batch?->id,
                            'name' => $first->student?->batch?->batch_name ?? 'N/A',
                        ],
                        'course' => [
                            'name' => $first->student?->batch?->course?->course_name ?? 'N/A',
                        ],
                        'material' => [
                            'id' => $materialStock?->id,
                            'name' => $materialStock?->name ?? 'N/A',
                            'category' => $materialStock?->category?->name ?? 'N/A',
                            'unit' => $materialStock?->unit?->name ?? 'pcs',
                        ],
                        'stock_count' => $stockIn,
                        'student_count' => $items->pluck('student_id')->unique()->count(),
                        'stock_in' => $stockIn,
                        'stock_out' => $stockOut,
                        'consumed' => $consumed,
                        'last_updated' => $items->max('updated_at'),
                    ];
                })
                ->values();

            // Calculate summary - get unique materials sum for stock_in
            $uniqueMaterials = $assignments->unique('material_stock_id');
            $totalStockIn = $uniqueMaterials->sum(function ($item) {
                return $item->materialStock->stock_count ?? 0;
            });

            $summary = [
                'total_stock_out' => $batchStockData->sum('stock_out'),
                'total_stock_in' => $totalStockIn,
                'total_consumed' => $batchStockData->sum('consumed'),
            ];

            return response()->json([
                'success' => true,
                'message' => 'Stock in/out data retrieved successfully',
                'data' => $batchStockData,
                'summary' => $summary,
            ], 200);

        } catch (\Exception $e) {
            \Log::error('Error in listStockInOut: ' . $e->getMessage());
            return response()->json([
                'success' => false,
                'message' => 'Error fetching stock data: ' . $e->getMessage()
            ], 500);
        }
    }
    //  public function listStockInOut(Request $request)
    // {
    //     try {
    //         $user = $request->user();
    //         $branch_id = $user->branch_id ?? null;

    //         $query = MaterialAssign::with([
    //             'student.batch.course',
    //             'materialStock'
    //         ])->where('branch_id', $branch_id)
    //         ->whereNotNull('material_stock_id');

    //         if ($request->filled('search')) {
    //             $search = $request->search;
    //             $query->where(function ($q) use ($search) {
    //                 $q->whereHas('materialStock', function ($ms) use ($search) {
    //                     $ms->where('name', 'like', "%{$search}%");
    //                 })->orWhereHas('student', function ($s) use ($search) {
    //                     $s->where('student_name', 'like', "%{$search}%");
    //                 });
    //             });
    //         }

    //         $assignments = $query->orderBy('updated_at', 'desc')->get();

    //         // Group by batch AND material
    //         $batchStockData = $assignments
    //             ->groupBy(fn ($item) => $item->student?->batch?->id . '_' . $item->material_stock_id)
    //             ->map(function ($items, $key) {
    //                 $first = $items->first();
    //                 $materialStock = $first->materialStock;

    //                 // stock_out = count of assigned (status 0)
    //                 $stockOut = $items->where('status', 0)->count();

    //                 // Get total stock IN from transactions
    //                 $stockIn = 0;
    //                 if ($materialStock) {
    //                     $stockIn = StockTransaction::where('material_stock_id', $materialStock->id)
    //                         ->where('transaction_type', 'IN')
    //                         ->sum('quantity_change');
    //                 }

    //                 // consumed = stock_out
    //                 $consumed = $stockOut;

    //                 // Get current stock balance
    //                 $currentStock = $materialStock ? $materialStock->stock_count : 0;

    //                 return [
    //                     'id' => $key,
    //                     'batch' => [
    //                         'id' => $first->student?->batch?->id,
    //                         'name' => $first->student?->batch?->batch_name ?? 'N/A',
    //                     ],
    //                     'course' => [
    //                         'name' => $first->student?->batch?->course?->course_name ?? 'N/A',
    //                     ],
    //                     'material' => [
    //                         'id' => $materialStock?->id,
    //                         'name' => $materialStock?->name ?? 'N/A',
    //                         'category' => $materialStock?->category?->name ?? 'N/A',
    //                         'unit' => $materialStock?->unit?->name ?? 'pcs',
    //                     ],
    //                     'stock_count' => $currentStock,
    //                     'student_count' => $items->pluck('student_id')->unique()->count(),
    //                     'stock_in' => $stockIn,
    //                     'stock_out' => $stockOut,
    //                     'consumed' => $consumed,
    //                     'last_updated' => $items->max('updated_at'),
    //                 ];
    //             })
    //             ->values();

    //         // Calculate summary - get unique materials sum for stock_in
    //         $uniqueMaterials = $assignments->unique('material_stock_id');
    //         $totalStockIn = $uniqueMaterials->sum(function ($item) {
    //             return StockTransaction::where('material_stock_id', $item->material_stock_id)
    //                 ->where('transaction_type', 'IN')
    //                 ->sum('quantity_change');
    //         });

    //         $summary = [
    //             'total_stock_out' => $batchStockData->sum('stock_out'),
    //             'total_stock_in' => $totalStockIn,
    //             'total_consumed' => $batchStockData->sum('consumed'),
    //             'total_current_stock' => $uniqueMaterials->sum(function ($item) {
    //                 return $item->materialStock->stock_count ?? 0;
    //             }),
    //         ];

    //         return response()->json([
    //             'success' => true,
    //             'message' => 'Stock in/out data retrieved successfully',
    //             'data' => $batchStockData,
    //             'summary' => $summary,
    //         ], 200);

    //     } catch (\Exception $e) {
    //         Log::error('Error in listStockInOut: ' . $e->getMessage());
    //         return response()->json([
    //             'success' => false,
    //             'message' => 'Error fetching stock data: ' . $e->getMessage()
    //         ], 500);
    //     }
    // }

    public function listMaterialStock(Request $request)
    {
        $user = $request->user();

        $query = MaterialStock::with([
            'supplier:id,name',
            'unit:id,name',
            'category:id,name'
        ]);

        // Apply search filter
        if ($request->filled('search')) {
            $search = $request->search;
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                  ->orWhere('description', 'like', "%{$search}%")
                  ->orWhereHas('supplier', function ($s) use ($search) {
                      $s->where('name', 'like', "%{$search}%");
                  });
            });
        }

        // Filter by category
        if ($request->filled('category_id')) {
            $query->where('category_id', $request->category_id);
        }

        // Filter by supplier
        if ($request->filled('supplier_id')) {
            $query->where('supplier_id', $request->supplier_id);
        }

        // Filter by stock status (low stock)
        if ($request->filled('stock_status')) {
            if ($request->stock_status === 'low') {
                $query->whereRaw('quantity <= stock_count');
            } elseif ($request->stock_status === 'out_of_stock') {
                $query->where('quantity', '<=', 0);
            } elseif ($request->stock_status === 'in_stock') {
                $query->whereRaw('quantity > stock_count');
            }
        }

        // PAGINATION
        $perPage = $request->per_page ?? 25;

        $materialStocks = $query
            ->where('status', 0)
            ->latest()
            ->paginate($perPage);

        // Get dashboard statistics
        $dashboardStats = $this->getDashboardStats();

        return response()->json([
            'status' => 200,
            'message' => 'Material stock list retrieved successfully',
            'data' => [
                'current_page' => $materialStocks->currentPage(),
                'last_page' => $materialStocks->lastPage(),
                'per_page' => $materialStocks->perPage(),
                'total' => $materialStocks->total(),
                'next_page_url' => $materialStocks->nextPageUrl(),
                'prev_page_url' => $materialStocks->previousPageUrl(),
                'items' => $materialStocks->items(),
                'dashboard' => $dashboardStats
            ]
        ], 200);
    }

    public function createMaterialStock(Request $request)
    {
        $user = $request->user();

        $validator = Validator::make($request->all(), [
            'item_name' => 'required|string|max:255',
            'category_id' => 'required|exists:course_category,id',
            'quantity' => 'required|numeric|min:0',
            'unit_id' => 'required|exists:units,id',
            'cost' => 'required|numeric|min:0',
            'stock_count' => 'required|numeric|min:0',
            'supplier_id' => 'required|exists:suppliers,id',
            'description' => 'nullable|string'
        ]);

        if ($validator->fails()) {
            return response()->json([
                'status' => 422,
                'message' => 'Validation failed',
                'errors' => $validator->errors()
            ], 422);
        }

        $materialStock = MaterialStock::create([
            'name' => $request->item_name,
            'branch_id' => $user->branch_id,
            'category_id' => $request->category_id,
            'quantity' => $request->quantity,
            'unit_id' => $request->unit_id,
            'cost' => $request->cost,
            'status' => 0,
            'stock_count' => $request->stock_count ?? 0,
            'min_stock' => $request->min_stock ?? 0,
            'supplier_id' => $request->supplier_id,
            'description' => $request->description,
            'created_by' => $user->staff_id,
        ]);

        return response()->json([
            'status' => 200,
            'message' => 'Material stock created successfully',
            'data' => $materialStock->load(['supplier', 'unit', 'category'])
        ], 200);
    }

    public function getMaterialStock(Request $request, $id)
    {
        $user = $request->user();

        $materialStock = MaterialStock::with([
            'supplier:id,name,phone',
            'unit:id,name',
            'category:id,name'
        ])->where('id', $id)->where('status', 1)->first();

        if (!$materialStock) {
            return response()->json([
                'status' => 404,
                'message' => 'Material stock not found'
            ], 404);
        }

        return response()->json([
            'status' => 200,
            'message' => 'Material stock retrieved successfully',
            'data' => $materialStock
        ], 200);
    }
    
    // public function updateMaterialStock(Request $request, $id)
    // {
    //     $user = $request->user();

    //     $materialStock = MaterialStock::where('id', $id)->where('status', 0)->first();

    //     if (!$materialStock) {
    //         return response()->json([
    //             'status' => 404,
    //             'message' => 'Material stock not found'
    //         ], 404);
    //     }

    //     $validator = Validator::make($request->all(), [
    //         'name' => 'sometimes|string|max:255',
    //         'category_id' => 'sometimes',
    //         'quantity' => 'sometimes|numeric|min:0',
    //         'unit_id' => 'sometimes|exists:units,id',
    //         'cost' => 'sometimes|numeric|min:0',
    //         'stock_count' => 'sometimes|numeric|min:0',
    //         'min_stock' => 'sometimes|numeric|min:0',
    //         'supplier_id' => 'sometimes|exists:suppliers,id',
    //         'description' => 'nullable|string'
    //     ]);

    //     if ($validator->fails()) {
    //         return response()->json([
    //             'status' => 422,
    //             'message' => 'Validation failed',
    //             'errors' => $validator->errors()
    //         ], 422);
    //     }

    //     DB::beginTransaction();

    //     try {
    //         // Get old stock count before update
    //         $oldStockCount = $materialStock->stock_count ?? 0;
    //         $newStockCount = $request->stock_count ?? $oldStockCount;

    //         // Update material details (except stock_count if not provided)
    //         $updateData = $request->only([
    //             'name', 'category_id', 'quantity', 'unit_id',
    //             'cost', 'min_stock', 'supplier_id', 'description'
    //         ]);

    //         // Only update stock_count if provided
    //         if ($request->has('stock_count')) {
    //             $updateData['stock_count'] = $request->stock_count;
    //         }

    //         $materialStock->update($updateData);
    //         $materialStock->updated_by = $user->id;
    //         $materialStock->save();

    //         // If stock_count was changed, create transaction record
    //         if ($request->has('stock_count') && $oldStockCount != $newStockCount) {
    //             $quantityChange = $newStockCount - $oldStockCount;

    //             $this->updateStockWithTransaction(
    //                 $materialStock->id,
    //                 $quantityChange,
    //                 'material_update',
    //                 $materialStock->id,
    //                 'Stock updated from ' . $oldStockCount . ' to ' . $newStockCount,
    //                 $materialStock->branch_id,
    //                 $user->id
    //             );
    //         }

    //         DB::commit();

    //         return response()->json([
    //             'status' => 200,
    //             'message' => 'Material stock updated successfully',
    //             'data' => $materialStock->load(['supplier', 'unit', 'category', 'transactions' => function($q) {
    //                 $q->latest()->limit(10);
    //             }])
    //         ], 200);

    //     } catch (\Exception $e) {
    //         DB::rollBack();
    //         Log::error('Error updating material stock: ' . $e->getMessage());

    //         return response()->json([
    //             'status' => 500,
    //             'message' => 'Error updating stock: ' . $e->getMessage()
    //         ], 500);
    //     }
    // }

     public function updateMaterialStock(Request $request, $id)
    {
        $user = $request->user();
 
        $materialStock = MaterialStock::where('id', $id)->where('status', 0)->first();
 
        if (!$materialStock) {
            return response()->json([
                'status' => 404,
                'message' => 'Material stock not found'
            ], 404);
        }
 
        $validator = Validator::make($request->all(), [
            'name' => 'sometimes|string|max:255',
            'category_id' => 'sometimes',
            'quantity' => 'sometimes|numeric|min:0',
            'unit_id' => 'sometimes|exists:units,id',
            'cost' => 'sometimes|numeric|min:0',
            'stock_count' => 'sometimes|numeric|min:0',
            'min_stock' => 'sometimes|numeric|min:0',
            'supplier_id' => 'sometimes|exists:suppliers,id',
            'description' => 'nullable|string'
        ]);
 
        if ($validator->fails()) {
            return response()->json([
                'status' => 422,
                'message' => 'Validation failed',
                'errors' => $validator->errors()
            ], 422);
        }
 
        DB::beginTransaction();
 
        try {
            // Get old stock count BEFORE any updates
            $oldStockCount = $materialStock->stock_count ?? 0;
            $newStockCount = $request->stock_count ?? $oldStockCount;
 
            // Prepare update data (exclude stock_count)
            $updateData = $request->only([
                'name', 'category_id', 'quantity', 'unit_id',
                'cost', 'min_stock', 'supplier_id', 'description'
            ]);
 
            // Update non-stock fields
            $materialStock->fill($updateData);
            $materialStock->updated_by = $user->staff_id ?? $user->id;
            $materialStock->save();
 
            // If stock_count was changed, handle it through transaction
            if ($request->has('stock_count') && $oldStockCount != $newStockCount) {
                $quantityChange = $newStockCount - $oldStockCount;
 
                // This will update the stock_count and create transaction
                $this->updateStockWithTransaction(
                    $materialStock->id,
                    $quantityChange,
                    'material_update',
                    $materialStock->id,
                    'Stock updated from ' . $oldStockCount . ' to ' . $newStockCount,
                    $materialStock->branch_id,
                    $user->staff_id ?? $user->id
                );
            }
 
            DB::commit();
 
            // Refresh the model to get the latest stock_count
            $materialStock->refresh();
 
            return response()->json([
                'status' => 200,
                'message' => 'Material stock updated successfully',
                'data' => $materialStock->load(['supplier', 'unit', 'category', 'transactions' => function($q) {
                    $q->latest()->limit(10);
                }])
            ], 200);
 
        } catch (\Exception $e) {
            DB::rollBack();
            Log::error('Error updating material stock: ' . $e->getMessage());
 
            return response()->json([
                'status' => 500,
                'message' => 'Error updating stock: ' . $e->getMessage()
            ], 500);
        }
    }
    
    public function deleteMaterialStock(Request $request, $id)
    {
        $user = $request->user();

        $materialStock = MaterialStock::where('id', $id)->first();

        if (!$materialStock) {
            return response()->json([
                'status' => 404,
                'message' => 'Material stock not found'
            ], 404);
        }

        // Check if material is assigned to any student
        $isAssigned = MaterialAssign::where('material_stock_id', $id)->exists();

        if ($isAssigned) {
            return response()->json([
                'status' => 400,
                'message' => 'Cannot delete material that is assigned to students'
            ], 400);
        }

        $materialStock->status = 2; // Soft delete
        $materialStock->updated_by = $user->id;
        $materialStock->save();

        return response()->json([
            'status' => 200,
            'message' => 'Material stock deleted successfully'
        ], 200);
    }

    private function getDashboardStats()
    {
        $totalMaterials = MaterialStock::where('status', 0)->count();
        $lowStock = MaterialStock::where('status', 0)->whereRaw('quantity <= stock_count')->count();
        $outOfStock = MaterialStock::where('status', 0)->where('quantity', '<=', 0)->count();
        $totalValue = Supplier::where('status', 0)->count();

        return [
            'total_materials' => $totalMaterials,
            'low_stock' => $lowStock,
            'out_of_stock' => $outOfStock,
            'total_value' => $totalValue,
            'in_stock' => $totalMaterials - $lowStock
        ];
    }
     public function categeoryList()
    {

      $Coursecategeory = CourseCategeory::where('status', 0)->select('name','id')->get();

        if (!$Coursecategeory) {
            return response()->json([
                'status' => false,
                'message' => 'Course categeory Not found'
            ], 401);
        }

        return response()->json([
            'status'  =>  200,
            'message' => 'Course Categeory List successful',
            'data'    =>  $Coursecategeory
        ], 200);
    }
     public function unitList()
    {

      $Unit = Unit::where('status', 0)->select('name','id')->get();

        if (!$Unit) {
            return response()->json([
                'status' => false,
                'message' => 'Unit Not found'
            ], 401);
        }

        return response()->json([
            'status'  =>  200,
            'message' => 'Unit List successful',
            'data'    =>  $Unit
        ], 200);
    }
     public function supplierList()
    {

      $supplier = Supplier::where('status', 0)->select('name','id')->get();

        if (!$supplier) {
            return response()->json([
                'status' => false,
                'message' => 'Supplier Not found'
            ], 401);
        }

        return response()->json([
            'status'  =>  200,
            'message' => 'Supplier List successful',
            'data'    =>  $supplier
        ], 200);
    }



    public function getStudentAssignments($stockId, Request $request)
    {
        try {
            $perPage = $request->get('per_page', 10);

            $assignments = MaterialAssign::where('material_stock_id', $stockId)
                ->with(['student', 'createdBy'])
                ->orderBy('created_at', 'desc')
                ->paginate($perPage);

            // Format the response
            $formattedAssignments = $assignments->map(function ($assignment) {
                return [
                    'id' => $assignment->id,
                    'student_id' => $assignment->student_id,
                    'student_name' => $assignment->student->student_name ?? 'N/A',
                    'student_roll_no' => $assignment->student->roll_no ?? null,
                    'class_name' => $assignment->student->class->name ?? null,
                    'section' => $assignment->student->section ?? null,
                    'assigned_date' => $assignment->created_at,
                    'quantity' => $assignment->quantity ?? 1,
                    'created_by' => $assignment->created_by,
                    'created_by_name' => $assignment->createdBy->staff_name ?? '',
                ];
            });

            return response()->json([
                'status' => 200,
                'data' => [
                    'items' => $formattedAssignments,
                    'current_page' => $assignments->currentPage(),
                    'last_page' => $assignments->lastPage(),
                    'per_page' => $assignments->perPage(),
                    'total' => $assignments->total(),
                ]
            ], 200);

        } catch (\Exception $e) {
            return response()->json([
                'status' => 500,
                'message' => 'Failed to fetch assignments: ' . $e->getMessage()
            ], 500);
        }
    }

    /**
     * Get stock transaction history for a material
     */
    public function getStockHistory(Request $request, $materialId)
    {
        try {
            $perPage = $request->per_page ?? 50;

            $transactions = StockTransaction::with(['createdBy', 'branch'])
                ->where('material_stock_id', $materialId)
                ->orderBy('created_at', 'desc')
                ->paginate($perPage);

            return response()->json([
                'success' => true,
                'message' => 'Stock history retrieved successfully',
                'data' => $transactions
            ], 200);

        } catch (\Exception $e) {
            Log::error('Error fetching stock history: ' . $e->getMessage());
            return response()->json([
                'success' => false,
                'message' => 'Error fetching stock history: ' . $e->getMessage()
            ], 500);
        }
    }


}

// CREATE TABLE `stock_transactions` (
//     `id` BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,

//     `material_stock_id` BIGINT UNSIGNED NOT NULL,

//     `reference_type` VARCHAR(255) NOT NULL,
//     `reference_id` BIGINT UNSIGNED NULL,

//     `previous_quantity` INT NOT NULL DEFAULT 0,
//     `quantity_change` INT NOT NULL,
//     `new_quantity` INT NOT NULL DEFAULT 0,

//     `transaction_type` VARCHAR(10) NOT NULL, -- 'IN' or 'OUT'
//     `reason` VARCHAR(255) NULL,

//     `created_by` BIGINT UNSIGNED NULL,
//     `branch_id` BIGINT UNSIGNED NULL,

//     `created_at` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
//     `updated_at` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
//     `deleted_at` TIMESTAMP NULL DEFAULT NULL,

//     -- Index
//     INDEX `idx_material_stock_created_at` (`material_stock_id`, `created_at`)



// );
