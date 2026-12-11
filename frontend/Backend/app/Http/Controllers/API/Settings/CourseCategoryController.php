<?php

namespace App\Http\Controllers\API\Settings;

use App\Http\Controllers\Controller;
use Illuminate\Support\Facades\Validator;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Carbon\Carbon;
use Illuminate\Support\Facades\DB;
use App\Models\User;
use App\Models\CourseCategeory;
use Nette\Schema\Elements\Structure;

class CourseCategoryController extends Controller
{

     public function listCourseCategeory()
    {

      $Coursecategeory = CourseCategeory::where('status', '!=', 2)->select('name','id','status','fees','leave_limit','course_code','description')->get();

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

    public function addCategory(Request $request)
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
            $existingcategory = CourseCategeory::where('name', $request->name)->where('status', '!=', 2)->first();

            if ($existingcategory) {
                return response()->json([
                    'status' => 409,
                    'message' => 'Course Categeory already exists with this name',
                ], 409); // better status
            }

            $lead = CourseCategeory::create([
                'name' => Ucfirst($request->name),
                'fees' => $request->fees,
                'leave_limit' => $request->leave_limit,
                'course_code' => $request->course_code,
                'description' => $request->description,
                'created_by' => $user->staff_id ?? 0,
            ]);

            return response()->json([
                'status' => 200,
                'message' => 'Course Categeory created successfully',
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

     public function updateCategory(Request $request)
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
            $category = CourseCategeory::find($id);

            if (!$category) {
                return response()->json([
                    'status' => 404,
                    'message' => 'Course Categeory not found'
                ], 404);
            }

            //  Check duplicate mobile (exclude current lead)
            $existingCategory = CourseCategeory::where('name', $request->name)
                ->where('id', '!=', $id)
                ->where('status', '!=', 2)
                ->first();

            if ($existingCategory) {
                return response()->json([
                    'status' => 409,
                    'message' => 'Another Category already exists with this name',
                ], 409);
            }

            //  Update lead
            $category->update([
                'name'        => Ucfirst($request->name),
                'fees'        => $request->fees,
                'leave_limit' => $request->leave_limit,
                'course_code' => $request->course_code,
                'description' => $request->description,
                'updated_by'  => $user->staff_id ?? 0,
            ]);

            return response()->json([
                'status' => 200,
                'message' => 'Course Category updated successfully',
                'data' => $category
              ], 200);

        } catch (\Exception $e) {
            return response()->json([
                'status' => false,
                'message' => 'Failed to update lead',
                'error' => $e->getMessage()
            ], 500);
        }
    }

     public function deleteCategory($id)
    {
        $staff = CourseCategeory::find($id);

        if (!$staff) {
            return response()->json([
                'status' => false,
                'message' => 'Course Categeory not found'
            ], 404);
        }

        DB::beginTransaction();

        try {
            // Delete associated user
            $staff = CourseCategeory::find($id);

            // Delete Course Categeory
            $staff->status = 2;
            $staff->updated_by = $user->staff_id ?? 1;
            $staff->update();


            DB::commit();

            return response()->json([
                'status' => true,
                'message' => 'Course Categeory deleted successfully'
            ], 200);

        } catch (\Exception $e) {
            DB::rollback();
            return response()->json([
                'status' => false,
                'message' => 'Failed to delete Course Categeory: ' . $e->getMessage()
            ], 500);
        }
    }

     public function updateCategoryStatus(Request $request, $id)
    {
        $request->validate([
            'status' => 'required'
        ]);

        $staff = CourseCategeory::find($id);
        $user = $request->user();
        if (!$staff) {
            return response()->json([
                'status' => false,
                'message' => 'Course Categeory not found'
            ], 404);
        }

        $staff->update([
            'status' => $request->status,
            'updated_by' => $user->staff_id ?? 1
        ]);

        return response()->json([
            'status' => true,
            'message' => 'Course Categeory status updated successfully',
            'data' => $staff
        ], 200);
    }


     public function courseCategeoryList()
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


}
