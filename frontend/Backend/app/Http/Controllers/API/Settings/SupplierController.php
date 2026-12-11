<?php

namespace App\Http\Controllers\API\Settings;

use App\Http\Controllers\Controller;
use Illuminate\Support\Facades\Validator;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Carbon\Carbon;
use Illuminate\Support\Facades\DB;
use App\Models\User;
use App\Models\Supplier;
use Nette\Schema\Elements\Structure;

class SupplierController extends Controller
{


     public function listSupplier()
    {

      $Supplier = Supplier::where('status', '!=', 2)->select('name','id','mobile','status','description')->get();

        if (!$Supplier) {
            return response()->json([
                'status' => false,
                'message' => 'Supplier  Not found'
            ], 401);
        }

        return response()->json([
            'status'  =>  200,
            'message' => 'Supplier List successful',
            'data'    =>  $Supplier
        ], 200);
    }

    public function addSupplier(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'name' => 'required|string|min:3|max:255',
            'number' => 'required',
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
            $existingcategory = Supplier::where('name', $request->name)->where('status', '!=', 2)->first();

            if ($existingcategory) {
                return response()->json([
                    'status' => 409,
                    'message' => 'Supplier already exists with this name',
                ], 409); // better status
            }

            $lead = Supplier::create([
                'name' => Ucfirst($request->name),
                'mobile' => $request->number,
                'description' => $request->description,
                'created_by' => $user->staff_id ?? 0,
            ]);

            return response()->json([
                'status' => 200,
                'message' => 'Supplier created successfully',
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

     public function updateSupplier(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'name' => 'required|string|min:3|max:255',
            'number' => 'required',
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
            $Supplier = Supplier::find($id);

            if (!$Supplier) {
                return response()->json([
                    'status' => 404,
                    'message' => 'Supplier not found'
                ], 404);
            }

            //  Check duplicate mobile (exclude current lead)
            $existingCategory = Supplier::where('name', $request->name)
                ->where('id', '!=', $id)
                ->first();

            if ($existingCategory) {
                return response()->json([
                    'status' => 409,
                    'message' => 'Another Supplier already exists with this name',
                ], 409);
            }

            //  Update lead
            $Supplier->update([
                'name'        => Ucfirst($request->name),
                'mobile'        => $request->number,
                'description' => $request->description,
                'updated_by'  => $user->staff_id ?? 0,
            ]);

            return response()->json([
                'status' => 200,
                'message' => 'Supplier updated successfully',
                'data' => $Supplier
              ], 200);

        } catch (\Exception $e) {
            return response()->json([
                'status' => false,
                'message' => 'Failed to update lead',
                'error' => $e->getMessage()
            ], 500);
        }
    }

     public function deleteSupplier($id)
    {
        $Supplier = Supplier::find($id);

        if (!$Supplier) {
            return response()->json([
                'status' => false,
                'message' => 'Supplier not found'
            ], 404);
        }

        DB::beginTransaction();

        try {
            // Delete associated user
            $Supplier = Supplier::find($id);

            // Delete Supplier
            $Supplier->status = 2;
            $Supplier->updated_by = $user->staff_id ?? 1;
            $Supplier->update();


            DB::commit();

            return response()->json([
                'status' => true,
                'message' => 'Supplier deleted successfully'
            ], 200);

        } catch (\Exception $e) {
            DB::rollback();
            return response()->json([
                'status' => false,
                'message' => 'Failed to delete Supplier: ' . $e->getMessage()
            ], 500);
        }
    }

     public function updateSupplierStatus(Request $request, $id)
    {
        $request->validate([
            'status' => 'required'
        ]);

        $Supplier = Supplier::find($id);
        $user = $request->user();
        if (!$Supplier) {
            return response()->json([
                'status' => false,
                'message' => 'Supplier not found'
            ], 404);
        }

        $Supplier->update([
            'status' => $request->status,
            'updated_by' => $user->staff_id ?? 1
        ]);

        return response()->json([
            'status' => true,
            'message' => 'Supplier status updated successfully',
            'data' => $Supplier
        ], 200);
    }

     public function SupplierList()
    {

      $Supplier = Supplier::where('status', 0)->select('name','id')->get();

        if (!$Supplier) {
            return response()->json([
                'status' => false,
                'message' => 'Supplier Not found'
            ], 401);
        }

        return response()->json([
            'status'  =>  200,
            'message' => 'Supplier List successful',
            'data'    =>  $Supplier
        ], 200);
    }


}
