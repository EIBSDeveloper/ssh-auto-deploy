<?php

namespace App\Http\Controllers;

use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\Rule;
use Spatie\Permission\Models\Role;

class UserController extends Controller
{
    public function index(Request $request)
    {
        $query = User::with('roles');

        if ($request->has('search')) {
            $search = $request->query('search');
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                  ->orWhere('email', 'like', "%{$search}%")
                  ->orWhere('mobile', 'like', "%{$search}%");
            });
        }

        $users = $query->get()->map(function ($user) {
            return [
                'id' => $user->id,
                'name' => $user->name,
                'mobile' => $user->mobile,
                'email' => $user->email,
                'active' => (bool)$user->active,
                'role' => $user->roles->first()->name ?? null,
            ];
        });

        return response()->json([
            'success' => true,
            'data' => $users,
        ]);
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'email' => 'required|string|email|max:255|unique:users',
            'mobile' => 'nullable|string|max:20',
            'role' => 'required|string|exists:roles,name',
            'active' => 'boolean',
            'password' => 'nullable|string|min:6'
        ]);

        $user = User::create([
            'name' => $validated['name'],
            'email' => $validated['email'],
            'mobile' => $validated['mobile'] ?? null,
            'active' => $validated['active'] ?? true,
            'password' => Hash::make($validated['password'] ?? 'password'), // Default password if none provided
        ]);

        $user->assignRole($validated['role']);

        return response()->json([
            'success' => true,
            'data' => [
                'id' => $user->id,
                'name' => $user->name,
                'mobile' => $user->mobile,
                'email' => $user->email,
                'active' => (bool)$user->active,
                'role' => $user->roles->first()->name ?? null,
            ],
        ], 201);
    }

    public function update(Request $request, User $user)
    {
        if ($user->email === 'admin@shas.com') {
            return response()->json([
                'success' => false,
                'message' => 'Super Admin cannot be modified.'
            ], 403);
        }

        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'email' => ['required', 'string', 'email', 'max:255', Rule::unique('users')->ignore($user->id)],
            'mobile' => 'nullable|string|max:20',
            'role' => 'required|string|exists:roles,name',
            'active' => 'boolean',
            'password' => 'nullable|string|min:6',
        ]);

        $updateData = [
            'name' => $validated['name'],
            'email' => $validated['email'],
            'mobile' => $validated['mobile'] ?? null,
            'active' => $validated['active'] ?? true,
        ];

        if ($request->filled('password')) {
            $updateData['password'] = Hash::make($request->input('password'));
        }

        $user->update($updateData);

        $user->syncRoles([$validated['role']]);

        return response()->json([
            'success' => true,
            'data' => [
                'id' => $user->id,
                'name' => $user->name,
                'mobile' => $user->mobile,
                'email' => $user->email,
                'active' => (bool)$user->active,
                'role' => $user->roles->first()->name ?? null,
            ],
        ]);
    }

    public function updateStatus(Request $request, User $user)
    {
        if ($user->email === 'admin@shas.com') {
            return response()->json([
                'success' => false,
                'message' => 'Super Admin status cannot be toggled.'
            ], 403);
        }

        $validated = $request->validate([
            'active' => 'required|boolean',
        ]);

        $user->update(['active' => $validated['active']]);

        return response()->json([
            'success' => true,
            'data' => [
                'id' => $user->id,
                'active' => (bool)$user->active,
            ]
        ]);
    }

    public function destroy(User $user)
    {
        if ($user->email === 'admin@shas.com') {
            return response()->json([
                'success' => false,
                'message' => 'Super Admin cannot be deleted.'
            ], 403);
        }

        $user->delete();

        return response()->json([
            'success' => true,
            'message' => 'User deleted successfully',
        ]);
    }
}
