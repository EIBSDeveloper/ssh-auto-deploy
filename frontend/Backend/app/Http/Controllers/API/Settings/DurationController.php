<?php

namespace App\Http\Controllers\API\Settings;

use App\Http\Controllers\Controller;
use Illuminate\Support\Facades\Validator;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Carbon\Carbon;
use Illuminate\Support\Facades\DB;
use App\Models\User;
use App\Models\Department;
use App\Models\Duration;
use Nette\Schema\Elements\Structure;

class DurationController extends Controller
{

     public function listDuration()
    {

      $Duration = Duration::where('status', '!=', 2)->select('duration','id','status','description')->get();

        if (!$Duration) {
            return response()->json([
                'status' => false,
                'message' => 'Duration  Not found'
            ], 401);
        }

        return response()->json([
            'status'  =>  200,
            'message' => 'Duration List successful',
            'data'    =>  $Duration
        ], 200);
    }

    public function addDepartment(Request $request)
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
            $existingcategory = Department::where('name', $request->name)->where('status', '!=', 2)->first();

            if ($existingcategory) {
                return response()->json([
                    'status' => 409,
                    'message' => 'Department already exists with this name',
                ], 409); // better status
            }

            $lead = Department::create([
                'name' => Ucfirst($request->name),
                'description' => $request->description,
                'created_by' => $user->staff_id ?? 0,
            ]);

            return response()->json([
                'status' => 200,
                'message' => 'Department created successfully',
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

     public function updateDepartment(Request $request)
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
            $id   =  $request->lead_id;

            //  Find lead
            $Department = Department::find($id);

            if (!$Department) {
                return response()->json([
                    'status' => 404,
                    'message' => 'Department not found'
                ], 404);
            }

            //  Check duplicate mobile (exclude current lead)
            $existingCategory = Department::where('name', $request->name)
                ->where('id', '!=', $id)
                ->where('status', '!=', 2)
                ->first();

            if ($existingCategory) {
                return response()->json([
                    'status' => 409,
                    'message' => 'Another Department already exists with this name',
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
                'message' => 'Department updated successfully',
                'data' => $Department
              ], 200);

        } catch (\Exception $e) {
            return response()->json([
                'status' => false,
                'message' => 'Failed to update lead',
                'error' => $e->getMessage()
            ], 500);
        }
    }

     public function deleteDepartment($id)
    {
        $Department = Department::find($id);

        if (!$Department) {
            return response()->json([
                'status' => false,
                'message' => 'Department not found'
            ], 404);
        }

        DB::beginTransaction();

        try {
            // Delete associated user
            $Department = Department::find($id);

            // Delete Department
            $Department->status = 2;
            $Department->updated_by = $user->staff_id ?? 1;
            $Department->update();


            DB::commit();

            return response()->json([
                'status' => true,
                'message' => 'Department deleted successfully'
            ], 200);

        } catch (\Exception $e) {
            DB::rollback();
            return response()->json([
                'status' => false,
                'message' => 'Failed to delete Department: ' . $e->getMessage()
            ], 500);
        }
    }

     public function updateDepartmentStatus(Request $request, $id)
    {
        $request->validate([
            'status' => 'required'
        ]);

        $Department = Department::find($id);
        $user = $request->user();
        if (!$Department) {
            return response()->json([
                'status' => false,
                'message' => 'Department not found'
            ], 404);
        }

        $Department->update([
            'status' => $request->status,
            'updated_by' => $user->staff_id ?? 1
        ]);

        return response()->json([
            'status' => true,
            'message' => 'Department status updated successfully',
            'data' => $Department
        ], 200);
    }

     public function departmentList()
    {

      $Department = Department::where('status', 0)->select('name','id')->get();

        if (!$Department) {
            return response()->json([
                'status' => false,
                'message' => 'Department Not found'
            ], 401);
        }

        return response()->json([
            'status'  =>  200,
            'message' => 'Department List successful',
            'data'    =>  $Department
        ], 200);
    }


}
