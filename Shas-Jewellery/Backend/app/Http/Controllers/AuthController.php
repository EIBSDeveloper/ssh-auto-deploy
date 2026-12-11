<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Storage;
use App\Models\User;

class AuthController extends Controller
{
    public function login(Request $request)
    {
        $request->validate([
            'username' => 'required',
            'password' => 'required',
        ]);

        // Support login by email or name (username)
        $loginField = filter_var($request->username, FILTER_VALIDATE_EMAIL) ? 'email' : 'name';
        
        $credentials = [
            $loginField => $request->username,
            'password' => $request->password,
        ];

        if (Auth::attempt($credentials)) {
            $user = Auth::user();
            $token = $user->createToken('auth_token')->plainTextToken;
            $role = $user->roles->first();

            return response()->json([
                'success' => true,
                'message' => 'Login successful',
                'user' => [
                    'id' => $user->id,
                    'name' => $user->name,
                    'email' => $user->email,
                    'mobile' => $user->mobile,
                    'profile_picture' => $user->profile_picture,
                    'role' => $role ? $role->name : ($user->email === 'admin@shas.com' ? 'Super Admin' : null),
                    'permissions' => $user->getFormattedPermissions(),
                ],
                'token' => $token,
            ], 200);
        }

        return response()->json([
            'success' => false,
            'message' => 'Invalid credentials'
        ], 401);
    }

    public function updateProfile(Request $request)
    {
        $user = $request->user();

        $validated = $request->validate([
            'username' => 'nullable|string|max:255',
            'password' => 'nullable|string|min:6',
            'profile_picture' => 'nullable|file|mimes:jpeg,png,jpg,gif,webp,bmp,avif,svg|max:10240',
            'remove_profile_picture' => 'nullable|boolean',
        ]);

        if (!empty($validated['username'])) {
            $user->name = trim($validated['username']);
        }

        if (!empty($validated['password'])) {
            $user->password = Hash::make($validated['password']);
        }

        $oldRelativePath = $user->profile_picture && str_starts_with($user->profile_picture, '/storage/')
            ? substr($user->profile_picture, strlen('/storage/'))
            : null;

        if ($request->hasFile('profile_picture')) {
            if ($oldRelativePath && Storage::disk('public')->exists($oldRelativePath)) {
                Storage::disk('public')->delete($oldRelativePath);
            }
            $path = $request->file('profile_picture')->store('profiles', 'public');
            $user->profile_picture = '/storage/' . $path;
        } elseif (!empty($validated['remove_profile_picture'])) {
            if ($oldRelativePath && Storage::disk('public')->exists($oldRelativePath)) {
                Storage::disk('public')->delete($oldRelativePath);
            }
            $user->profile_picture = null;
        }

        $user->save();
        $role = $user->roles->first();

        return response()->json([
            'success' => true,
            'message' => 'Profile updated successfully',
            'user' => [
                'id' => $user->id,
                'name' => $user->name,
                'email' => $user->email,
                'mobile' => $user->mobile,
                'profile_picture' => $user->profile_picture,
                'role' => $role ? $role->name : ($user->email === 'admin@shas.com' ? 'Super Admin' : null),
                'permissions' => $user->getFormattedPermissions(),
            ],
        ]);
    }

    public function logout(Request $request)
    {
        $request->user()->currentAccessToken()->delete();

        return response()->json([
            'success' => true,
            'message' => 'Logged out successfully'
        ]);
    }
}
