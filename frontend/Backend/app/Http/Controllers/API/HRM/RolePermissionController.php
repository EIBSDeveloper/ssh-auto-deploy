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
use App\Models\RolePermission;
use Nette\Schema\Elements\Structure;

class RolePermissionController extends Controller
{

    // public function listRole(Request $request)
    // {
    //     $query = RolePermission::with([
    //         'staffs:id,staff_name,staff_email,staff_pic,role_id'
    //     ]);

    //     // SEARCH
    //     if ($request->filled('search')) {
    //         $search = $request->search;
    //         $query->where(function ($q) use ($search) {
    //             $q->where('role_name', 'like', "%{$search}%")
    //                 ->orWhere('description', 'like', "%{$search}%")
    //                 ->orWhereHas('staffs', function ($s) use ($search) {
    //                     $s->where('staff_name', 'like', "%{$search}%");
    //                 });
    //         });
    //     }

    //     // PAGINATION
    //     $perPage = $request->per_page ?? 25;

    //     $roles = $query
    //         ->select('id', 'role_name', 'description', 'permission', 'status', 'created_by', 'updated_by', 'created_at', 'updated_at')
    //         ->latest()
    //         ->paginate();
    //         // ->get();
            

    //     // Transform data to include staff count and format permissions
    //     $roles->getCollection()->transform(function ($role) {
    //         // Parse permissions (if stored as JSON or comma-separated)
    //         $permissions = [];
    //         if ($role->permission) {
    //             // Check if permissions are stored as JSON
    //             if (is_string($role->permission) && $this->isJson($role->permission)) {
    //                 $permissions = json_decode($role->permission, true);
    //             }
    //             // If stored as comma-separated string
    //             elseif (is_string($role->permission)) {
    //                 $permissions = explode(',', $role->permission);
    //                 // Trim each permission
    //                 $permissions = array_map('trim', $permissions);
    //             }
    //             // If already an array
    //             elseif (is_array($role->permission)) {
    //                 $permissions = $role->permission;
    //             }
    //         }

    //         // Handle staffs collection safely
    //         $staffs = $role->staffs ?? collect();
    //         $users = [];

    //         if ($staffs && $staffs->count() > 0) {
    //             foreach ($staffs as $staff) {
    //                 if ($staff) {
    //                     $users[] = [
    //                         'id' => $staff->id,
    //                         'name' => $staff->staff_name ?? 'Unknown',
    //                         'email' => $staff->staff_email ?? '',
    //                         'avatar' => $staff->staff_pic ? asset('storage/' . $staff->staff_pic) : null,
    //                     ];
    //                 }
    //             }
    //         }

    //         return [
    //             'id' => $role->id,
    //             'role' => $role->role_name,
    //             'description' => $role->description,
    //             'users' => $users,
    //             'users_count' => count($users),
    //             'permissions' => $permissions,
    //             'status' => (bool) $role->status,
    //             'created_at' => $role->created_at,
    //             'updated_at' => $role->updated_at,
    //         ];
    //     });

    //     return response()->json([
    //         'status' => true,
    //         'message' => 'Roles list retrieved successfully',
    //         'data' => $roles
    //     ], 200);
    // }

