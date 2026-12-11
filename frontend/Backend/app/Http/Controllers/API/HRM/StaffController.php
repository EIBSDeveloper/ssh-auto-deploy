<?php

namespace App\Http\Controllers\API\HRM;

use App\Http\Controllers\Controller;
use Illuminate\Support\Facades\Validator;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Cookie;
use Carbon\Carbon;
use Illuminate\Support\Facades\DB;
use App\Models\User;
use App\Models\SkillTags;
use App\Models\Staff;
use App\Models\Batch;
use App\Models\Course;
use App\Models\StaffKPI;
use App\Models\StaffKRA;
use App\Models\StaffDocument;
use App\Models\StaffCheckInOut;
use App\Models\StaffAttendance;
use App\Models\Training;
use App\Models\Branch;
use Nette\Schema\Elements\Structure;
use Illuminate\Support\Facades\Storage;
use App\Constants\DepartmentKPIConfig;
use App\Models\Task;


class StaffController extends Controller
{
     public function listStaff(Request $request)
    {
        $user = $request->user();
        $query = Staff::with([
            'departments:id,name',
            'role_permissions:id,role_name'
        ]);

        // SEARCH
        if ($request->filled('search')) {
            $search = $request->search;
            $query->where(function ($q) use ($search) {
                $q->where('staff_name', 'like', "%{$search}%")
                    ->orWhere('staff_mobile', 'like', "%{$search}%")
                    ->orWhere('staff_email', 'like', "%{$search}%")
                    ->orWhere('user_name', 'like', "%{$search}%")
                    ->orWhereHas('departments', function ($s) use ($search) {
                        $s->where('name', 'like', "%{$search}%");
                    });
            });
        }

        // Filter by status
        if ($request->filled('status')) {
            $query->where('status', $request->status);
        }

        // Filter by branch
        if ($request->filled('branch_id')) {
            $query->where('branch_ids', $request->branch_id);
        }

        // Filter by department
        if ($request->filled('department_id')) {
            $query->where('department_id', $request->department_id);
        }

        // PAGINATION
        $perPage = $request->per_page ?? 25;

        // IMPORTANT: Include role_id for the role_permissions relationship
        $staffs = $query
            ->select('id', 'staff_name', 'staff_mobile', 'staff_email', 'status', 'staff_pic',
                    'badge_id', 'rating', 'user_name', 'password','department_id', 'branch_ids',
                    'doj', 'salary', 'address', 'role_id','shift_id', 'skills')
            ->where('status','!=', 2);

        // Only apply branch filter if user does NOT have all_branch permission
        // Using the helper method from User model
        if (!$user->hasPermission('staff.all_branch')) {
            $staffs = $staffs->where('branch_ids', $user->branch_id);
        }

        $staffs = $staffs->latest()->paginate($perPage);

        return response()->json([
            'status' => true,
            'message' => 'Staff list retrieved successfully',
            'data' => $staffs
        ], 200);
    }


    public function usernameCheck(Request $request)
    {
        $request->validate([
            'username' => 'required|string'
        ]);

        $username = $request->username;
        $staffId = $request->staff_id; // For update scenario

        // Check if username exists
        $query = Staff::where('user_name', $username);

        if ($staffId) {
            $query->where('id', '!=', $staffId);
        }

        $exists = $query->exists();

        if (!$exists) {
            return response()->json([
                'status' => true,
                'available' => true,
                'message' => 'Username is available',
                'suggestions' => []
            ]);
        }

        // Generate username suggestions
        $suggestions = $this->generateUsernameSuggestions($request->name, $request->mobile);

        // Filter out already taken suggestions
        $availableSuggestions = [];
        foreach ($suggestions as $suggestion) {
            if (!Staff::where('user_name', $suggestion)->exists()) {
                $availableSuggestions[] = $suggestion;
            }
        }

        return response()->json([
            'status' => true,
            'available' => false,
            'message' => 'Username already taken',
            'suggestions' => array_slice($availableSuggestions, 0, 5)
        ]);
    }

    private function generateUsernameSuggestions($name, $mobile)
    {
        $suggestions = [];

        // Clean the name
        $cleanName = strtolower(preg_replace('/[^a-zA-Z0-9]/', '', $name));

        // Get last 4 digits of mobile
        $mobileLast4 = substr($mobile, -4);

        // Generate various combinations
        $suggestions[] = $cleanName . $mobileLast4;
        $suggestions[] = $cleanName . rand(100, 999);
        $suggestions[] = substr($cleanName, 0, 5) . $mobileLast4;
        $suggestions[] = $mobileLast4 . $cleanName;
        $suggestions[] = $cleanName . date('d');
        $suggestions[] = substr($cleanName, 0, 3) . $mobileLast4 . rand(10, 99);

        // Remove duplicates
        $suggestions = array_unique($suggestions);

        return $suggestions;
    }

    private function generateBadgeId()
    {
        $year = date('Y');
        $lastStaff = Staff::orderBy('id', 'desc')->first();

        if (!$lastStaff) {
            $number = 1;
        } else {
            $lastBadgeId = $lastStaff->badge_id;
            preg_match('/STF-(\d+)-' . $year . '/', $lastBadgeId, $matches);
            $number = isset($matches[1]) ? intval($matches[1]) + 1 : 1;
        }

        return 'STF-' . str_pad($number, 4, '0', STR_PAD_LEFT) . '-' . $year;
    }

    public function addStaff(Request $request)
    {
        // Validate request
        $validator = Validator::make($request->all(), [
            'name'          => 'required|string|min:3|max:255|unique:staffs,staff_name',
            'mobile'        => 'required|min:10|max:10|unique:staffs,staff_mobile',
            'email'         => 'required|email|unique:staffs,staff_email',
            'role_id'       => 'required|exists:role_permissions,id',
            'branch_id'     => 'required',
            'department_id' => 'required|exists:departments,id',
            'doj'           => 'nullable',
            'salary'        => 'required|numeric',
            'address'       => 'nullable|string',
            'image'         => 'nullable|image|mimes:jpeg,png,jpg|max:2048',
            'user_name'     => 'required|string|unique:staffs,user_name',
            'password'      => 'required|min:6',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'status' => false,
                'errors' => $validator->errors()
            ], 422);
        }

        DB::beginTransaction();

