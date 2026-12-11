<?php

namespace App\Http\Controllers\API\settings;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use App\Models\GeneralSetting;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Storage;

class GeneralSettingsController extends Controller
{
    public function show()
    {
        $settings = GeneralSetting::first();

        return response()->json([
            'title' => $settings->title ?? '',
            'website_url' => $settings->website_url ?? '',
            'mobile' => $settings->mobile ?? '',
            'email' => $settings->email ?? '',
            'address' => $settings->address ?? '',
            'emi_interest' => $settings->emi_interest ?? '',
            'gst_no' => $settings->gst_no ?? '',
            'pan' => $settings->pan ?? '',
            'bank_name' => $settings->bank_name ?? '',
            'bank_branch' => $settings->bank_branch ?? '',
            'acc_number' => $settings->acc_number ?? '',
            'ifc_code' => $settings->ifc_code ?? '',
            'acc_holder_name' => $settings->acc_holder_name ?? '',
            'logo' => $settings->logo ?? null,
            'favicon' => $settings->favicon ?? null,
            'terms_conditions' => $settings->terms_conditions ?? '',
            'hr_policy' => $settings->hr_policy ?? ''
        ]);
    }

    public function update(Request $req)
    {
        // Validation rules including new fields
        $req->validate([
            'title' => 'required|string|max:255',
            'website_url' => 'required|url',
            'mobile' => 'required|digits:10',
            'email' => 'required|email',
            'address' => 'required|string',
            'logo' => 'nullable|image|mimes:jpg,png,jpeg|max:2048',
            'favicon' => 'nullable|image|mimes:jpg,png,jpeg|max:1024',
            'date_format' => 'nullable|string',
            'gst_no' => 'required|string|regex:/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/',
            'pan' => 'required|string|regex:/^[A-Z]{5}[0-9]{4}[A-Z]{1}$/',
            'bank_name' => 'required|string|max:255',
            'bank_branch' => 'required|string|max:255',
            'acc_holder_name' => 'required|string|max:255',
            'acc_number' => 'required|string|regex:/^[0-9]{9,18}$/',
            'ifc_code' => 'required|string|regex:/^[A-Z]{4}0[A-Z0-9]{6}$/',
            'terms_conditions' => 'nullable|string',
            'hr_policy' => 'nullable|string',
        ]);

        // Try to find existing record
        $settings = GeneralSetting::first();

        // If no record exists, create a new one
        if (!$settings) {
            $settings = new GeneralSetting();
        }

        // LOGO UPLOAD
        if ($req->hasFile('logo')) {
            if ($settings->logo) {
                Storage::disk('public')->delete($settings->logo);
            }
            $path = $req->file('logo')->store('logo', 'public');
            $settings->logo = $path;
        }

        // FAVICON UPLOAD
        if ($req->hasFile('favicon')) {
            if ($settings->favicon) {
                Storage::disk('public')->delete($settings->favicon);
            }
            $path = $req->file('favicon')->store('favicon', 'public');
            $settings->favicon = $path;
        }

        // UPDATE ALL FIELDS
        $settings->title = $req->title;
        $settings->website_url = $req->website_url;
        $settings->mobile = $req->mobile;
        $settings->email = $req->email;
        $settings->address = $req->address;
        $settings->gst_no = $req->gst_no;
        $settings->pan = $req->pan;
        $settings->bank_name = $req->bank_name;
        $settings->bank_branch = $req->bank_branch;
        $settings->acc_holder_name = $req->acc_holder_name;
        $settings->acc_number = $req->acc_number;
        $settings->ifc_code = $req->ifc_code;

        // New fields - Terms & Conditions and HR Policy
        $settings->terms_conditions = $req->terms_conditions ?? '';
        $settings->hr_policy = $req->hr_policy ?? '';

        // Optional fields
        if ($req->has('date_format')) {
            $settings->date_format = $req->date_format;
        }

        if ($req->has('emi_interest')) {
            $settings->emi_interest = $req->emi_interest;
        }

        $settings->save();

        // Clear cache after update
        Cache::forget('general_settings');

        // Return full URLs for images
        $response = $settings->toArray();
        $response['logo'] = $settings->logo ? asset('storage/' . $settings->logo) : null;
        $response['favicon'] = $settings->favicon ? asset('storage/' . $settings->favicon) : null;

        return response()->json([
            'status' => true,
            'message' => 'Settings updated successfully',
            'data' => $response
        ]);
    }
     public function showMobile()
    {
        $settings = GeneralSetting::first();


        return response()->json([
            'status' => 200,
            'message' => 'Login successful',

            'terms_conditions' => $settings->terms_conditions ?? '',
            'hr_policy' => $settings->hr_policy ?? ''

        ], 200);
    }
}

// ALTER TABLE general_setting
// ADD COLUMN terms_conditions LONGTEXT NULL AFTER ifc_code,
// ADD COLUMN hr_policy LONGTEXT NULL AFTER terms_conditions;
