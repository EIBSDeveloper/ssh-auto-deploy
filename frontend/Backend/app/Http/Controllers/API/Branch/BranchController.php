<?php

namespace App\Http\Controllers\API\Branch;

use App\Http\Controllers\Controller;
use Illuminate\Support\Facades\Validator;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Cookie;
use Illuminate\Support\Facades\Hash;
use Carbon\Carbon;
use Illuminate\Support\Facades\DB;
use App\Models\Branch;
use App\Models\Student;
use App\Models\FeeManagement;
use App\Models\Staff;

class BranchController extends Controller
{

  public function listBranch(Request $request)
    {
        $perPage = $request->per_page ?? 25;
        $query = Branch::query();

        // SEARCH
        if ($request->filled('search')) {
            $search = $request->search;
            $query->where(function ($q) use ($search) {
                $q->where('branch_name', 'like', "%{$search}%")
                    ->orWhere('branch_head', 'like', "%{$search}%")
                    ->orWhere('branch_mobile', 'like', "%{$search}%")
                    ->orWhere('branch_email', 'like', "%{$search}%");
            });
        }

        // Eager load counts
        $branches = $query->withCount([
            'students' => function ($query) {
                $query->where('status', 0);
            },
            'staff' => function ($query) {
                $query->where('status', 0);
            }

        ])->orderBy('id', 'desc')->paginate($perPage);

        $branches->getCollection()->transform(function ($branch) {

            $pending = FeeManagement::where('installment_status', 'pending')
                ->whereHas('student', function ($q) use ($branch) {
                    $q->where('branch_id', $branch->id);
                })
                ->sum('amount');

            $paid = FeeManagement::where('installment_status', 'paid')
                ->whereHas('student', function ($q) use ($branch) {
                    $q->where('branch_id', $branch->id);
                })
                ->sum('amount');

            $branch->total_pending_amount = (float) $pending;
            $branch->total_revenue_amount = (float) $paid;

            return $branch;
        });
        // Get total stats
        $totalBranches = Branch::count();
        $totalStudents = Student::where('status', 0)->count();
        $totalStaff = Staff::where('status', 0)->count();
        $activeBranches = Branch::where('status', 0)->count();



        return response()->json([
            'status' => true,
            'message' => 'Branch List retrieved successfully',
            'data' => $branches,
            'stats' => [
                'total_branches' => $totalBranches,
                'total_students' => $totalStudents,
                'total_staff' => $totalStaff,
                'active_branches' => $activeBranches
            ]
        ], 200);
    }

    public function addBranch(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'branch_name' => 'required|string|min:3|max:255|unique:branches,branch_name',
            'mobile' => 'required|string|size:10|unique:branches,branch_mobile',
            'branch_head' => 'required|string|max:255',
            'gst_no' => 'required|string|max:50',
            'pan_no' => 'nullable|string|size:10',
            'email' => 'nullable|email',
            'address' => 'nullable|string|max:500',
            'latitude' => 'nullable|numeric|between:-90,90',
            'longitude' => 'nullable|numeric|between:-180,180',
            'instagram_url' => 'nullable|url|max:255',
            'facebook_url' => 'nullable|url|max:255',
            'x_url' => 'nullable|url|max:255',
            'youtube_url' => 'nullable|url|max:255',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'status' => false,
                'errors' => $validator->errors()
            ], 422);
        }

        $branch = Branch::create([
            'branch_name' => $request->branch_name,
            'branch_mobile' => $request->mobile,
            'branch_email' => $request->email,
            'branch_head' => $request->branch_head,
            'gst_number' => $request->gst_no,
            'pan_number' => $request->pan_no,
            'address' => $request->address,
            'latitude' => $request->latitude,
            'longitude' => $request->longitude,
            'instagram_url' => $request->instagram_url,
            'facebook_url' => $request->facebook_url,
            'x_url' => $request->x_url,
            'youtube_url' => $request->youtube_url,
            'created_by' => auth()->user()->staff_id ?? 0,
            'updated_by' => auth()->user()->staff_id ?? 0,
        ]);

        return response()->json([
            'status' => true,
            'message' => 'Branch created successfully',
            'data' => $branch
        ], 201);
    }

    public function updateBranch(Request $request, $id)
    {
        $branch = Branch::findOrFail($id);

        $validator = Validator::make($request->all(), [
            'branch_name' => 'required|string|min:3|max:255|unique:branches,branch_name,' . $id,
            'mobile' => 'required|size:10|unique:branches,branch_mobile,' . $id,
            'branch_head' => 'required|string|max:255',
            'gst_no' => 'required|string|max:50',
            'pan_no' => 'nullable|string|size:10',
            'email' => 'nullable|email',
            'address' => 'nullable|string|max:500',
            'latitude' => 'nullable|numeric|between:-90,90',
            'longitude' => 'nullable|numeric|between:-180,180',
            'instagram_url' => 'nullable|url|max:255',
            'facebook_url' => 'nullable|url|max:255',
            'x_url' => 'nullable|url|max:255',
            'youtube_url' => 'nullable|url|max:255',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'status' => false,
                'errors' => $validator->errors()
            ], 422);
        }

        $branch->update([
            'branch_name' => $request->branch_name,
            'branch_mobile' => $request->mobile,
            'branch_email' => $request->email,
            'branch_head' => $request->branch_head,
            'gst_number' => $request->gst_no,
            'pan_number' => $request->pan_no,
            'address' => $request->address,
            'latitude' => $request->latitude,
            'longitude' => $request->longitude,
            'instagram_url' => $request->instagram_url,
            'facebook_url' => $request->facebook_url,
            'x_url' => $request->x_url,
            'youtube_url' => $request->youtube_url,
            'updated_by' => auth()->user()->staff_id ?? 0,
        ]);

        return response()->json([
            'status' => true,
            'message' => 'Branch updated successfully',
            'data' => $branch
        ], 200);
    }

    public function deleteBranch($id)
    {
        $branch = Branch::find($id);

        if (!$branch) {
            return response()->json([
                'status' => false,
                'message' => 'Branch not found'
            ], 404);
        }

        $branch->delete();

        return response()->json([
            'status' => true,
            'message' => 'Branch deleted successfully'
        ]);
    }

    public function updateBranchStatus(Request $request, $id)
    {
        $branch = Branch::find($id);

        if (!$branch) {
            return response()->json([
                'status' => false,
                'message' => 'Branch not found'
            ], 404);
        }

        $validator = Validator::make($request->all(), [
            'status' => 'required|in:active,inactive'
        ]);

        if ($validator->fails()) {
            return response()->json([
                'status' => false,
                'errors' => $validator->errors()
            ], 422);
        }

        $branch->update([
            'status' => $request->status === 'active' ? 0 : 1
        ]);

        return response()->json([
            'status' => true,
            'message' => 'Branch status updated successfully'
        ]);
    }

        public function branchList(Request $request)
    {
        $branch = Branch::where('status', 0)->select('branch_name as name','id')->get();

        if (!$branch) {
            return response()->json([
                'status' => false,
                'message' => 'Branch Not found'
            ], 401);
        }

        return response()->json([
            'status'  =>  200,
            'message' => 'Branch List successful',
            'data'    =>  $branch
        ], 200);
    }

}