        try {
            $user = $request->user();
            // Handle image upload
            $imagePath = null;
            if ($request->hasFile('image')) {
                $imagePath = $request->file('image')->store('staff_images', 'public');
            }


            $cleanDate = preg_replace('/\s\(.+\)$/', '', $request->doj);


            // Create staff
            $staff = Staff::create([
                'badge_id'      => $this->generateBadgeId(),
                'staff_name'    => ucfirst($request->name),
                'staff_mobile'  => $request->mobile,
                'staff_email'   => $request->email,
                'doj'           => \Carbon\Carbon::parse($cleanDate),
                'address'       => $request->address,
                'salary'        => $request->salary,
                'department_id' => $request->department_id,
                'role_id'       => $request->role_id,
                'shift_id'       => $request->shift_id,
                'branch_ids'    => $request->branch_id,
                'user_name'     => $request->user_name,
                'password'      => $request->password,
                'skills' => $request->skills,
                'staff_pic'     => $imagePath,
                'created_by'    => $user->staff_id ?? 0,
                'updated_by'    => $user->staff_id ?? 0,
            ]);

            // Create user account
            $user = User::create([
                'staff_id'   => $staff->id,
                'role_id'    => $request->role_id,
                'branch_id'  => $request->branch_id,
                'email'      => $request->email,
                'name'       => $request->user_name,
                'password'   => Hash::make($request->password),
            ]);

            DB::commit();

            return response()->json([
                'status' => true,
                'message' => 'Staff created successfully',
                'data' => $staff->load('departments', 'role_permissions')
            ], 201);

        } catch (\Exception $e) {
            DB::rollback();
            return response()->json([
                'status' => false,
                'message' => 'Failed to create staff: ' . $e->getMessage()
            ], 500);
        }
    }

    public function updateStaff(Request $request, $id)
    {
        $staff = Staff::find($id);

        if (!$staff) {
            return response()->json([
                'status' => false,
                'message' => 'Staff not found'
            ], 404);
        }



        $validator = Validator::make($request->all(), [
            'staff_name'    => 'sometimes|string|min:3|max:255|unique:staffs,staff_name,' . $id,
            'name'          => 'sometimes|string|min:3|max:255|unique:staffs,staff_name,' . $id,
            'mobile'        => 'sometimes|min:10|max:10|unique:staffs,staff_mobile,' . $id,
            'email'         => 'sometimes|email|unique:staffs,staff_email,' . $id,
            'role_id'       => 'sometimes|exists:role_permissions,id',
            'branch_id'     => 'sometimes',
            'department_id' => 'sometimes|exists:departments,id',
            'doj'           => 'nullable',
            'salary'        => 'sometimes|numeric',
            'address'       => 'nullable|string',
            'image'         => 'nullable|image|mimes:jpeg,png,jpg|max:2048',
            'user_name'     => 'sometimes|string|unique:staffs,user_name,' . $id,
            'password'      => 'nullable|min:6',
            'status'        => 'sometimes|in:ACTIVE,INACTIVE,0,1'
        ]);

        if ($validator->fails()) {
            return response()->json([
                'status' => false,
                'errors' => $validator->errors()
            ], 422);
        }

        DB::beginTransaction();

        try {
            $updateData = [];

            // Handle staff_name (accept both 'staff_name' and 'name' fields)
            if ($request->filled('staff_name')) {
                $updateData['staff_name'] = ucfirst($request->staff_name);
            } elseif ($request->filled('name')) {
                $updateData['staff_name'] = ucfirst($request->name);
            }

            // Handle mobile
            if ($request->filled('mobile')) {
                $updateData['staff_mobile'] = $request->mobile;
            }

            // Handle email
            if ($request->filled('email')) {
                $updateData['staff_email'] = $request->email;
            }

            // Handle role_id
            if ($request->filled('role_id')) {
                $updateData['role_id'] = $request->role_id;
            }
            // Handle shift_id
            if ($request->filled('shift_id')) {
                $updateData['shift_id'] = $request->shift_id;
            }

            // Handle branch_id
            if ($request->filled('branch_id')) {
                $updateData['branch_ids'] = $request->branch_id;
            }

            // Handle department_id
            if ($request->filled('department_id')) {
                $updateData['department_id'] = $request->department_id;
            }

            // Handle doj - fix date parsing
            if ($request->filled('doj')) {
                try {
                    $doj = $request->doj;
                    // If it's a string date from form
                    if (is_string($doj)) {
                        // Remove timezone info if present
                        $cleanDate = preg_replace('/\s\(.+\)$/', '', $doj);
                        $updateData['doj'] = \Carbon\Carbon::parse($cleanDate)->format('Y-m-d');
                    } elseif ($doj instanceof \DateTime) {
                        $updateData['doj'] = $doj->format('Y-m-d');
                    } else {
                        $updateData['doj'] = \Carbon\Carbon::parse($doj)->format('Y-m-d');
                    }
                } catch (\Exception $e) {
                    $updateData['doj'] = null;
                }
            }

            // Handle salary
            if ($request->filled('salary')) {
                $updateData['salary'] = $request->salary;
            }

            // Handle address - FIX: Check if address is provided (even if empty string)
            if ($request->has('address')) {
                $updateData['address'] = $request->address ?: null;
            }

            // Handle user_name
            if ($request->filled('user_name')) {
                $updateData['user_name'] = $request->user_name;
            }
            // Handle skills
            if ($request->filled('skills')) {
                $updateData['skills'] = $request->skills;
            }

            // Handle password
            if ($request->filled('password') && $request->password) {
                $updateData['password'] = $request->password;
            }


            // Handle image upload
            if ($request->hasFile('image')) {
                $imagePath = $request->file('image')->store('staff_images', 'public');
                $updateData['staff_pic'] = $imagePath;
            }

            $updateData['updated_by'] = auth()->id() ?? 1;



            // Perform update
            $staff->update($updateData);

            // Update user account
            $user = User::where('staff_id', $staff->id)->first();
            if ($user) {
                $userUpdate = [];
                if ($request->filled('email')) {
                    $userUpdate['email'] = $request->email;
                }
                if ($request->filled('user_name')) {
                    $userUpdate['name'] = $request->user_name;
                }
                if ($request->filled('password') && $request->password) {
                    $userUpdate['password'] = Hash::make($request->password);
                }
                if ($request->filled('role_id')) {
                    $userUpdate['role_id'] = $request->role_id;
                }
                if ($request->filled('branch_id')) {
                    $userUpdate['branch_id'] = $request->branch_id;
                }

                if (!empty($userUpdate)) {
                    $user->update($userUpdate);
                }
            }

            DB::commit();

            $updatedStaff = Staff::with('departments', 'role_permissions')->find($id);

            // Convert status to integer for frontend consistency
            $updatedStaff->status = $updatedStaff->status === 'ACTIVE' ? 1 : 0;

            return response()->json([
                'status' => true,
                'message' => 'Staff updated successfully',
                'data' => $updatedStaff
            ], 200);

        } catch (\Exception $e) {
            DB::rollback();
            \Log::error('Staff update failed: ' . $e->getMessage());
            return response()->json([
                'status' => false,
                'message' => 'Failed to update staff: ' . $e->getMessage()
            ], 500);
        }
    }

    public function deleteStaff($id)
    {
        $staff = Staff::find($id);

        if (!$staff) {
            return response()->json([
                'status' => false,
                'message' => 'Staff not found'
            ], 404);
        }

        DB::beginTransaction();

        try {
            // Delete associated user
            $staff = Staff::find($id);

            // Delete staff
            $staff->status = 2;
            $staff->update();


            DB::commit();

            return response()->json([
                'status' => true,
                'message' => 'Staff deleted successfully'
            ], 200);

        } catch (\Exception $e) {
            DB::rollback();
            return response()->json([
                'status' => false,
                'message' => 'Failed to delete staff: ' . $e->getMessage()
            ], 500);
        }
    }

    public function getStaff(Request $request, $id)
    {

        $staff = Staff::with(['departments', 'role_permissions'])->find($id);

        if (!$staff) {
            return response()->json([
                'status' => false,
                'message' => 'Staff not found'
            ], 404);
        }

        return response()->json([
            'status' => true,
            'message' => 'Staff retrieved successfully',
            'data' => $staff
        ], 200);
    }

    public function updateStaffStatus(Request $request, $id)
    {
        $request->validate([
            'status' => 'required|in:ACTIVE,INACTIVE'
        ]);

        $staff = Staff::find($id);

        if (!$staff) {
            return response()->json([
                'status' => false,
                'message' => 'Staff not found'
            ], 404);
        }

        $staff->update([
            'status' => $request->status === 'ACTIVE' ? 0 : 1,
            'updated_by' => auth()->user()->staff_id ?? 1
        ]);

        return response()->json([
            'status' => true,
            'message' => 'Staff status updated successfully',
            'data' => $staff
        ], 200);
    }

    public function staffList(Request $request)
    {
         $user = $request->user();
         $Staff = Staff::where('status', 0)->where('branch_ids', $user->branch_id)->select('staff_name','id')->get();

        if (!$Staff) {
            return response()->json([
                'status' => false,
                'message' => 'Staff Not found'
            ], 401);
        }

        return response()->json([
            'status'  =>  200,
            'message' => 'Staff List successful',
            'data'    =>  $Staff
        ], 200);
    }
     public function SkillTagsList(Request $request)
    {
         $SkillTags = SkillTags::where('status', 0)->select('name','id')->get();

        if (!$SkillTags) {
            return response()->json([
                'status' => false,
                'message' => 'Skill Tags Not found'
            ], 401);
        }

        return response()->json([
            'status'  =>  200,
            'message' => 'Skill Tags List successful',
            'data'    =>  $SkillTags
        ], 200);
    }

    public function getStaffBySkills(Request $request)
    {
        $courseId = $request->course_id;
        $user = $request->user();

        $course = Course::find($courseId);

        if (!$course) {
            return response()->json([
                'status' => false,
                'message' => 'Course not found'
            ], 404);
        }

        // Trainer staff (department_id = 5)
        $trainers = Staff::where('status', 0)->where('branch_ids', $user->branch_id)->where('department_id', 5)->get();

        // Common staff (all active staff excluding trainers or all staff)
        $commonStaff = Staff::where('status', 0)->where('branch_ids', $user->branch_id)->get();

        return response()->json([
            'status' => 200,
            'message' => 'All staff fetched successfully',
            'trainers' => $trainers->values(),
            'common_staff' => $commonStaff->values(),
            'total_trainers' => $trainers->count(),
            'total_staff' => $commonStaff->count()
        ]);
    }

    // Check staff availability for batch timing
    public function checkStaffAvailability(Request $request)
    {
        $request->validate([
            'staff_id' => 'required|array',
            'start_date' => 'required|date',
            'end_date' => 'required|date',
            'start_time' => 'required',
            'end_time' => 'required',
            'batch_id' => 'nullable|integer',
            'schedule' => 'nullable|string',
        ]);

        $conflicts = [];

        foreach ($request->staff_id as $staffId) {
            $dates = $this->getDatesBetween($request->start_date, $request->end_date);

            foreach ($dates as $date) {
                // Skip invalid schedule days
                if ($request->schedule && !$this->isValidScheduleDay($date, $request->schedule)) {
                    continue;
                }

                // Check for time overlap on this specific date
                $conflictingBatch = Batch::where(function($q) use ($staffId) {
                    $q->where('trainer_id', $staffId)
                    ->orWhere('co_trainer', $staffId)
                    ->orWhere('support_staff', $staffId);
                })
                ->whereDate('start_date', '<=', $date)
                ->whereDate('end_date', '>=', $date)
                ->where('status', 0)
                ->where(function($q) use ($request) {
                    // Check for time overlap
                    $q->where(function($sub) use ($request) {
                        // New batch starts during existing batch
                        $sub->where('start_time', '<=', $request->start_time)
                            ->where('end_time', '>', $request->start_time);
                    })->orWhere(function($sub) use ($request) {
                        // New batch ends during existing batch
                        $sub->where('start_time', '<', $request->end_time)
                            ->where('end_time', '>=', $request->end_time);
                    })->orWhere(function($sub) use ($request) {
                        // New batch completely contains existing batch
                        $sub->where('start_time', '>=', $request->start_time)
                            ->where('end_time', '<=', $request->end_time);
                    })->orWhere(function($sub) use ($request) {
                        // Existing batch completely contains new batch
                        $sub->where('start_time', '<=', $request->start_time)
                            ->where('end_time', '>=', $request->end_time);
                    });
                })
                ->when($request->has('batch_id') && $request->batch_id, function($q) use ($request) {
                    $q->where('id', '!=', $request->batch_id);
                })
                ->first();

                if ($conflictingBatch) {
                    $staff = Staff::find($staffId);
                    $conflicts[] = [
                        'staff_id' => $staffId,
                        'staff_name' => $staff->staff_name,
                        'conflicting_batch' => $conflictingBatch->batch_name,
                        'conflicting_date' => $date,
                        'conflicting_time' => $conflictingBatch->start_time . ' - ' . $conflictingBatch->end_time,
                        'requested_time' => $request->start_time . ' - ' . $request->end_time
                    ];
                }
            }
        }

        return response()->json([
            'status' => 200,
            'available' => empty($conflicts),
            'conflicts' => $conflicts
        ]);
    }

    private function isValidScheduleDay($date, $schedule)
    {
        $dayOfWeek = date('N', strtotime($date));
        // 1 = Monday ... 7 = Sunday

        if ($schedule === 'weekdays') {
            return $dayOfWeek >= 1 && $dayOfWeek <= 5;
        }

        if ($schedule === 'weekends') {
            return $dayOfWeek == 6 || $dayOfWeek == 7;
        }

        return true; // full week
    }

     private function getDatesBetween($start, $end)
    {
        $dates = [];
        $current = strtotime($start);
        $endTime = strtotime($end);

        while ($current <= $endTime) {
            $dates[] = date('Y-m-d', $current);
            $current = strtotime("+1 day", $current);
        }

        return $dates;
    }

     public function getProfile(Request $request)
    {
        $user = $request->user();
        $staff = Staff::with('role_permissions:id,role_name')
            ->find($user->staff_id);

        return response()->json([
            'status' => true,
            'data' => $staff
        ]);
    }

    // Update profile (single function for image and/or password)
     public function updateProfile(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'staff_pic' => 'nullable|image|max:2048',
            'current_password' => 'required_with:new_password',
            'new_password' => 'nullable|min:6',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'status' => false,
                'errors' => $validator->errors()
            ], 422);
        }

        $user = $request->user();
        $staff = Staff::find($user->staff_id);

        if (!$staff) {
            return response()->json([
                'status' => false,
                'message' => 'Staff not found'
            ], 404);
        }

        $updated = false;

        // Update profile image if provided
        if ($request->hasFile('staff_pic')) {
            // Delete old image
            if ($staff->staff_pic) {
                Storage::disk('public')->delete($staff->staff_pic);
            }

            $path = $request->file('staff_pic')->store('staff_images', 'public');
            $staff->staff_pic = $path;
            $updated = true;
        }


        // Update password if provided
        if ($request->filled('new_password')) {
            // Verify current password
            if (!Hash::check($request->current_password, $staff->password)) {
                return response()->json([
                    'status' => false,
                    'message' => 'Current password is incorrect'
                ], 422);
            }

            $newHashedPassword = Hash::make($request->new_password);

            // Update password in both staff and users tables
            $staff->password = $request->new_password;

            // Also update user table password if exists
            $userModel = User::find($user->id);
            if ($userModel) {
                $userModel->password = $newHashedPassword;
                $userModel->save();
            }

            $updated = true;
        }

        if ($updated) {
            $staff->save();

            return response()->json([
                'status' => true,
                'message' => 'Profile updated successfully',
                'data' => $staff
            ]);
        }

        return response()->json([
            'status' => false,
            'message' => 'No changes to save'
        ], 400);
    }

     /**
     * Get staff details for view
     */


    // public function staffView(Request $request, $id)
    // {
    //     try {
    //         // Get month parameter from request
    //         $monthParam = $request->query('month');

    //         if ($monthParam) {
    //             $monthNum = date('n', strtotime($monthParam));
    //             $yearNum = date('Y', strtotime($monthParam));
    //         } else {
    //             $monthNum = date('n');
    //             $yearNum = date('Y');
    //         }

    //         $staff = Staff::with([
    //             'departments:id,name',
    //             'role_permissions:id,role_name',
    //             'documents',
    //         ])->findOrFail($id);

    //         $departmentId = $staff->departments->id ?? null;
    //         $documents = $staff->documents ?? collect();

    //         // ========== STATIC DEPARTMENT KRA (from config) ==========
    //         $staticKra = null;
    //         $predefinedKPIs = DepartmentKPIConfig::getKPIsByDepartment($departmentId);
    //         $kraTitle = DepartmentKPIConfig::getKraTitle($departmentId);

    //         if (!empty($predefinedKPIs)) {
    //             $kpis = [];

    //             foreach ($predefinedKPIs as $kpiConfig) {
    //                 // Get existing KPI for this specific month/year
    //                 $existingKPI = StaffKPI::where('staff_id', $id)
    //                     ->where('metric_name', $kpiConfig['metric_name'])
    //                     ->where('month', $monthNum)
    //                     ->where('year', $yearNum)
    //                     ->whereNull('kra_id') // Static KPIs have no kra_id
    //                     ->first();

    //                 $kpis[] = [
    //                     'id' => $existingKPI->id ?? null,
    //                     'metric_name' => $kpiConfig['metric_name'],
    //                     'target' => $existingKPI->target ?? null,
    //                     'weightage' => $existingKPI->weightage ?? null,
    //                     'benchmark' => $existingKPI->benchmark ?? null,
    //                     'achieved_value' => $existingKPI->value_set ?? null,  // Use value_set column
    //                     'achieved_notes' => $existingKPI->achieved_notes ?? null,
    //                 ];
    //             }

    //             $staticKra = [
    //                 'id' => null,
    //                 'kra_title' => $kraTitle,
    //                 'weightage' => 100,
    //                 'description' => 'Key performance indicators for ' . ($staff->departments->name ?? 'Department') . ' department',
    //                 'is_static' => true,
    //                 'kpis' => $kpis
    //             ];
    //         }

    //         // ========== CUSTOM KRAs (User Created) ==========
    //         $customKras = StaffKRA::where('staff_id', $id)
    //             ->where('is_static', '!=', true)
    //             ->with(['kpis' => function($query) use ($monthNum, $yearNum) {
    //                 $query->where('month', $monthNum)->where('year', $yearNum);
    //             }])
    //             ->orderBy('created_at', 'desc')
    //             ->get()
    //             ->map(function($kra) {
    //                 return [
    //                     'id' => $kra->id,
    //                     'kra_title' => $kra->kra_title,
    //                     'weightage' => $kra->weightage,
    //                     'description' => $kra->description,
    //                     'month_year' => $kra->month_year,
    //                     'is_static' => false,
    //                     'kpis' => $kra->kpis->map(function($kpi) {
    //                         return [
    //                             'id' => $kpi->id,
    //                             'metric_name' => $kpi->metric_name,
    //                             'target' => $kpi->target,
    //                             'weightage' => $kpi->weightage,
    //                             'benchmark' => $kpi->benchmark,
    //                             'achieved_value' => $kpi->value_set ?? null,  // Use value_set column
    //                             'achieved_notes' => $kpi->achieved_notes ?? null,
    //                         ];
    //                     })->values()
    //                 ];
    //             });

    //         // Merge KRAs
    //         $allKras = [];
    //         if ($staticKra && !empty($staticKra['kpis'])) {
    //             $allKras[] = $staticKra;
    //         }
    //         $allKras = array_merge($allKras, $customKras->toArray());

    //         return response()->json([
    //             'status' => true,
    //             'data' => [
    //                 'id' => $staff->id,
    //                 'name' => $staff->staff_name,
    //                 'email' => $staff->staff_email,
    //                 'phone' => $staff->staff_mobile,
    //                 'avatar' => $staff->profile_image_url,
    //                 'role' => $staff->role_permissions->role_name ?? 'N/A',
    //                 'department' => $staff->departments->name ?? 'N/A',
    //                 'department_id' => $departmentId,
    //                 'doj' => $staff->doj,
    //                 'salary' => $staff->salary,
    //                 'address' => $staff->address,
    //                 'branch_name' => $staff->branch->branch_name ?? null,
    //                 'shift_name' => $staff->shift->shift_name ?? null,
    //                 'skills' => $staff->skills,
    //                 'rating' => $staff->rating,
    //                 'documents' => $documents->map(function($doc) {
    //                     return [
    //                         'id' => $doc->id,
    //                         'name' => $doc->name,
    //                         'document_name' => $doc->document_name,
    //                         'document_url' => $doc->document_url,
    //                     ];
    //                 })->values(),
    //                 'kras' => $allKras,
    //                 'current_month' => $monthNum,
    //                 'current_year' => $yearNum,
    //                 'month_year' => $yearNum . '-' . str_pad($monthNum, 2, '0', STR_PAD_LEFT)
    //             ]
    //         ], 200);
    //     } catch (\Exception $e) {
    //         return response()->json([
    //             'status' => false,
    //             'message' => 'Failed to fetch staff details',
    //             'error' => $e->getMessage()
    //         ], 500);
    //     }
    // }

    // public function saveStaticKPITargets(Request $request, $id)
    // {
    //     try {
    //         $validator = Validator::make($request->all(), [
    //             'month' => 'required|integer|min:1|max:12',
    //             'year' => 'required|integer|min:2000|max:2100',
    //             'kpis' => 'required|array',
    //             'kpis.*.metric_name' => 'required|string',
    //             'kpis.*.target' => 'nullable|numeric',
    //             'kpis.*.weightage' => 'nullable|integer|min:0|max:100',
    //             'kpis.*.benchmark' => 'nullable|integer|min:0|max:100'
    //         ]);

    //         if ($validator->fails()) {
    //             return response()->json([
    //                 'status' => false,
    //                 'errors' => $validator->errors()
    //             ], 422);
    //         }

    //         $staff = Staff::findOrFail($id);
    //         $departmentId = $staff->departments->id;

    //         // Get or create static KRA
    //         $staticKra = StaffKRA::firstOrCreate(
    //             [
    //                 'staff_id' => $id,
    //                 'is_static' => true,
    //             ],
    //             [
    //                 'kra_title' => DepartmentKPIConfig::getKraTitle($departmentId),
    //                 'weightage' => 100,
    //                 'description' => 'Department KPI targets',
    //                 'created_by' => auth()->id(),
    //                 'updated_by' => auth()->id()
    //             ]
    //         );

    //         $savedKPIs = [];

    //         foreach ($request->kpis as $kpiData) {
    //             $kpi = StaffKPI::updateOrCreate(
    //                 [
    //                     'staff_id' => $id,
    //                     'kra_id' => $staticKra->id,
    //                     'metric_name' => $kpiData['metric_name'],
    //                     'month' => $request->month,
    //                     'year' => $request->year
    //                 ],
    //                 [
    //                     'target' => $kpiData['target'] ?? 0,
    //                     'weightage' => $kpiData['weightage'] ?? 0,
    //                     'value_set' => $kpiData['achieved_value'] ?? 80,
    //                     'benchmark' => $kpiData['benchmark'] ?? 80,
    //                     'updated_by' => auth()->id()
    //                 ]
    //             );

    //             $savedKPIs[] = $kpi;
    //         }

    //         return response()->json([
    //             'status' => true,
    //             'message' => 'KPI targets saved successfully',
    //             'data' => $savedKPIs
    //         ], 200);

    //     } catch (\Exception $e) {
    //         return response()->json([
    //             'status' => false,
    //             'message' => 'Failed to save KPI targets',
    //             'error' => $e->getMessage()
    //         ], 500);
    //     }
    // }


     /**
     * Staff view with dynamic batch list
     */
    public function staffView(Request $request, $id)
    {
        try {
            // Get month parameter from request
            $monthParam = $request->query('month');

            if ($monthParam) {
                $monthNum = date('n', strtotime($monthParam));
                $yearNum = date('Y', strtotime($monthParam));
            } else {
                $monthNum = date('n');
                $yearNum = date('Y');
            }

            $staff = Staff::with([
                'departments:id,name',
                'role_permissions:id,role_name',
                'documents',
            ])->findOrFail($id);

            $departmentId = $staff->departments->id ?? null;
            $documents = $staff->documents ?? collect();

            // ========== STATIC DEPARTMENT KRA (from config) ==========
            $staticKra = null;
            $predefinedKPIs = DepartmentKPIConfig::getKPIsByDepartment($departmentId);
            $kraTitle = DepartmentKPIConfig::getKraTitle($departmentId);

            // Get custom KRA for this month (if exists)
            $customKra = StaffKRA::where('staff_id', $id)
                ->where('kra_title', $kraTitle)
                ->where('is_static', false)
                ->where('month_year', $yearNum . '-' . str_pad($monthNum, 2, '0', STR_PAD_LEFT))
                ->with(['kpis' => function($query) use ($monthNum, $yearNum) {
                    $query->where('month', $monthNum)->where('year', $yearNum);
                }])
                ->first();

            if (!empty($predefinedKPIs)) {
                $kpis = [];

                foreach ($predefinedKPIs as $kpiConfig) {
                    // Check if this is a dynamic KPI (batch list)
                    // In staffView method, for the batch_list KPI
                    if ($kpiConfig['is_dynamic'] && $kpiConfig['type'] === 'batch_list') {
                        // Get ALL batches with KPI (including achieved ones)
                        $batches = $this->getAllBatchesWithKPI($id, $monthNum, $yearNum);

                        // Get saved KPI values from custom KRA if exists (for the main Batch List KPI record)
                        $existingKPI = null;
                        if ($customKra) {
                            $existingKPI = $customKra->kpis->where('metric_name', $kpiConfig['metric_name'])->first();
                        }

                        // If no KPI exists in custom KRA, check staff_kpis directly
                        if (!$existingKPI) {
                            $existingKPI = StaffKPI::where('staff_id', $id)
                                ->where('metric_name', $kpiConfig['metric_name'])
                                ->where('month', $monthNum)
                                ->where('year', $yearNum)
                                ->whereNull('batch_id') // Only get the main record without batch_id
                                ->first();
                        }

                        $kpis[] = [
                            'id' => $existingKPI->id ?? null,
                            'metric_name' => $kpiConfig['metric_name'],
                            'target' => $existingKPI->target ?? null,
                            'weightage' => $existingKPI->weightage ?? null,
                            'benchmark' => $existingKPI->benchmark ?? null,
                            'achieved_value' => $existingKPI->value_set ?? null,
                            'achieved_notes' => $existingKPI->achieved_notes ?? null,
                            'is_dynamic' => true,
                            'type' => 'batch_list',
                            'batches' => $batches,
                            'total_batches' => count($batches),
                            'achieved_batches' => count(array_filter($batches, function($b) { return $b['is_achieved']; })),
                            'unachieved_batches' => count(array_filter($batches, function($b) { return !$b['is_achieved']; })),
                        ];
                    }

                    else {
                        // Get existing KPI from custom KRA first, then fallback to static
                        $existingKPI = null;
                        if ($customKra) {
                            $existingKPI = $customKra->kpis->where('metric_name', $kpiConfig['metric_name'])->first();
                        }

                        // If not found in custom KRA, check static KRA
                        if (!$existingKPI) {
                            $existingKPI = StaffKPI::where('staff_id', $id)
                                ->where('metric_name', $kpiConfig['metric_name'])
                                ->where('month', $monthNum)
                                ->where('year', $yearNum)
                                ->whereNull('kra_id')
                                ->first();
                        }

                        $kpis[] = [
                            'id' => $existingKPI->id ?? null,
                            'metric_name' => $kpiConfig['metric_name'],
                            'target' => $existingKPI->target ?? null,
                            'weightage' => $existingKPI->weightage ?? null,
                            'benchmark' => $existingKPI->benchmark ?? null,
                            'achieved_value' => $existingKPI->value_set ?? null,
                            'achieved_notes' => $existingKPI->achieved_notes ?? null,
                            'is_dynamic' => false,
                        ];
                    }
                }

                $staticKra = [
                    'id' => $customKra->id ?? null,
                    'kra_title' => $kraTitle,
                    'weightage' => $customKra->weightage ?? 100,
                    'description' => $customKra->description ?? 'Key performance indicators for ' . ($staff->departments->name ?? 'Department') . ' department',
                    'is_static' => $customKra ? false : true,
                    'kpis' => $kpis
                ];
            }

            // ========== CUSTOM KRAs (User Created) ==========
            $customKras = StaffKRA::where('staff_id', $id)
                ->where('is_static', '!=', true)
                ->where('id', '!=', $customKra->id ?? null) // Exclude the one we already used
                ->with(['kpis' => function($query) use ($monthNum, $yearNum) {
                    $query->where('month', $monthNum)->where('year', $yearNum);
                }])
                ->orderBy('created_at', 'desc')
                ->get()
                ->map(function($kra) {
                    return [
                        'id' => $kra->id,
                        'kra_title' => $kra->kra_title,
                        'weightage' => $kra->weightage,
                        'description' => $kra->description,
                        'month_year' => $kra->month_year,
                        'is_static' => false,
                        'kpis' => $kra->kpis->map(function($kpi) {
                            return [
                                'id' => $kpi->id,
                                'metric_name' => $kpi->metric_name,
                                'target' => $kpi->target,
                                'weightage' => $kpi->weightage,
                                'benchmark' => $kpi->benchmark,
                                'achieved_value' => $kpi->value_set ?? null,
                                'achieved_notes' => $kpi->achieved_notes ?? null,
                            ];
                        })->values()
                    ];
                });

            // Merge KRAs
            $allKras = [];
            if ($staticKra && !empty($staticKra['kpis'])) {
                $allKras[] = $staticKra;
            }
            $allKras = array_merge($allKras, $customKras->toArray());

            return response()->json([
                'status' => true,
                'data' => [
                    'id' => $staff->id,
                    'name' => $staff->staff_name,
                    'email' => $staff->staff_email,
                    'phone' => $staff->staff_mobile,
                    'avatar' => $staff->profile_image_url,
                    'role' => $staff->role_permissions->role_name ?? 'N/A',
                    'department' => $staff->departments->name ?? 'N/A',
                    'department_id' => $departmentId,
                    'doj' => $staff->doj,
                    'salary' => $staff->salary,
                    'address' => $staff->address,
                    'branch_name' => $staff->branch->branch_name ?? null,
                    'shift_name' => $staff->shift->shift_name ?? null,
                    'skills' => $staff->skills,
                    'rating' => $staff->rating,
                    'documents' => $documents->map(function($doc) {
                        return [
                            'id' => $doc->id,
                            'name' => $doc->name,
                            'document_name' => $doc->document_name,
                            'document_url' => $doc->document_url,
                        ];
                    })->values(),
                    'kras' => $allKras,
                    'current_month' => $monthNum,
                    'current_year' => $yearNum,
                    'month_year' => $yearNum . '-' . str_pad($monthNum, 2, '0', STR_PAD_LEFT)
                ]
            ], 200);
        } catch (\Exception $e) {
            return response()->json([
                'status' => false,
                'message' => 'Failed to fetch staff details',
                'error' => $e->getMessage()
            ], 500);
        }
    }
    /**
     * Get all batches with KPI for the staff (including achieved ones)
     */
    private function getAllBatchesWithKPI($staffId, $month, $year)
    {
        $staff = Staff::find($staffId);
        if (!$staff || !$staff->departments) {
            return [];
        }

        // Only for sales department
        if (!in_array($staff->departments->id, [
            DepartmentKPIConfig::DEPARTMENT_SALES,
            DepartmentKPIConfig::DEPARTMENT_MARKETING,
        ])) {
            return [];
        }

        // Get all batches with KPI targets
        $batches = Batch::whereNotNull('kpi_target_month')
            ->whereNotNull('kpi_target_month_end')
            ->where('status', '!=', 2) // Not deleted
            ->get();

        $result = [];
        $currentDate = Carbon::create($year, $month, 1);

        foreach ($batches as $batch) {
            $kpiEndDate = Carbon::parse($batch->kpi_target_month_end);

            // Only include if KPI period is still active or ended within this month
            if ($currentDate->gt($kpiEndDate) && $currentDate->month != $kpiEndDate->month) {
                continue;
            }

            // Get KPI from staff_kpis for this batch
            $kpi = StaffKPI::where('staff_id', $staffId)
                ->where('metric_name', 'Batch List')
                ->where('batch_id', $batch->id)
                ->where('month', $month)
                ->where('year', $year)
                ->first();

            // Get enrolled students count
            $enrolledCount = Training::where('batch_id', $batch->id)
                ->where('status', 'active')
                ->count();

            // Get values from KPI if exists, otherwise use defaults
            $target = $kpi ? floatval($kpi->target) : ($batch->kpi_target_month ?? 0);
            $achievedValue = $kpi ? floatval($kpi->value_set) : $enrolledCount;
            $weightage = $kpi ? intval($kpi->weightage) : 0;
            $benchmark = $kpi ? intval($kpi->benchmark) : 80;

            $isAchieved = ($target > 0 && $achievedValue >= $target);
            $remaining = max(0, $target - $achievedValue);

            $result[] = [
                'id' => $batch->id,
                'batch_name' => $batch->batch_name,
                'batch_code' => $batch->batch_code,
                'start_date' => $batch->start_date,
                'end_date' => $batch->end_date,
                'kpi_target_month' => $batch->kpi_target_month,
                'kpi_target_month_end' => $batch->kpi_target_month_end,
                'enrolled_count' => $enrolledCount,
                'capacity' => $batch->capacity ?? 0,
                'target' => $target,
                'achieved_value' => $achievedValue,
                'weightage' => $weightage,
                'benchmark' => $benchmark,
                'is_achieved' => $isAchieved,
                'remaining' => $remaining,
                'kpi_id' => $kpi->id ?? null,
                'has_kpi' => $kpi ? true : false,
            ];
        }

        // Sort: Unachieved first, then achieved
        usort($result, function($a, $b) {
            if ($a['is_achieved'] == $b['is_achieved']) {
                return 0;
            }
            return $a['is_achieved'] ? 1 : -1;
        });

        return $result;
    }

    /**
     * Save static KPI targets including dynamic batch list
     */
    public function saveStaticKPITargets(Request $request, $id)
    {
        try {
            $validator = Validator::make($request->all(), [
                'month' => 'required|integer|min:1|max:12',
                'year' => 'required|integer|min:2000|max:2100',
                'kpis' => 'required|array',
                'kpis.*.metric_name' => 'required|string',
                'kpis.*.target' => 'nullable|numeric',
                'kpis.*.weightage' => 'nullable|integer|min:0|max:100',
                'kpis.*.benchmark' => 'nullable|integer|min:0|max:100',
                'kpis.*.batch_id' => 'nullable|integer|exists:batches,id',
                'kpis.*.achieved_value' => 'nullable|numeric',
                'kpis.*.achieved_notes' => 'nullable|string',
                'kpis.*.is_dynamic' => 'nullable|boolean',
                'kpis.*.type' => 'nullable|string',
            ]);

            if ($validator->fails()) {
                return response()->json([
                    'status' => false,
                    'errors' => $validator->errors()
                ], 422);
            }

            $staff = Staff::findOrFail($id);
            $departmentId = $staff->departments->id;

            // Get or create static KRA - this is the template
            $staticKra = StaffKRA::firstOrCreate(
                [
                    'staff_id' => $id,
                    'is_static' => true,
                ],
                [
                    'kra_title' => DepartmentKPIConfig::getKraTitle($departmentId),
                    'weightage' => 100,
                    'description' => 'Department KPI targets',
                    'created_by' => auth()->user()->staff_id ?? 1,
                    'updated_by' => auth()->user()->staff_id ?? 1
                ]
            );

            // Get or create custom KRA for the specific month - this stores the actual data
            $customKra = StaffKRA::firstOrCreate(
                [
                    'staff_id' => $id,
                    'kra_title' => DepartmentKPIConfig::getKraTitle($departmentId),
                    'is_static' => false,
                    'month_year' => $request->year . '-' . str_pad($request->month, 2, '0', STR_PAD_LEFT),
                ],
                [
                    'weightage' => 100,
                    'description' => 'Monthly KPI targets for ' . $request->month . '/' . $request->year,
                    'created_by' => auth()->user()->staff_id ?? 1,
                    'updated_by' => auth()->user()->staff_id ?? 1
                ]
            );

            $savedKPIs = [];
            $batchData = [];

            foreach ($request->kpis as $kpiData) {
                // Check if this is a dynamic KPI (batch list) - check both is_dynamic and batch_id
                $isDynamic = $kpiData['is_dynamic'] ?? false;
                $hasBatchId = isset($kpiData['batch_id']) && !empty($kpiData['batch_id']);
                $isBatchItem = ($isDynamic || $hasBatchId) && $kpiData['metric_name'] === 'Batch List';

                if ($isBatchItem && $hasBatchId) {
                    // Get batch details from database
                    $batch = Batch::find($kpiData['batch_id']);
                    $batchName = $batch ? $batch->batch_name : 'Batch';
                    $batchCode = $batch ? $batch->batch_code : '';

                    // Save or update KPI for each batch
                    $kpi = StaffKPI::updateOrCreate(
                        [
                            'staff_id' => $id,
                            'kra_id' => $customKra->id,
                            'metric_name' => $kpiData['metric_name'],
                            'month' => $request->month,
                            'year' => $request->year,
                            'batch_id' => $kpiData['batch_id'],
                        ],
                        [
                            'target' => $kpiData['target'] ?? 0,
                            'weightage' => $kpiData['weightage'] ?? 0,
                            'value_set' => $kpiData['achieved_value'] ?? 0,
                            'benchmark' => $kpiData['benchmark'] ?? 80,
                            'is_dynamic' => 1,
                            'achieved_notes' => $kpiData['achieved_notes'] ?? null,
                            'updated_by' => auth()->user()->staff_id ?? 1
                        ]
                    );
                    $savedKPIs[] = $kpi;

                    // Collect batch data for KRA batches field (optional, for reference)
                    $batchData[] = [
                        'id' => $kpiData['batch_id'],
                        'batch_name' => $batchName,
                        'batch_code' => $batchCode,
                        'target' => $kpiData['target'] ?? 0,
                        'weightage' => $kpiData['weightage'] ?? 0,
                        'benchmark' => $kpiData['benchmark'] ?? 80,
                        'achieved_value' => $kpiData['achieved_value'] ?? 0,
                        'is_achieved' => ($kpiData['achieved_value'] ?? 0) >= ($kpiData['target'] ?? 0),
                    ];
                } else {
                    // Regular KPI - save to custom KRA
                    // Skip if this is a batch list without batch_id (should not happen)
                    if ($kpiData['metric_name'] === 'Batch List' && !$hasBatchId) {
                        continue; // Skip this entry
                    }

                    $kpi = StaffKPI::updateOrCreate(
                        [
                            'staff_id' => $id,
                            'kra_id' => $customKra->id,
                            'metric_name' => $kpiData['metric_name'],
                            'month' => $request->month,
                            'year' => $request->year,
                        ],
                        [
                            'target' => $kpiData['target'] ?? 0,
                            'weightage' => $kpiData['weightage'] ?? 0,
                            'value_set' => $kpiData['achieved_value'] ?? 0,
                            'benchmark' => $kpiData['benchmark'] ?? 80,
                            'is_dynamic' => 0,
                            'achieved_notes' => $kpiData['achieved_notes'] ?? null,
                            'updated_by' => auth()->user()->staff_id ?? 1
                        ]
                    );
                    $savedKPIs[] = $kpi;
                }
            }

            // Save batch data in KRA for quick reference
            if (!empty($batchData)) {
                $customKra->update(['batches' => $batchData]);
            }

            return response()->json([
                'status' => true,
                'message' => 'KPI targets saved successfully',
                'data' => $savedKPIs
            ], 200);

        } catch (\Exception $e) {
            \Log::error('Save KPI Error:', ['error' => $e->getMessage(), 'trace' => $e->getTraceAsString()]);
            return response()->json([
                'status' => false,
                'message' => 'Failed to save KPI targets',
                'error' => $e->getMessage()
            ], 500);
        }
    }


    /**
     * Save staff document
     */
    public function staffDocumentSave(Request $request, $id)
    {
        try {
            $validator = Validator::make($request->all(), [
                'name' => 'required|string|max:255',
                'document' => 'required|file|max:10240|mimes:pdf,doc,docx,jpg,jpeg,png'
            ]);

            if ($validator->fails()) {
                return response()->json([
                    'status' => false,
                    'message' => 'Validation failed',
                    'errors' => $validator->errors()
                ], 422);
            }

            $staff = Staff::findOrFail($id);

            $file = $request->file('document');
            $originalName = $file->getClientOriginalName();
            $fileName = time() . '_' . uniqid() . '_' . $originalName;
            $filePath = $file->storeAs('staff_documents/' . $staff->id, $fileName, 'public');

            $document = StaffDocument::create([
                'staff_id' => $staff->id,
                'name' => $request->name,
                'document_path' => $filePath,
                'document_name' => $originalName,
                'mime_type' => $file->getMimeType(),
                'size' => $file->getSize(),
                'created_by' => auth()->user()->staff_id
            ]);

            return response()->json([
                'status' => true,
                'message' => 'Document uploaded successfully',
                'data' => [
                    'id' => $document->id,
                    'name' => $document->name,
                    'document_name' => $document->document_name,
                    'document_url' => $document->document_url
                ]
            ], 201);
        } catch (\Exception $e) {
            return response()->json([
                'status' => false,
                'message' => 'Failed to upload document',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Add KRA
     */
    public function staffAddKRA(Request $request, $id)
    {
        try {
            $validator = Validator::make($request->all(), [
                'kra_title' => 'required|string|max:255',
                'weightage' => 'required|integer|min:0|max:100',
                'description' => 'nullable|string'
            ]);

            if ($validator->fails()) {
                return response()->json([
                    'status' => false,
                    'message' => 'Validation failed',
                    'errors' => $validator->errors()
                ], 422);
            }

            $kra = StaffKRA::create([
                'staff_id' => $id,
                'kra_title' => $request->kra_title,
                'month_year' => $request->month_year,
                'weightage' => $request->weightage,
                'description' => $request->description,
                'created_by' => auth()->id()
            ]);

            return response()->json([
                'status' => true,
                'message' => 'KRA added successfully',
                'data' => $kra
            ], 201);
        } catch (\Exception $e) {
            return response()->json([
                'status' => false,
                'message' => 'Failed to add KRA',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Update KRA
     */
    public function staffUpdateKRA(Request $request, $id)
    {
        try {
            $kra = StaffKRA::findOrFail($id);

            $validator = Validator::make($request->all(), [
                'kra_title' => 'sometimes|string|max:255',
                'month_year' => 'sometimes',
                'weightage' => 'sometimes|integer|min:0|max:100',
                'description' => 'nullable|string'
            ]);

            if ($validator->fails()) {
                return response()->json([
                    'status' => false,
                    'message' => 'Validation failed',
                    'errors' => $validator->errors()
                ], 422);
            }

            $kra->update($request->only(['kra_title', 'weightage', 'description','month_year']) + ['updated_by' => auth()->id()]);

            return response()->json([
                'status' => true,
                'message' => 'KRA updated successfully',
                'data' => $kra
            ], 200);
        } catch (\Exception $e) {
            return response()->json([
                'status' => false,
                'message' => 'Failed to update KRA',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Delete KRA
     */
    public function staffDeleteKRA($id)
    {
        try {
            $kra = StaffKRA::findOrFail($id);
            $kra->delete();

            return response()->json([
                'status' => true,
                'message' => 'KRA deleted successfully'
            ], 200);
        } catch (\Exception $e) {
            return response()->json([
                'status' => false,
                'message' => 'Failed to delete KRA',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Add KPI
     */
    public function staffAddKPI(Request $request, $id)
    {
        try {
            $validator = Validator::make($request->all(), [
                'kra_id' => 'required|exists:staff_kras,id',
                'metric_name' => 'required|string|max:255',
                'target' => 'required|string',
                'current' => 'nullable|string',
                'score' => 'nullable|integer|min:0|max:100',
                'weightage' => 'required|integer|min:0|max:100'
            ]);

            if ($validator->fails()) {
                return response()->json([
                    'status' => false,
                    'message' => 'Validation failed',
                    'errors' => $validator->errors()
                ], 422);
            }

            $kpi = StaffKPI::create([
                'kra_id' => $request->kra_id,
                'metric_name' => $request->metric_name,
                'target' => $request->target,
                'current' => $request->current,
                'score' => $request->score,
                'weightage' => $request->weightage,
                'created_by' => auth()->id()
            ]);

            return response()->json([
                'status' => true,
                'message' => 'KPI added successfully',
                'data' => $kpi
            ], 201);
        } catch (\Exception $e) {
            return response()->json([
                'status' => false,
                'message' => 'Failed to add KPI',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Add Bulk KPIs
     */
    public function staffAddBulkMetrics(Request $request, $id)
    {
        try {
            $validator = Validator::make($request->all(), [
                'kra_id' => 'required|exists:staff_kras,id',
                'metrics' => 'required|array',
                'metrics.*.metric_name' => 'required|string|max:255',
                'metrics.*.target' => 'required|string',
                'metrics.*.weightage' => 'required|integer|min:0|max:100'
            ]);

            if ($validator->fails()) {
                return response()->json([
                    'status' => false,
                    'message' => 'Validation failed',
                    'errors' => $validator->errors()
                ], 422);
            }

            $kpis = [];
            foreach ($request->metrics as $metric) {
                $kpis[] = StaffKPI::create([
                    'kra_id' => $request->kra_id,
                    'metric_name' => $metric['metric_name'],
                    'target' => $metric['target'],
                    'current' => $metric['current'] ?? null,
                    'score' => $metric['score'] ?? null,
                    'weightage' => $metric['weightage'],
                    'created_by' => auth()->id()
                ]);
            }

            return response()->json([
                'status' => true,
                'message' => 'Bulk KPIs added successfully',
                'data' => $kpis
            ], 201);
        } catch (\Exception $e) {
            return response()->json([
                'status' => false,
                'message' => 'Failed to add bulk KPIs',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Update KPI
     */
     public function staffUpdateKPI(Request $request, $id)
    {
        try {
            $kpi = StaffKPI::findOrFail($id);

            $validator = Validator::make($request->all(), [
                'metric_name' => 'sometimes|string|max:255',
                'target' => 'sometimes|string',
                'current' => 'nullable|string',
                'score' => 'nullable|integer|min:0|max:100',
                'weightage' => 'sometimes|integer|min:0|max:100',
                // Actual/Achieved fields
                'actual_current' => 'nullable|string',
                'actual_score' => 'nullable|integer|min:0|max:100',
                'actual_weightage' => 'nullable|integer|min:0|max:100'
            ]);

            if ($validator->fails()) {
                return response()->json([
                    'status' => false,
                    'message' => 'Validation failed',
                    'errors' => $validator->errors()
                ], 422);
            }

            $kpi->update($request->only([
                'metric_name',
                'target',
                'current',
                'score',
                'weightage',
                'actual_current',
                'actual_score',
                'actual_weightage'
            ]) + ['updated_by' => auth()->id()]);

            return response()->json([
                'status' => true,
                'message' => 'KPI updated successfully',
                'data' => $kpi
            ], 200);
        } catch (\Exception $e) {
            return response()->json([
                'status' => false,
                'message' => 'Failed to update KPI',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Delete KPI
     */
    public function staffDeleteKPI($id)
    {
        try {
            $kpi = StaffKPI::findOrFail($id);
            $kpi->delete();

            return response()->json([
                'status' => true,
                'message' => 'KPI deleted successfully'
            ], 200);
        } catch (\Exception $e) {
            return response()->json([
                'status' => false,
                'message' => 'Failed to delete KPI',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Download staff document
     */
    public function downloadDocument($id)
    {
        try {
            $document = StaffDocument::findOrFail($id);

            if (!Storage::disk('public')->exists($document->document_path)) {
                return response()->json([
                    'status' => false,
                    'message' => 'File not found'
                ], 404);
            }

            $file = Storage::disk('public')->get($document->document_path);

            return response($file, 200)
                ->header('Content-Type', $document->mime_type)
                ->header('Content-Disposition', 'attachment; filename="' . $document->document_name . '"');
        } catch (\Exception $e) {
            return response()->json([
                'status' => false,
                'message' => 'Failed to download document',
                'error' => $e->getMessage()
            ], 500);
        }
    }
    //  public function staffCheckIn(Request $request)
    // {
    //     $staff = auth()->user();
    //     $today = Carbon::today()->toDateString();
    //     $now   = Carbon::now();

    //     // Validate IP and device info if needed
    //     $ipAddress = $request->ip();
    //     $deviceInfo = $request->header('User-Agent');

    //     // Check if already checked in today (without check-out)
    //     $existingCheckIn = StaffCheckInOut::where('staff_id', $staff->staff_id)
    //         ->where('date', $today)
    //         ->whereNull('check_out_time')
    //         ->first();

    //     if ($existingCheckIn) {
    //         return response()->json([
    //             'status' => 400,
    //             'message' => 'You have already checked in today without checking out'
    //         ], 400);
    //     }

    //     // Create check-in record in history table
    //     $checkInRecord = StaffCheckInOut::create([
    //         'branch_id' => $staff->branch_id,
    //         'staff_id' => $staff->staff_id,
    //         'date' => $today,
    //         'check_in_time' => $now,
    //         'check_in_type' => $request->check_in_type ?? 'manual',
    //         'check_in_notes' => $request->notes ?? null,
    //         'ip_address' => $ipAddress,
    //         'device_info' => $deviceInfo,
    //         'created_by' => $staff->staff_id,
    //     ]);

    //     // Update or create main attendance record
    //     $attendance = StaffAttendance::where('staff_id', $staff->staff_id)
    //         ->where('date', $today)
    //         ->first();

    //     if (!$attendance) {
    //         // First login of the day → INSERT
    //         StaffAttendance::create([
    //             'branch_id' => $staff->branch_id,
    //             'staff_id' => $staff->staff_id,
    //             'date' => $today,
    //             'attendance' => 'PRESENT',
    //             'login_at' => $now,
    //             'created_by' => $staff->staff_id,
    //         ]);
    //     } else {
    //         // Already exists → update login if empty
    //         if (!$attendance->login_at) {
    //             $attendance->update([
    //                 'login_at' => $now,
    //                 'updated_by' => $staff->staff_id
    //             ]);
    //         }
    //     }

    //     return response()->json([
    //         'status' => 200,
    //         'message' => 'Check-in successful',
    //     ], 200);
    // }

    // public function staffCheckOut(Request $request)
    // {
    //     $staff = auth()->user();
    //     $today = Carbon::today()->toDateString();
    //     $now   = Carbon::now();

    //     $ipAddress = $request->ip();
    //     $deviceInfo = $request->header('User-Agent');

    //     // Find today's check-in record without check-out
    //     $checkInRecord = StaffCheckInOut::where('staff_id', $staff->staff_id)
    //         ->where('date', $today)
    //         ->whereNull('check_out_time')
    //         ->first();

    //     if (!$checkInRecord) {
    //         return response()->json([
    //             'status' => 400,
    //             'message' => 'No active check-in found for today'
    //         ], 400);
    //     }

    //     // Update check-out in history table
    //     $checkInRecord->update([
    //         'check_out_time' => $now,
    //         'check_out_type' => $request->check_out_type ?? 'manual',
    //         'check_out_notes' => $request->notes ?? null,
    //         'ip_address' => $ipAddress,
    //         'device_info' => $deviceInfo,
    //         'updated_by' => $staff->staff_id,
    //     ]);

    //     // Update main attendance record
    //     $attendance = StaffAttendance::where('staff_id', $staff->staff_id)
    //         ->where('date', $today)
    //         ->first();

    //     if ($attendance && !$attendance->logout_at) {
    //         // Calculate total working hours
    //         $loginTime = Carbon::parse($attendance->login_at);
    //         $workingHours = $loginTime->diffInHours($now);

    //         $attendance->update([
    //             'logout_at' => $now,
    //             'working_hours' => $workingHours,
    //             'updated_by' => $staff->staff_id
    //         ]);
    //     }

    //     return response()->json([
    //         'status' => 200,
    //         'message' => 'Check-out successful',
    //     ], 200);
    // }

    public function staffCheckIn(Request $request)
    {
        $staff = auth()->user();
        $today = Carbon::today()->toDateString();
        $now   = Carbon::now();

        // Validate location data (frontend sends this)
        $request->validate([
            'latitude' => 'required|numeric|between:-90,90',
            'longitude' => 'required|numeric|between:-180,180',
            'accuracy' => 'nullable|numeric',
        ]);

        $ipAddress = $request->ip();
        $deviceInfo = $request->header('User-Agent');

        // Check if already checked in today
        $existingCheckIn = StaffCheckInOut::where('staff_id', $staff->staff_id)
            ->where('date', $today)
            ->whereNull('check_out_time')
            ->first();

        if ($existingCheckIn) {
            return response()->json([
                'status' => 400,
                'message' => 'You have already checked in today without checking out'
            ], 400);
        }

        // Optional: Check if user is within branch radius
        $branch = Branch::find($staff->branch_id);
        if ($branch && $branch->latitude && $branch->longitude) {
            $distance = $this->calculateDistance(
                $request->latitude,
                $request->longitude,
                $branch->latitude,
                $branch->longitude
            );

            // Allow check-in only if within 100 meters of branch
            if ($distance > 500) { // 100 meters
                return response()->json([
                    'status' => 400,
                    'message' => "You are too far from the branch ($distance meters away). Please move closer."
                ], 400);
            }
        }

        // Create check-in record with location
        $checkInRecord = StaffCheckInOut::create([
            'branch_id' => $staff->branch_id,
            'staff_id' => $staff->staff_id,
            'date' => $today,
            'check_in_time' => $now,
            'check_in_type' => $request->check_in_type ?? 'manual',
            'check_in_notes' => $request->notes ?? null,
            'ip_address' => $ipAddress,
            'device_info' => $deviceInfo,
            'check_in_latitude' => $request->latitude,
            'check_in_longitude' => $request->longitude,
            'check_in_accuracy' => $request->accuracy,
            'created_by' => $staff->staff_id,
        ]);

        // Update or create main attendance record
        $attendance = StaffAttendance::where('staff_id', $staff->staff_id)
            ->where('date', $today)
            ->first();

        if (!$attendance) {
            StaffAttendance::create([
                'branch_id' => $staff->branch_id,
                'staff_id' => $staff->staff_id,
                'date' => $today,
                'attendance' => 'PRESENT',
                'login_at' => $now,
                'login_latitude' => $request->latitude,
                'login_longitude' => $request->longitude,
                'created_by' => $staff->staff_id,
            ]);
        } else {
            if (!$attendance->login_at) {
                $attendance->update([
                    'login_at' => $now,
                    'login_latitude' => $request->latitude,
                    'login_longitude' => $request->longitude,
                    'updated_by' => $staff->staff_id
                ]);
            }
        }

        return response()->json([
            'status' => 200,
            'message' => 'Check-in successful',
            'data' => [
                'check_in_time' => $now,
                'location' => [
                    'latitude' => $request->latitude,
                    'longitude' => $request->longitude,
                ]
            ]
        ], 200);
    }

    public function staffCheckOut(Request $request)
    {
        $staff = auth()->user();
        $today = Carbon::today()->toDateString();
        $now   = Carbon::now();

        // Validate location data
        $request->validate([
            'latitude' => 'required|numeric|between:-90,90',
            'longitude' => 'required|numeric|between:-180,180',
            'accuracy' => 'nullable|numeric',
        ]);

        $ipAddress = $request->ip();
        $deviceInfo = $request->header('User-Agent');

        // Find today's check-in record
        $checkInRecord = StaffCheckInOut::where('staff_id', $staff->staff_id)
            ->where('date', $today)
            ->whereNull('check_out_time')
            ->first();

        if (!$checkInRecord) {
            return response()->json([
                'status' => 400,
                'message' => 'No active check-in found for today'
            ], 400);
        }

        // Optional: Check if user is within branch radius
        $branch = Branch::find($staff->branch_id);
        if ($branch && $branch->latitude && $branch->longitude) {
            $distance = $this->calculateDistance(
                $request->latitude,
                $request->longitude,
                $branch->latitude,
                $branch->longitude
            );

            if ($distance > 500) {
                return response()->json([
                    'status' => 400,
                    'message' => "You are too far from the branch ($distance meters away)."
                ], 400);
            }
        }

        // Update check-out with location
        $checkInRecord->update([
            'check_out_time' => $now,
            'check_out_type' => $request->check_out_type ?? 'manual',
            'check_out_notes' => $request->notes ?? null,
            'ip_address' => $ipAddress,
            'device_info' => $deviceInfo,
            'check_out_latitude' => $request->latitude,
            'check_out_longitude' => $request->longitude,
            'check_out_accuracy' => $request->accuracy,
            'updated_by' => $staff->staff_id,
        ]);

        // Update main attendance record
        $attendance = StaffAttendance::where('staff_id', $staff->staff_id)
            ->where('date', $today)
            ->first();

        if ($attendance && !$attendance->logout_at) {
            $loginTime = Carbon::parse($attendance->login_at);
            $workingHours = $loginTime->diffInHours($now);

            $attendance->update([
                'logout_at' => $now,
                'logout_latitude' => $request->latitude,
                'logout_longitude' => $request->longitude,
                'working_hours' => $workingHours,
                'updated_by' => $staff->staff_id
            ]);
        }

        return response()->json([
            'status' => 200,
            'message' => 'Check-out successful',
            'data' => [
                'check_out_time' => $now,
                'working_hours' => $attendance ? $attendance->working_hours : null,
            ]
        ], 200);
    }

    // Helper function to calculate distance in meters
    private function calculateDistance($lat1, $lon1, $lat2, $lon2)
    {
        $earthRadius = 6371000; // meters

        $dLat = deg2rad($lat2 - $lat1);
        $dLon = deg2rad($lon2 - $lon1);

        $a = sin($dLat / 2) * sin($dLat / 2) +
            cos(deg2rad($lat1)) * cos(deg2rad($lat2)) *
            sin($dLon / 2) * sin($dLon / 2);

        $c = 2 * atan2(sqrt($a), sqrt(1 - $a));

        return $earthRadius * $c;
    }

    // public function staffAttendanceStatus(Request $request)
    // {
    //     // Get authenticated user
    //     $user = auth()->user();

    //     // Check if user is authenticated
    //     if (!$user) {
    //         return response()->json([
    //             'status' => 401,
    //             'message' => 'Unauthenticated. Please login first.'
    //         ], 401);
    //     }

    //     // Get the staff_id from the user
    //     $staffId = $user->staff_id ?? $user->id;

    //     // If using staff relationship, check if it exists
    //     if (!$user->staff) {
    //         return response()->json([
    //             'status' => 404,
    //             'message' => 'Staff record not found for this user'
    //         ], 404);
    //     }

    //     $today = Carbon::today()->toDateString();

    //     // Check if there's an ACTIVE check-in without check-out (PRIORITY)
    //     $activeCheckIn = StaffCheckInOut::where('staff_id', $staffId)
    //         ->where('date', $today)
    //         ->whereNull('check_out_time')
    //         ->first();

    //     // If there's an active check-in, user is checked in
    //     if ($activeCheckIn) {
    //         return response()->json([
    //             'status' => 200,
    //             'data' => [
    //                 'is_checked_in' => true,
    //                 'check_in_time' => $activeCheckIn->check_in_time,
    //                 'check_out_time' => null,
    //                 'date' => $today,
    //                 'working_hours' => null,
    //                 'check_in_id' => $activeCheckIn->id,
    //             ]
    //         ], 200);
    //     }

    //     // Check if staff has completed attendance for today
    //     $attendance = StaffAttendance::where('staff_id', $staffId)
    //         ->where('date', $today)
    //         ->whereNotNull('logout_at')  // Must have logout
    //         ->first();

    //     // If attendance exists with logout, user is NOT checked in
    //     if ($attendance) {
    //         return response()->json([
    //             'status' => 200,
    //             'data' => [
    //                 'is_checked_in' => false,
    //                 'check_in_time' => $attendance->login_at,
    //                 'check_out_time' => $attendance->logout_at,
    //                 'date' => $today,
    //                 'working_hours' => $attendance->working_hours,
    //                 'attendance_id' => $attendance->id,
    //             ]
    //         ], 200);
    //     }

    //     // No attendance record for today - user hasn't checked in
    //     return response()->json([
    //         'status' => 200,
    //         'data' => [
    //             'is_checked_in' => false,
    //             'check_in_time' => null,
    //             'check_out_time' => null,
    //             'date' => $today,
    //             'working_hours' => null,
    //         ]
    //     ], 200);
    // }

    public function staffAttendanceStatus(Request $request)
    {
        // Get authenticated user
        $user = auth()->user();
 
        // Check if user is authenticated
        if (!$user) {
            return response()->json([
                'status' => 401,
                'message' => 'Unauthenticated. Please login first.'
            ], 401);
        }
 
        // Get the staff_id from the user
        $staffId = $user->staff_id ?? $user->id;
 
        // If using staff relationship, check if it exists
        if (!$user->staff) {
            return response()->json([
                'status' => 404,
                'message' => 'Staff record not found for this user'
            ], 404);
        }
 
        $today = Carbon::today()->toDateString();
 
        // Check if there's an ACTIVE check-in without check-out (PRIORITY)
        $activeCheckIn = StaffCheckInOut::where('staff_id', $staffId)
            ->where('date', $today)
            ->whereNull('check_out_time')
            ->first();
 
        // If there's an active check-in, user is checked in
        if ($activeCheckIn) {
            return response()->json([
                'status' => 200,
                'data' => [
                    'is_checked_in' => true,
                    'check_in_time' => $activeCheckIn->check_in_time,
                    'check_out_time' => null,
                    'date' => $today,
                    'working_hours' => null,
                    'check_in_id' => $activeCheckIn->id,
                ]
            ], 200);
        }
 
        // Check if staff has completed attendance for today
        $attendance = StaffAttendance::where('staff_id', $staffId)
            ->where('date', $today)
            ->whereNotNull('logout_at')  // Must have logout
            ->first();
 
        // If attendance exists with logout, user is NOT checked in
        if ($attendance) {
            return response()->json([
                'status' => 200,
                'data' => [
                    'is_checked_in' => false,
                    'check_in_time' => $attendance->login_at,
                    'check_out_time' => $attendance->logout_at,
                    'date' => $today,
                    'working_hours' => $attendance->working_hours,
                    'attendance_id' => $attendance->id,
                ]
            ], 200);
        }
 
 
        // Check if staff has at least one overdue task
        $disableTask = Task::where('assigned_staff_id', $staffId)
            ->whereDate('due_date', '<', $today)
            ->whereNotIn('status', [
                Task::STATUS_COMPLETED,
                Task::STATUS_VERIFIED,
            ])
            ->exists();
        // No attendance record for today - user hasn't checked in
        return response()->json([
            'status' => 200,
            'data' => [
                'is_checked_in' => false,
                'check_in_time' => null,
                'check_out_time' => null,
                'date' => $today,
                'disable_task' => $disableTask,
                'working_hours' => null,
            ]
        ], 200);
    }
    
    public function updateHrPolicy(Request $request)
    {
        $user = $request->user();

        // Validate input
        $request->validate([
            'hr_policy' => 'required|boolean'
        ]);

        // Update the staff record associated with the user
        $staff = Staff::where('id', $user->staff_id)->first();

        if (!$staff) {
            return response()->json([
                'status' => 404,
                'message' => 'Staff record not found'
            ], 404);
        }

        $staff->update([
            'hr_policy' => $request->hr_policy ? 1 : 0,
        ]);

        // Refresh the staff model
        $staff->refresh();

        // Also update the user's staff relationship cache if needed
        $user->load('staff');

        return response()->json([
            'status'  => 200,
            'message' => 'Staff hr policy confirmed.',
            'data'    => [
                'hr_policy' => (bool) $staff->hr_policy
            ]
        ], 200);
    }


}
