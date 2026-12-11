<?php

namespace App\Http\Controllers\API\Settings;

use App\Http\Controllers\Controller;
use Illuminate\Support\Facades\Validator;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Carbon\Carbon;
use Illuminate\Support\Facades\DB;
use App\Models\User;
use App\Models\ExpensesCategory;
use Nette\Schema\Elements\Structure;

class ExpensCategoryController extends Controller
{


     public function listExpensCategory()
    {

      $EventType = ExpensesCategory::where('status', '!=', 2)->select('name','id','status','description')->get();

        if (!$EventType) {
            return response()->json([
                'status' => false,
                'message' => 'Event Type  Not found'
            ], 401);
        }

        return response()->json([
            'status'  =>  200,
            'message' => 'Event Type List successful',
            'data'    =>  $EventType
        ], 200);
    }

    public function addExpensCategory(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'name' => 'required|string|min:3|max:255',
            'description' => 'nullable',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'status' => 422,
                'errors' => $validator->errors()
            ], 422);
        }

        try {
            $user = $request->user();

            // Check duplicate mobile
            $existingcategory = ExpensesCategory::where('name', $request->name)->where('status', '!=', 2)->first();

            if ($existingcategory) {
                return response()->json([
                    'status' => 409,
                    'message' => 'Event Type already exists with this name',
                ], 409); // better status
            }

            $lead = ExpensesCategory::create([
                'name' => Ucfirst($request->name),
                'description' => $request->description,
                'created_by' => $user->staff_id ?? 0,
            ]);

            return response()->json([
                'status' => 200,
                'message' => 'Event Type created successfully',
                'data' => $lead
            ], 200);

        } catch (\Exception $e) {
            return response()->json([
                'status' => false,
                'message' => 'Failed to create Course Categeory',
                'error' => $e->getMessage()
            ], 500);
        }
    }

     public function updateExpensCategory(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'name' => 'required|string|min:3|max:255',
            'description' => 'nullable',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'status' => 422,
                'errors' => $validator->errors()
            ], 422);
        }

        try {
            $user =  $request->user();
            $id   =  $request->id;

            //  Find lead
            $EventType = ExpensesCategory::find($id);

            if (!$EventType) {
                return response()->json([
                    'status' => 404,
                    'message' => 'Event Type not found'
                ], 404);
            }

            //  Check duplicate mobile (exclude current lead)
            $existingCategory = ExpensesCategory::where('name', $request->name)
                ->where('id', '!=', $id)
                ->first();

            if ($existingCategory) {
                return response()->json([
                    'status' => 409,
                    'message' => 'Another Event Type already exists with this name',
                ], 409);
            }

            //  Update lead
            $EventType->update([
                'name'        => Ucfirst($request->name),
                'description' => $request->description,
                'updated_by'  => $user->staff_id ?? 0,
            ]);

            return response()->json([
                'status' => 200,
                'message' => 'Event Type updated successfully',
                'data' => $EventType
              ], 200);

        } catch (\Exception $e) {
            return response()->json([
                'status' => false,
                'message' => 'Failed to update lead',
                'error' => $e->getMessage()
            ], 500);
        }
    }

     public function deleteExpensCategory($id)
    {
        $EventType = ExpensesCategory::find($id);

        if (!$EventType) {
            return response()->json([
                'status' => false,
                'message' => 'Event Type not found'
            ], 404);
        }

        DB::beginTransaction();

        try {
            // Delete associated user
            $EventType = ExpensesCategory::find($id);

            // Delete EventType
            $EventType->status = 2;
            $EventType->updated_by = $user->staff_id ?? 1;
            $EventType->update();


            DB::commit();

            return response()->json([
                'status' => true,
                'message' => 'Event Type deleted successfully'
            ], 200);

        } catch (\Exception $e) {
            DB::rollback();
            return response()->json([
                'status' => false,
                'message' => 'Failed to delete Event Type: ' . $e->getMessage()
            ], 500);
        }
    }

     public function updateExpensCategoryStatus(Request $request, $id)
    {
        $request->validate([
            'status' => 'required'
        ]);

        $EventType = ExpensesCategory::find($id);
        $user = $request->user();
        if (!$EventType) {
            return response()->json([
                'status' => false,
                'message' => 'Event Type not found'
            ], 404);
        }

        $EventType->update([
            'status' => $request->status,
            'updated_by' => $user->staff_id ?? 1
        ]);

        return response()->json([
            'status' => true,
            'message' => 'Event Type status updated successfully',
            'data' => $EventType
        ], 200);
    }

     public function expensCategoryList()
    {

      $eventtype = ExpensesCategory::where('status', 0)->select('name','id')->get();

        if (!$eventtype) {
            return response()->json([
                'status' => false,
                'message' => 'Event Type Not found'
            ], 401);
        }

        return response()->json([
            'status'  =>  200,
            'message' => 'Event Type List successful',
            'data'    =>  $eventtype
        ], 200);
    }


}



// UPDATE expenses e
// SET e.category = (
//     SELECT ec.id
//     FROM expenses_category ec
//     WHERE ec.name = e.category
//     LIMIT 1
// )
// WHERE e.category IS NOT NULL
// AND e.category != '';
