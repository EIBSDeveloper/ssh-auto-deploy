<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use App\Models\Role;
use Spatie\Permission\Models\Permission;
use Illuminate\Validation\Rule;

class RoleController extends Controller
{
    // These match the frontend modules
    const MODULES = ["Dashboard", "Inventory", "Orders & Billing", "Shipments", "Customers", "User Management", "Settings"];
    const ACTIONS = ["View", "Add", "Edit", "Delete"];

    public function index()
    {
        $roles = Role::with('permissions')->get();

        $formattedRoles = $roles->map(function ($role) {
            return [
                'id' => $role->id,
                'name' => $role->name,
                'description' => $role->description ?? '', // Ensure migration has description or just mock it if not
                'permissions' => $this->formatPermissionsForFrontend($role->permissions),
            ];
        });

        return response()->json([
            'success' => true,
            'data' => $formattedRoles,
        ]);
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'name' => 'required|string|unique:roles,name',
            'description' => 'nullable|string',
            'permissions' => 'required|array',
        ]);

        $role = Role::create([
            'name' => $validated['name'],
            'description' => $validated['description'] ?? '', 
            'guard_name' => 'sanctum'
        ]);

        $permissionsToSync = $this->getPermissionNamesFromFrontendArray($validated['permissions']);
        $this->ensurePermissionsExist($permissionsToSync);
        
        $role->syncPermissions($permissionsToSync);

        return response()->json([
            'success' => true,
            'data' => [
                'id' => $role->id,
                'name' => $role->name,
                'description' => $validated['description'] ?? '',
                'permissions' => $this->formatPermissionsForFrontend($role->permissions),
            ]
        ], 201);
    }

    public function update(Request $request, Role $role)
    {
        $validated = $request->validate([
            'name' => ['sometimes', 'required', 'string', Rule::unique('roles')->ignore($role->id)],
            'description' => 'nullable|string',
            'permissions' => 'required|array',
        ]);

        if (isset($validated['name'])) {
            $role->name = $validated['name'];
        }
        if (isset($validated['description'])) {
            $role->description = $validated['description'];
        }
        $role->save();
        
        $permissionsToSync = $this->getPermissionNamesFromFrontendArray($validated['permissions']);
        $this->ensurePermissionsExist($permissionsToSync);

        $role->syncPermissions($permissionsToSync);

        return response()->json([
            'success' => true,
            'data' => [
                'id' => $role->id,
                'name' => $role->name,
                'description' => $validated['description'] ?? '',
                'permissions' => $this->formatPermissionsForFrontend($role->fresh()->permissions),
            ]
        ]);
    }

    private function ensurePermissionsExist(array $permissions)
    {
        foreach ($permissions as $permissionName) {
            Permission::firstOrCreate(['name' => $permissionName, 'guard_name' => 'sanctum']);
        }
    }

    private function getPermissionNamesFromFrontendArray(array $frontendPermissions)
    {
        $permissions = [];
        foreach (self::MODULES as $module) {
            if (isset($frontendPermissions[$module])) {
                foreach (self::ACTIONS as $action) {
                    if (isset($frontendPermissions[$module][$action]) && $frontendPermissions[$module][$action] === true) {
                        $permissions[] = "{$module}:{$action}";
                    }
                }
            }
        }
        return $permissions;
    }

    private function formatPermissionsForFrontend($rolePermissions)
    {
        $permissionNames = $rolePermissions->pluck('name')->toArray();
        $formatted = [];

        foreach (self::MODULES as $module) {
            $formatted[$module] = [];
            foreach (self::ACTIONS as $action) {
                $formatted[$module][$action] = in_array("{$module}:{$action}", $permissionNames);
            }
        }

        return $formatted;
    }
}
