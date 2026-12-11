<?php

namespace App\Http\Controllers;

use App\Models\Setting;
use App\Services\IndiaPostService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Crypt;

class IndiaPostController extends Controller
{
    protected IndiaPostService $indiaPost;

    public function __construct(IndiaPostService $indiaPost)
    {
        $this->indiaPost = $indiaPost;
    }

    /**
     * Get India Post configuration settings.
     */
    public function getSettings()
    {
        $config = $this->indiaPost->getConfig();
        $tokenStatus = $this->indiaPost->getTokenStatus();

        return response()->json([
            'success' => true,
            'data' => [
                'customer_id' => $config['customer_id'],
                'username' => $config['username'],
                'has_password' => !empty($config['password']),
                'contract_no' => $config['contract_no'],
                'facility_id' => $config['facility_id'],
                'booking_office_pin' => $config['booking_office_pin'],
                'pickup_office_id' => $config['pickup_office_id'],
                'barcode_prefix' => $config['barcode_prefix'],
                'bp_label_service_type' => $config['bp_label_service_type'],
                'sandbox_mode' => $config['sandbox_mode'],
                'api_url' => $config['api_url'],
                'is_configured' => $this->indiaPost->isConfigured(),
                'has_access_token' => $tokenStatus['has_token'],
                'token_expires_at' => $tokenStatus['access_expires_at'],
                'has_refresh_token' => $tokenStatus['has_refresh_token'],
            ],
        ]);
    }

    /**
     * Save India Post credentials and configuration.
     */
    public function saveSettings(Request $request)
    {
        $validated = $request->validate([
            'customer_id' => 'required|digits:10',
            'username' => 'nullable|string|max:100',
            'password' => 'nullable|string',
            'contract_no' => 'required|digits:8',
            'facility_id' => 'required|string|max:100',
            'booking_office_pin' => 'required|digits:6',
            'pickup_office_id' => 'required|digits:8',
            'barcode_prefix' => 'required|alpha|size:2',
            'bp_label_service_type' => 'nullable|string|max:50',
        ]);

        Setting::set('indiapost_customer_id', $validated['customer_id']);
        Setting::set('indiapost_username', $validated['username'] ?? $validated['customer_id']);

        if (!empty($validated['password']) && $validated['password'] !== '••••••••••••') {
            Setting::set('indiapost_password', Crypt::encryptString($validated['password']));
        }

        if (isset($validated['contract_no'])) {
            Setting::set('indiapost_contract_no', $validated['contract_no']);
        }

        if (isset($validated['facility_id'])) {
            Setting::set('indiapost_facility_id', $validated['facility_id']);
        }
        Setting::set('indiapost_booking_office_pin', $validated['booking_office_pin']);

        Setting::set('indiapost_pickup_office_id', $validated['pickup_office_id']);
        Setting::set('indiapost_barcode_prefix', strtoupper($validated['barcode_prefix']));
        Setting::set('indiapost_bp_label_service_type', $validated['bp_label_service_type'] ?? 'Business Parcel');

        Setting::set('indiapost_sandbox_mode', '0');
        Setting::set('indiapost_api_url', 'https://app.indiapost.gov.in/beextcustomer');

        $this->indiaPost->clearTokenCache();

        return response()->json([
            'success' => true,
            'message' => 'India Post settings updated successfully!',
        ]);
    }

    /**
     * Test connection to India Post API / Sandbox.
     */
    public function testConnection(Request $request)
    {
        $customerId = $request->input('username') ?: $request->input('customer_id') ?: Setting::get('indiapost_username', Setting::get('indiapost_customer_id', ''));
        $password = $request->input('password');

        if (empty($password) || $password === '••••••••••••') {
            $password = $this->indiaPost->getConfig()['password'];
        }

        $res = $this->indiaPost->testCredentials($customerId, $password);

        if ($res['success']) {
            if ($request->filled('username')) {
                Setting::set('indiapost_username', trim((string) $request->input('username')));
            }
            if ($request->filled('customer_id')) {
                Setting::set('indiapost_customer_id', trim((string) $request->input('customer_id')));
            }
            Setting::set('indiapost_password', Crypt::encryptString($password));
        }

        return response()->json($res, $res['success'] ? 200 : 400);
    }
}
