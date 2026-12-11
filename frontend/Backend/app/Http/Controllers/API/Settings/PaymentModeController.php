<?php

namespace App\Http\Controllers\API\Settings;

use App\Http\Controllers\Controller;
use Illuminate\Support\Facades\Validator;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Carbon\Carbon;
use Illuminate\Support\Facades\DB;
use App\Models\User;
use App\Models\PaymentMode;
use Nette\Schema\Elements\Structure;

class PaymentModeController extends Controller
{


     public function listPaymentMode()
    {

      $PaymentMode = PaymentMode::where('status', '!=', 2)->select('name','id','status','description')->get();

        if (!$PaymentMode) {
            return response()->json([
                'status' => false,
                'message' => 'Payment Mode  Not found'
            ], 401);
        }

        return response()->json([
            'status'  =>  200,
            'message' => 'Payment Mode List successful',
            'data'    =>  $PaymentMode
        ], 200);
    }

    public function addPaymentMode(Request $request)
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
            $existingcategory = PaymentMode::where('name', $request->name)->where('status', '!=', 2)->first();

            if ($existingcategory) {
                return response()->json([
                    'status' => 409,
                    'message' => 'Payment Mode already exists with this name',
                ], 409); // better status
            }

            $lead = PaymentMode::create([
                'name' => Ucfirst($request->name),
                'description' => $request->description,
                'created_by' => $user->staff_id ?? 0,
            ]);

            return response()->json([
                'status' => 200,
                'message' => 'Payment Mode created successfully',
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

     public function updatePaymentMode(Request $request)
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
            $PaymentMode = PaymentMode::find($id);

            if (!$PaymentMode) {
                return response()->json([
                    'status' => 404,
                    'message' => 'Payment Mode not found'
                ], 404);
            }

            //  Check duplicate mobile (exclude current lead)
            $existingCategory = PaymentMode::where('name', $request->name)
                ->where('id', '!=', $id)
                ->first();

            if ($existingCategory) {
                return response()->json([
                    'status' => 409,
                    'message' => 'Another Payment Mode already exists with this name',
                ], 409);
            }

            //  Update lead
            $PaymentMode->update([
                'name'        => Ucfirst($request->name),
                'description' => $request->description,
                'updated_by'  => $user->staff_id ?? 0,
            ]);

            return response()->json([
                'status' => 200,
                'message' => 'Payment Mode updated successfully',
                'data' => $PaymentMode
              ], 200);

        } catch (\Exception $e) {
            return response()->json([
                'status' => false,
                'message' => 'Failed to update lead',
                'error' => $e->getMessage()
            ], 500);
        }
    }

     public function deletePaymentMode($id)
    {
        $PaymentMode = PaymentMode::find($id);

        if (!$PaymentMode) {
            return response()->json([
                'status' => false,
                'message' => 'Payment Mode not found'
            ], 404);
        }

        DB::beginTransaction();

        try {
            // Delete associated user
            $PaymentMode = PaymentMode::find($id);

            // Delete PaymentMode
            $PaymentMode->status = 2;
            $PaymentMode->updated_by = $user->staff_id ?? 1;
            $PaymentMode->update();


            DB::commit();

            return response()->json([
                'status' => true,
                'message' => 'Payment Mode deleted successfully'
            ], 200);

        } catch (\Exception $e) {
            DB::rollback();
            return response()->json([
                'status' => false,
                'message' => 'Failed to delete PaymentMode: ' . $e->getMessage()
            ], 500);
        }
    }

     public function updatePaymentModeStatus(Request $request, $id)
    {
        $request->validate([
            'status' => 'required'
        ]);

        $PaymentMode = PaymentMode::find($id);
        $user = $request->user();
        if (!$PaymentMode) {
            return response()->json([
                'status' => false,
                'message' => 'Payment Mode not found'
            ], 404);
        }

        $PaymentMode->update([
            'status' => $request->status,
            'updated_by' => $user->staff_id ?? 1
        ]);

        return response()->json([
            'status' => true,
            'message' => 'Payment Mode status updated successfully',
            'data' => $PaymentMode
        ], 200);
    }

     public function PaymentModeList()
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


}
