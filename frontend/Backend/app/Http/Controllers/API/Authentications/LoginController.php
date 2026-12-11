<?php

namespace App\Http\Controllers\API\Authentications;

use App\Http\Controllers\Controller;
use Illuminate\Support\Facades\Validator;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Cookie;
use Carbon\Carbon;
use Illuminate\Support\Facades\DB;
use App\Models\User;
use App\Models\RolePermission;
use App\Models\GeneralSetting;
use App\Models\StaffAttendance;

class LoginController extends Controller
{
//   public function login(Request $request)
// {
//     $validator = Validator::make($request->all(), [
//         'user_name' => 'required|max:255',
//         'password' => 'required|min:4',
//     ]);

//     if ($validator->fails()) {
//         return response()->json([
//             'status' => false,
//             'message' => 'Validation Error',
//             'errors' => $validator->errors()
//         ], 422);
//     }

//     $user = User::with([
//         'staff:id,staff_name,staff_email,staff_pic,status,password,staff_mobile'
//     ])
//         ->whereRaw('BINARY name = ?', [$request->user_name])
//         ->where('branch_id', $request->branch_id)
//         ->first();

//     //  USER NOT FOUND
//     if (!$user) {
//         return response()->json([
//             'status' => false,
//             'message' => 'Invalid username'
//         ], 404);
//     }

//     //  STAFF CHECK
//     if (!$user->staff) {
//         return response()->json([
//             'status' => false,
//             'message' => 'Staff not linked'
//         ], 403);
//     }

//     if ($user->staff->status == 1) {
//         return response()->json([
//             'status' => false,
//             'message' => 'User inactive'
//         ], 403);
//     }

//     if ($user->staff->status == 2) {
//         return response()->json([
//             'status' => false,
//             'message' => 'User deactivated'
//         ], 403);
//     }

//     //  PASSWORD CHECK
//     if (!Hash::check($request->password, $user->password)) {
//         return response()->json([
//             'status' => false,
//             'message' => 'Invalid password'
//         ], 403);  // temp changeing code 401 to 403
//     }

//     //  CREATE TOKEN
//     $token = $user->createToken('auth_token')->plainTextToken;

//     // Get role permissions
//     $rolePermission = RolePermission::where('id', $user->role_id)->first();

//     // Decode permissions
//     $permissions = [];
//     if ($rolePermission && $rolePermission->permission) {
//         // Check if permissions are stored as JSON
//         $permissionData = $rolePermission->permission;

//         if (is_string($permissionData) && $this->isJson($permissionData)) {
//             // Decode JSON permissions
//             $decodedPermissions = json_decode($permissionData, true);

//             // Check if it's array format (permission strings like "dashboard.view")
//             if (is_array($decodedPermissions) && isset($decodedPermissions[0])) {
//                 $permissions = $decodedPermissions;
//             }
//             // Check if it's object format (menu permissions)
//             elseif (is_array($decodedPermissions)) {
//                 // Convert object format to array of strings
//                 $permissions = $this->convertPermissionsToArray($decodedPermissions);
//             }
//             else {
//                 $permissions = $decodedPermissions;
//             }
//         }
//         // If stored as comma-separated string
//         elseif (is_string($permissionData)) {
//             $permissions = explode(',', $permissionData);
//             $permissions = array_map('trim', $permissions);
//         }
//         // If already an array
//         elseif (is_array($permissionData)) {
//             $permissions = $this->convertPermissionsToArray($permissionData);
//         }
//     }

//     $generaSettings = GeneralSetting::first();

//     return response()->json([
//         'status' => true,
//         'message' => 'Login successful',
//         'data' => [
//             'user'        => $user,
//             'permissions' => [
//                     'role_id' => $rolePermission->id ?? null,
//                     'role_name' => $rolePermission->role_name ?? null,
//                     'permissions' => $permissions, // Array of permission strings
//                     'status' => $rolePermission->status ?? 0,
//                 ],
//             'settings' => $generaSettings,
//             'token'       => $token
//         ]
//     ], 200);
// }

public function login(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'user_name' => 'required|max:255',
            'password' => 'required|min:4',
        ]);
 
        if ($validator->fails()) {
            return response()->json([
                'status' => false,
                'message' => 'Validation Error',
                'errors' => $validator->errors()
            ], 422);
        }
 
        $user = User::with([
            'staff:id,staff_name,staff_email,staff_pic,status,password,staff_mobile,hr_policy'
        ])
            ->whereRaw('BINARY name = ?', [$request->user_name])
            ->where('branch_id', $request->branch_id)
            ->first();
 
        if (!$user) {
            return response()->json([
                'status' => false,
                'message' => 'Invalid username'
            ], 404);
        }
 
        if (!$user->staff) {
            return response()->json([
                'status' => false,
                'message' => 'Staff not linked'
            ], 403);
        }
 
        if ($user->staff->status == 1) {
            return response()->json([
                'status' => false,
                'message' => 'User inactive'
            ], 403);
        }
 
        if ($user->staff->status == 2) {
            return response()->json([
                'status' => false,
                'message' => 'User deactivated'
            ], 403);
        }
 
        if (!Hash::check($request->password, $user->password)) {
            return response()->json([
                'status' => false,
                'message' => 'Invalid password'
            ], 403);
        }
 
        $token = $user->createToken('auth_token')->plainTextToken;
 
        $rolePermission = RolePermission::where('id', $user->role_id)->first();
 
        $permissions = [];
        if ($rolePermission && $rolePermission->permission) {
            $permissionData = $rolePermission->permission;
 
            if (is_string($permissionData) && $this->isJson($permissionData)) {
                $decodedPermissions = json_decode($permissionData, true);
                if (is_array($decodedPermissions) && isset($decodedPermissions[0])) {
                    $permissions = $decodedPermissions;
                } elseif (is_array($decodedPermissions)) {
                    $permissions = $this->convertPermissionsToArray($decodedPermissions);
                } else {
                    $permissions = $decodedPermissions;
                }
            } elseif (is_string($permissionData)) {
                $permissions = explode(',', $permissionData);
                $permissions = array_map('trim', $permissions);
            } elseif (is_array($permissionData)) {
                $permissions = $this->convertPermissionsToArray($permissionData);
            }
        }
 
        $generaSettings = GeneralSetting::first();
 
        $today = Carbon::today()->toDateString();
        $attendance = StaffAttendance::where('staff_id', $user->staff->id)
            ->where('date', $today)
            ->whereNotNull('logout_at')
            ->first();
 
        $checkIn = $attendance ? 2 : 1;
 
        // ==========================================
        // FIX: Create a clean user response with hr_policy at user level
        // ==========================================
        $userData = [
            'id' => $user->id,
            'name' => $user->name,
            'email' => $user->email,
            'staff_id' => $user->staff_id,
            'branch_id' => $user->branch_id,
            'role_id' => $user->role_id,
            'hr_policy' => $user->staff->hr_policy ?? 0, // Add hr_policy at user level
            'staff' => [
                'id' => $user->staff->id,
                'staff_name' => $user->staff->staff_name,
                'staff_email' => $user->staff->staff_email,
                'staff_pic' => $user->staff->staff_pic,
                'staff_mobile' => $user->staff->staff_mobile,
                'status' => $user->staff->status,
                'hr_policy' => $user->staff->hr_policy ?? 0, // Keep it in staff too
            ]
        ];
 
        return response()->json([
            'status' => true,
            'message' => 'Login successful',
            'data' => [
                'user' => $userData,
                'permissions' => [
                    'role_id' => $rolePermission->id ?? null,
                    'role_name' => $rolePermission->role_name ?? null,
                    'permissions' => $permissions,
                    'status' => $rolePermission->status ?? 0,
                ],
                'settings' => $generaSettings,
                'check_in' => $checkIn,
                'token' => $token
            ]
        ], 200);
    }
    

   // Helper function to check if string is JSON
    private function isJson($string)
    {
        if (!is_string($string)) {
            return false;
        }
        json_decode($string);
        return json_last_error() === JSON_ERROR_NONE;
    }

    // Convert object format permissions to array of strings
    private function convertPermissionsToArray($permissionsObject)
    {
        $permissionsArray = [];

        foreach ($permissionsObject as $menu => $actions) {
            if (is_array($actions)) {
                foreach ($actions as $action) {
                    $permissionsArray[] = $menu . '.' . $action;
                }
            }
        }

        return $permissionsArray;
    }

    // In UserController or ProfileController

    public function logout(Request $request)
    {
        $student = auth()->user();

        // revoke token
        $request->user()->currentAccessToken()->delete();

        return response()->json([
            'status' => 200,
            'message' => 'Logout successful'
        ], 200);
    }


}
