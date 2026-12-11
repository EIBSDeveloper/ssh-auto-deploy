<?php

namespace App\Http\Controllers\API\Settings;

use App\Http\Controllers\Controller;
use Illuminate\Support\Facades\Validator;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Carbon\Carbon;
use Illuminate\Support\Facades\DB;
use App\Models\User;
use App\Models\LeadSource;
use Nette\Schema\Elements\Structure;

class LeadSourceController extends Controller
{
     public function listLeadSource()
    {

      $LeadSource = LeadSource::where('status', '!=', 2)->select('name','id','status','description')->get();

        if (!$LeadSource) {
            return response()->json([
                'status' => false,
                'message' => 'Lead Source  Not found'
            ], 401);
        }

        return response()->json([
            'status'  =>  200,
            'message' => 'Event Type List successful',
            'data'    =>  $LeadSource
        ], 200);
    }

    public function addLeadSource(Request $request)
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
            $existingcategory = LeadSource::where('name', $request->name)->where('status', '!=', 2)->first();

            if ($existingcategory) {
                return response()->json([
                    'status' => 409,
                    'message' => 'Lead Source already exists with this name',
                ], 409); // better status
            }

            $LeadSource = LeadSource::create([
                'name' => Ucfirst($request->name),
                'description' => $request->description,
                'created_by' => $user->staff_id ?? 0,
            ]);

            return response()->json([
                'status' => 200,
                'message' => 'Lead Source created successfully',
                'data' => $LeadSource
            ], 200);

        } catch (\Exception $e) {
            return response()->json([
                'status' => false,
                'message' => 'Failed to create Course Categeory',
                'error' => $e->getMessage()
            ], 500);
        }
    }

     public function updateLeadSource(Request $request)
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
            $LeadSource = LeadSource::find($id);

            if (!$LeadSource) {
                return response()->json([
                    'status' => 404,
                    'message' => 'Lead Source not found'
                ], 404);
            }

            //  Check duplicate mobile (exclude current lead)
            $existingCategory = LeadSource::where('name', $request->name)
                ->where('id', '!=', $id)
                ->first();

            if ($existingCategory) {
                return response()->json([
                    'status' => 409,
                    'message' => 'Another Lead Source already exists with this name',
                ], 409);
            }

            //  Update lead
            $LeadSource->update([
                'name'        => Ucfirst($request->name),
                'description' => $request->description,
                'updated_by'  => $user->staff_id ?? 0,
            ]);

            return response()->json([
                'status' => 200,
                'message' => 'Event Type updated successfully',
                'data' => $LeadSource
              ], 200);

        } catch (\Exception $e) {
            return response()->json([
                'status' => false,
                'message' => 'Failed to update lead',
                'error' => $e->getMessage()
            ], 500);
        }
    }

     public function deleteLeadSource($id)
    {
        $LeadSource = LeadSource::find($id);

        if (!$LeadSource) {
            return response()->json([
                'status' => false,
                'message' => 'Lead Source not found'
            ], 404);
        }

        DB::beginTransaction();

        try {
            // Delete associated user
            $LeadSource = LeadSource::find($id);

            // Delete LeadSource
            $LeadSource->status = 2;
            $LeadSource->updated_by = $user->staff_id ?? 1;
            $LeadSource->update();


            DB::commit();

            return response()->json([
                'status' => true,
                'message' => 'Lead Source deleted successfully'
            ], 200);

        } catch (\Exception $e) {
            DB::rollback();
            return response()->json([
                'status' => false,
                'message' => 'Failed to delete Lead Source: ' . $e->getMessage()
            ], 500);
        }
    }

     public function updateLeadSourceStatus(Request $request, $id)
    {
        $request->validate([
            'status' => 'required'
        ]);

        $LeadSource = LeadSource::find($id);
        $user = $request->user();
        if (!$LeadSource) {
            return response()->json([
                'status' => false,
                'message' => 'Lead Source not found'
            ], 404);
        }

        $LeadSource->update([
            'status' => $request->status,
            'updated_by' => $user->staff_id ?? 1
        ]);

        return response()->json([
            'status' => true,
            'message' => 'Lead Source status updated successfully',
            'data' => $LeadSource
        ], 200);
    }

     public function leadSourceList()
    {

      $LeadSource = LeadSource::where('status', 0)->select('name','id')->get();

        if (!$LeadSource) {
            return response()->json([
                'status' => false,
                'message' => 'Lead Source Not found'
            ], 401);
        }

        return response()->json([
            'status'  =>  200,
            'message' => 'Lead Source List successful',
            'data'    =>  $LeadSource
        ], 200);
    }


}
