<?php

namespace App\Http\Controllers\API\Settings;

use App\Http\Controllers\Controller;
use Illuminate\Support\Facades\Validator;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Carbon\Carbon;
use Illuminate\Support\Facades\DB;
use App\Models\User;
use App\Models\ContactType;
use Nette\Schema\Elements\Structure;

class ContactTypeController extends Controller
{

     public function listContactType()
    {

      $Department = ContactType::where('status', '!=', 2)->select('name','id','status','description')->get();

        if (!$Department) {
            return response()->json([
                'status' => false,
                'message' => 'Contact Type  Not found'
            ], 401);
        }

        return response()->json([
            'status'  =>  200,
            'message' => 'Contact Type List successful',
            'data'    =>  $Department
        ], 200);
    }

    public function addContactType(Request $request)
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
            $existingcategory = ContactType::where('name', $request->name)->where('status', '!=', 2)->first();

            if ($existingcategory) {
                return response()->json([
                    'status' => 409,
                    'message' => 'Contact Type already exists with this name',
                ], 409); // better status
            }

            $lead = ContactType::create([
                'name' => Ucfirst($request->name),
                'description' => $request->description,
                'created_by' => $user->staff_id ?? 0,
            ]);

            return response()->json([
                'status' => 200,
                'message' => 'Contact Type created successfully',
                'data' => $lead
            ], 200);

        } catch (\Exception $e) {
            return response()->json([
                'status' => false,
                'message' => 'Failed to create Contact Type',
                'error' => $e->getMessage()
            ], 500);
        }
    }

     public function updateContactType(Request $request)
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
            $Department = ContactType::find($id);

            if (!$Department) {
                return response()->json([
                    'status' => 404,
                    'message' => 'Contact Type not found'
                ], 404);
            }

            //  Check duplicate mobile (exclude current lead)
            $existingCategory = ContactType::where('name', $request->name)
                ->where('id', '!=', $id)
                ->where('status', '!=', 2)
                ->first();

            if ($existingCategory) {
                return response()->json([
                    'status' => 409,
                    'message' => 'Another Contact Type already exists with this name',
                ], 409);
            }

            //  Update lead
            $Department->update([
                'name'        => Ucfirst($request->name),
                'description' => $request->description,
                'updated_by'  => $user->staff_id ?? 0,
            ]);

            return response()->json([
                'status' => 200,
                'message' => 'Contact Type updated successfully',
                'data' => $Department
              ], 200);

        } catch (\Exception $e) {
            return response()->json([
                'status' => false,
                'message' => 'Failed to update Contact Type',
                'error' => $e->getMessage()
            ], 500);
        }
    }

     public function deleteContactType($id)
    {
        $Department = ContactType::find($id);

        if (!$Department) {
            return response()->json([
                'status' => false,
                'message' => 'Contact Type not found'
            ], 404);
        }

        DB::beginTransaction();

        try {
            // Delete associated user
            $Department = ContactType::find($id);

            // Delete Department
            $Department->status = 2;
            $Department->updated_by = $user->staff_id ?? 1;
            $Department->update();


            DB::commit();

            return response()->json([
                'status' => true,
                'message' => 'Contact Type deleted successfully'
            ], 200);

        } catch (\Exception $e) {
            DB::rollback();
            return response()->json([
                'status' => false,
                'message' => 'Failed to delete Contact Type: ' . $e->getMessage()
            ], 500);
        }
    }

     public function updateContactTypeStatus(Request $request, $id)
    {
        $request->validate([
            'status' => 'required'
        ]);

        $Department = ContactType::find($id);
        $user = $request->user();
        if (!$Department) {
            return response()->json([
                'status' => false,
                'message' => 'Contact Type not found'
            ], 404);
        }

        $Department->update([
            'status' => $request->status,
            'updated_by' => $user->staff_id ?? 1
        ]);

        return response()->json([
            'status' => true,
            'message' => 'Contact Type status updated successfully',
            'data' => $Department
        ], 200);
    }

     public function ContactTypeList()
    {

      $Department = ContactType::where('status', 0)->select('name','id')->get();

        if (!$Department) {
            return response()->json([
                'status' => false,
                'message' => 'Contact Type Not found'
            ], 401);
        }

        return response()->json([
            'status'  =>  200,
            'message' => 'Contact Type List successful',
            'data'    =>  $Department
        ], 200);
    }


}