    public function listRole(Request $request)
{
    $query = RolePermission::with([
        'staffs:id,staff_name,staff_email,staff_pic,role_id'
    ]);
 
    // SEARCH
    if ($request->filled('search')) {
        $search = $request->search;
        $query->where(function ($q) use ($search) {
            $q->where('role_name', 'like', "%{$search}%")
                ->orWhere('description', 'like', "%{$search}%")
                ->orWhereHas('staffs', function ($s) use ($search) {
                    $s->where('staff_name', 'like', "%{$search}%");
                });
        });
    }
 
    // PAGINATION - default 25 if not specified
    $perPage = $request->per_page ?? 9999;
 
    // Use paginate() instead of get() to maintain frontend compatibility
    $roles = $query
        ->select('id', 'role_name', 'description', 'permission', 'status', 'created_by', 'updated_by', 'created_at', 'updated_at')
        ->latest()
        ->paginate($perPage);
 
    // Transform data to include staff count and format permissions
    $roles->getCollection()->transform(function ($role) {
        // Parse permissions (if stored as JSON or comma-separated)
        $permissions = [];
        if ($role->permission) {
            // Check if permissions are stored as JSON
            if (is_string($role->permission) && $this->isJson($role->permission)) {
                $permissions = json_decode($role->permission, true);
            }
            // If stored as comma-separated string
            elseif (is_string($role->permission)) {
                $permissions = explode(',', $role->permission);
                // Trim each permission
                $permissions = array_map('trim', $permissions);
            }
            // If already an array
            elseif (is_array($role->permission)) {
                $permissions = $role->permission;
            }
        }
 
        // Handle staffs collection safely
        $staffs = $role->staffs ?? collect();
        $users = [];
 
        if ($staffs && $staffs->count() > 0) {
            foreach ($staffs as $staff) {
                if ($staff) {
                    $users[] = [
                        'id' => $staff->id,
                        'name' => $staff->staff_name ?? 'Unknown',
                        'email' => $staff->staff_email ?? '',
                        'avatar' => $staff->staff_pic ? asset('storage/' . $staff->staff_pic) : null,
                    ];
                }
            }
        }
 
        return [
            'id' => $role->id,
            'role' => $role->role_name,
            'description' => $role->description,
            'users' => $users,
            'users_count' => count($users),
            'permissions' => $permissions,
            'status' => (bool) $role->status,
            'created_at' => $role->created_at,
            'updated_at' => $role->updated_at,
        ];
    });
 
    return response()->json([
        'status' => true,
        'message' => 'Roles list retrieved successfully',
        'data' => $roles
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

    public function addRole(Request $request)
    {
        // Validate request
        $validator = Validator::make($request->all(), [
            'role' => 'required|string|min:3|max:255|unique:role_permissions,role_name',
            'description' => 'nullable|string|max:500',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'status' => false,
                'errors' => $validator->errors()
            ], 422);
        }

        // Create new role
        $role = RolePermission::create([
            'role_name' => $request->role,
            'description' => $request->description,
            'created_by' => auth()->id() ?? 0,
            'updated_by' => auth()->id() ?? 0,
        ]);

        return response()->json([
            'status' => true,
            'message' => 'Role created successfully',
            'data' => $role
        ], 201);
    }

    public function updateRolePermissions(Request $request, $id)
    {
        $role = RolePermission::find($id);

        if (!$role) {
            return response()->json([
                'status' => false,
                'message' => 'Role not found'
            ], 404);
        }

        $validator = Validator::make($request->all(), [
            'role' => 'sometimes|string|min:3|max:255|unique:role_permissions,role_name,' . $id,
            'permissions' => 'nullable|array',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'status' => false,
                'errors' => $validator->errors()
            ], 422);
        }
        $permission_version = ($role->permission_version ?? 0) + 1;
        // Convert permissions array to JSON
        $permissions         = $request->permissions ? json_encode($request->permissions) : null;
        $permission_version  = $permission_version;

        $role->update([
            'permission' => $permissions,
            'permission_version' => $permission_version,
            'updated_by' => auth()->id() ?? 1,
        ]);

        return response()->json([
            'status' => true,
            'message' => 'Role permissions updated successfully',
            'data' => $role
        ]);
    }

     public function roleList(Request $request)
    {
        $role = RolePermission::where('status', 0)->select('role_name as name','id')->get();

        if (!$role) {
            return response()->json([
                'status' => false,
                'message' => 'Role Not found'
            ], 401);
        }

        return response()->json([
            'status'  =>  200,
            'message' => 'Role List successful',
            'data'    =>  $role
        ], 200);
    }


    public function getUserPermissionsCheck(Request $request)
    {
        $user = auth()->user();
        $role = RolePermission::where('id', $user->role_id)->first();

        if (!$role) {
            return response()->json([
                'status' => false,
                'message' => 'Role not found'
            ], 404);
        }

        $currentVersion = (int) $request->query('version'); // from frontend

        //  If version matches → no update needed
        if ($currentVersion === (int) $role->permission_version) {
            return response()->json([
                'status' => true,
                'match' => true, //  IMPORTANT FLAG
            ]);
        }

        // Decode permissions
        $permissions = [];
        if ($role->permission) {
            if (is_string($role->permission) && $this->isJson($role->permission)) {
                $permissions = json_decode($role->permission, true);
            } elseif (is_string($role->permission)) {
                $permissions = array_map('trim', explode(',', $role->permission));
            } elseif (is_array($role->permission)) {
                $permissions = $role->permission;
            }
        }

        return response()->json([
            'status' => true,
            'match' => false, // mismatch
            'role_id' => $role->id,
            'role_name' => $role->role_name,
            'permissions' => $permissions,
            'permission_version' => $role->permission_version,
        ]);
    }





}
