<?php

namespace App\Http\Controllers\API\Settings;

use App\Http\Controllers\Controller;
use Illuminate\Support\Facades\Validator;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Carbon\Carbon;
use Illuminate\Support\Facades\DB;
use App\Models\User;
use App\Models\Unit;
use Nette\Schema\Elements\Structure;

class UnitController extends Controller
{


     public function listUnit()
    {

      $Unit = Unit::where('status', '!=', 2)->select('name','id','status','description')->get();

        if (!$Unit) {
            return response()->json([
                'status' => false,
                'message' => 'Unit  Not found'
            ], 401);
        }

        return response()->json([
            'status'  =>  200,
            'message' => 'Unit List successful',
            'data'    =>  $Unit
        ], 200);
    }

    public function addUnit(Request $request)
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
            $existingcategory = Unit::where('name', $request->name)->where('status', '!=', 2)->first();

            if ($existingcategory) {
                return response()->json([
                    'status' => 409,
                    'message' => 'Unit already exists with this name',
                ], 409); // better status
            }

            $lead = Unit::create([
                'name' => Ucfirst($request->name),
                'description' => $request->description,
                'created_by' => $user->staff_id ?? 0,
            ]);

            return response()->json([
                'status' => 200,
                'message' => 'Unit created successfully',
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

     public function updateUnit(Request $request)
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
            $Unit = Unit::find($id);

            if (!$Unit) {
                return response()->json([
                    'status' => 404,
                    'message' => 'Unit not found'
                ], 404);
            }

            //  Check duplicate mobile (exclude current lead)
            $existingCategory = Unit::where('name', $request->name)
                ->where('id', '!=', $id)
                ->first();

            if ($existingCategory) {
                return response()->json([
                    'status' => 409,
                    'message' => 'Another Unit already exists with this name',
                ], 409);
            }

            //  Update lead
            $Unit->update([
                'name'        => Ucfirst($request->name),
                'description' => $request->description,
                'updated_by'  => $user->staff_id ?? 0,
            ]);

            return response()->json([
                'status' => 200,
                'message' => 'Unit updated successfully',
                'data' => $Unit
              ], 200);

        } catch (\Exception $e) {
            return response()->json([
                'status' => false,
                'message' => 'Failed to update lead',
                'error' => $e->getMessage()
            ], 500);
        }
    }

     public function deleteUnit($id)
    {
        $Unit = Unit::find($id);

        if (!$Unit) {
            return response()->json([
                'status' => false,
                'message' => 'Unit not found'
            ], 404);
        }

        DB::beginTransaction();

        try {
            // Delete associated user
            $Unit = Unit::find($id);

            // Delete Unit
            $Unit->status = 2;
            $Unit->updated_by = $user->staff_id ?? 1;
            $Unit->update();


            DB::commit();

            return response()->json([
                'status' => true,
                'message' => 'Unit deleted successfully'
            ], 200);

        } catch (\Exception $e) {
            DB::rollback();
            return response()->json([
                'status' => false,
                'message' => 'Failed to delete Unit: ' . $e->getMessage()
            ], 500);
        }
    }

     public function updateUnitStatus(Request $request, $id)
    {
        $request->validate([
            'status' => 'required'
        ]);

        $Unit = Unit::find($id);
        $user = $request->user();
        if (!$Unit) {
            return response()->json([
                'status' => false,
                'message' => 'Unit not found'
            ], 404);
        }

        $Unit->update([
            'status' => $request->status,
            'updated_by' => $user->staff_id ?? 1
        ]);

        return response()->json([
            'status' => true,
            'message' => 'Unit status updated successfully',
            'data' => $Unit
        ], 200);
    }

     public function UnitList()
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


}
