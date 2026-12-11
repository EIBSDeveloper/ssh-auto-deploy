<?php

namespace App\Http\Controllers;

use App\Models\Setting;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;

class SettingController extends Controller
{
    /**
     * Retrieve settings as key-value pairs.
     * Sanitizes output so sensitive system credentials (passwords, tokens, mail credentials) are never exposed.
     */
    public function index(Request $request)
    {
        $all = collect(Setting::allMap());

        // Safe public branding & contact fields for login page, invoices, and guest portals
        $publicKeys = [
            'businessName', 'phone', 'alternatePhone', 'email', 'website',
            'address', 'addressLine2', 'addressLine3', 'landmark', 'city', 'state', 'pincode',
            'logo', 'favicon', 'facebook', 'instagram', 'twitter', 'linkedin', 'youtube', 'github',
        ];

        // If authenticated via Sanctum, allow additional commercial & banking fields for General Settings admin
        if ($request->user('sanctum')) {
            $adminKeys = array_merge($publicKeys, [
                'gst', 'pan', 'bankName', 'branchName', 'accountHolder', 'accountNumber', 'ifsc',
            ]);
            $settings = $all->only($adminKeys);
        } else {
            $settings = $all->only($publicKeys);
        }

        return response()->json([
            'success' => true,
            'data' => $settings,
        ]);
    }

    /**
     * Bulk update settings.
     */
    public function update(Request $request)
    {
        // Define settings fields that we allow to save
        $allowedKeys = [
            'businessName', 'phone', 'alternatePhone', 'email', 'website',
            'address', 'addressLine2', 'addressLine3', 'landmark', 'city', 'state', 'pincode',
            'gst', 'pan',
            'bankName', 'branchName', 'accountHolder', 'accountNumber', 'ifsc',
            'facebook', 'instagram', 'twitter', 'linkedin', 'youtube', 'github'
        ];

        // Bulk save text settings
        foreach ($allowedKeys as $key) {
            if ($request->has($key)) {
                Setting::set($key, $request->input($key));
            }
        }

        // Handle logo file upload
        if ($request->hasFile('logo')) {
            // Delete old logo if exists
            $oldLogo = Setting::get('logo');
            if ($oldLogo) {
                $oldPath = str_replace('/storage/', '', $oldLogo);
                Storage::disk('public')->delete($oldPath);
            }

            $path = $request->file('logo')->store('settings', 'public');
            Setting::set('logo', '/storage/' . $path);
        } elseif ($request->input('logo_removed') === 'true') {
            $oldLogo = Setting::get('logo');
            if ($oldLogo) {
                $oldPath = str_replace('/storage/', '', $oldLogo);
                Storage::disk('public')->delete($oldPath);
            }
            Setting::set('logo', null);
        }

        // Handle favicon file upload
        if ($request->hasFile('favicon')) {
            // Delete old favicon if exists
            $oldFavicon = Setting::get('favicon');
            if ($oldFavicon) {
                $oldPath = str_replace('/storage/', '', $oldFavicon);
                Storage::disk('public')->delete($oldPath);
            }

            $path = $request->file('favicon')->store('settings', 'public');
            Setting::set('favicon', '/storage/' . $path);
        } elseif ($request->input('favicon_removed') === 'true') {
            $oldFavicon = Setting::get('favicon');
            if ($oldFavicon) {
                $oldPath = str_replace('/storage/', '', $oldFavicon);
                Storage::disk('public')->delete($oldPath);
            }
            Setting::set('favicon', null);
        }

        return response()->json([
            'success' => true,
            'message' => 'Settings updated successfully',
            'data' => Setting::all()->pluck('value', 'key')
        ]);
    }
}
