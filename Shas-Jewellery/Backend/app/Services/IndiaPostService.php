<?php

namespace App\Services;

use App\Models\Setting;
use App\Models\IndiaPostToken;
use App\Models\IndiaPostBooking;
use App\Models\IndiaPostBarcode;
use App\Models\Shipment;
use Illuminate\Http\Client\Response;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\Crypt;
use RuntimeException;

class IndiaPostService
{
    private const DEFAULT_URL = 'https://app.indiapost.gov.in/beextcustomer';
    private const TRACKING_URL = 'https://www.indiapost.gov.in/_layouts/15/dop.portal.tracking/trackconsignment.aspx';

    public function getConfig(): array
    {
        return [
            'customer_id' => trim((string) Setting::get('indiapost_customer_id', '')),
            'username' => trim((string) Setting::get('indiapost_username', '')),
            'password' => $this->decryptSetting((string) Setting::get('indiapost_password', '')),
            'contract_no' => trim((string) Setting::get('indiapost_contract_no', '')),
            'facility_id' => trim((string) Setting::get('indiapost_facility_id', 'Madurai Palace SO')),
            'booking_office_pin' => trim((string) Setting::get('indiapost_booking_office_pin', '625001')),
            'pickup_office_id' => trim((string) Setting::get('indiapost_pickup_office_id', '')),
            'barcode_prefix' => strtoupper(trim((string) Setting::get('indiapost_barcode_prefix', 'CT'))),
            'bp_label_service_type' => trim((string) Setting::get('indiapost_bp_label_service_type', 'Business Parcel')),
            'sandbox_mode' => false,
            'api_url' => trim((string) Setting::get('indiapost_api_url', self::DEFAULT_URL)) ?: self::DEFAULT_URL,
        ];
    }

    public function isConfigured(): bool
    {
        $c = $this->getConfig();
        return preg_match('/^\d{10}$/', $c['customer_id']) === 1 && $c['password'] !== ''
            && preg_match('/^\d{8}$/', $c['contract_no']) === 1
            && preg_match('/^\d{8}$/', $c['pickup_office_id']) === 1
            && preg_match('/^\d{6}$/', $c['booking_office_pin']) === 1;
    }

    private function accountKey(array $config): string
    {
        return hash('sha256', $config['api_url'] . '|' . ($config['username'] ?: $config['customer_id']));
    }

    private function decryptSetting(string $value): string
    {
        if ($value === '') {
            return '';
        }
        try {
            return Crypt::decryptString($value);
        } catch (\Throwable) {
            return $value;
        }
    }

    public function clearTokenCache(): void
    {
        $config = $this->getConfig();
        Cache::forget('indiapost_access_' . $this->accountKey($config));
        IndiaPostToken::where('account_key', $this->accountKey($config))->delete();
    }

    public function getTokenStatus(): array
    {
        $config = $this->getConfig();
        $token = IndiaPostToken::where('account_key', $this->accountKey($config))->first();
        return [
            'has_token' => (bool) ($token?->access_token),
            'access_expires_at' => $token?->access_expires_at?->toIso8601String(),
            'has_refresh_token' => (bool) ($token?->refresh_token),
        ];
    }

    /**
     * Retrieve or refresh India Post Bearer token.
     */
    public function getToken(bool $forceLogin = false): string
    {
        $config = $this->getConfig();
        if (!$this->isConfigured()) {
            throw new RuntimeException('India Post credentials, contract number, and 8-digit pickup office ID must be configured.');
        }

        $key = $this->accountKey($config);
        $cachedAccess = Cache::get('indiapost_access_' . $key);
        if (!$forceLogin && is_string($cachedAccess) && $cachedAccess !== '') {
            return $cachedAccess;
        }

        $stored = IndiaPostToken::where('account_key', $key)->first();
        if (!$forceLogin && $stored && $stored->access_expires_at?->isAfter(now()->addSeconds(30))) {
            Cache::put('indiapost_access_' . $key, $stored->access_token, $stored->access_expires_at);
            return $stored->access_token;
        }

        // Try refresh token if available
        if (!$forceLogin && $stored && $stored->refresh_token
            && (!$stored->refresh_expires_at || $stored->refresh_expires_at->isFuture())) {
            try {
                $response = Http::acceptJson()
                    ->withHeaders(['User-Agent' => 'PostmanRuntime/7.39.0'])
                    ->withToken($stored->refresh_token)
                    ->timeout(20)
                    ->post($config['api_url'] . '/v1/access/TokenWithRtoken');

                if ($response->successful() && $response->json('data.access_token')) {
                    return $this->storeTokens($response->json('data', []), $key, $stored);
                }
            } catch (\Throwable $e) {
                Log::warning('India Post token refresh failed, falling back to login: ' . $e->getMessage());
            }
        }

        // Standard login
        $response = Http::acceptJson()
            ->asJson()
            ->withHeaders(['User-Agent' => 'PostmanRuntime/7.39.0'])
            ->timeout(25)
            ->post($config['api_url'] . '/v1/access/login', [
                'username' => $config['username'] ?: $config['customer_id'],
                'password' => $config['password'],
            ]);

        if (!$response->successful() || ($response->json('success') === false)) {
            throw new RuntimeException($this->authenticationErrorMessage($response));
        }

        return $this->storeTokens($response->json('data', []), $key, $stored);
    }

    private function storeTokens(array $tokens, string $key, ?IndiaPostToken $existing = null): string
    {
        $access = (string) ($tokens['access_token'] ?? '');
        if ($access === '') {
            throw new RuntimeException('India Post did not return an access token.');
        }

        $expiresIn = max(60, (int) ($tokens['expires_in'] ?? 900));
        $refreshExpiresIn = max(0, (int) ($tokens['refresh_expires_in'] ?? 0));

        IndiaPostToken::updateOrCreate(['account_key' => $key], [
            'access_token' => $access,
            'refresh_token' => (string) ($tokens['refresh_token'] ?? $existing?->refresh_token ?? ''),
            'id_token' => (string) ($tokens['id_token'] ?? $existing?->id_token ?? ''),
            'access_expires_at' => now()->addSeconds($expiresIn),
            'refresh_expires_at' => $refreshExpiresIn > 0
                ? now()->addSeconds($refreshExpiresIn)
                : $existing?->refresh_expires_at,
        ]);

        Cache::put('indiapost_access_' . $key, $access, now()->addSeconds(max(30, $expiresIn - 30)));
        return $access;
    }

    private function post(string $path, array $payload): Response
    {
        $config = $this->getConfig();
        $send = fn (string $token) => Http::acceptJson()
            ->asJson()
            ->withHeaders(['User-Agent' => 'PostmanRuntime/7.39.0'])
            ->withToken($token)
            ->timeout(35)
            ->post($config['api_url'] . $path, $payload);

        $response = $send($this->getToken());
        if ($response->status() === 401) {
            Cache::forget('indiapost_access_' . $this->accountKey($config));
            $response = $send($this->getToken(true));
        }
        return $response;
    }

    private function get(string $path, array $query = []): Response
    {
        $config = $this->getConfig();
        $send = fn (string $token) => Http::acceptJson()
            ->withHeaders(['User-Agent' => 'PostmanRuntime/7.39.0'])
            ->withToken($token)
            ->timeout(25)
            ->get($config['api_url'] . $path, $query);

        $response = $send($this->getToken());
        if ($response->status() === 401) {
            Cache::forget('indiapost_access_' . $this->accountKey($config));
            $response = $send($this->getToken(true));
        }
        return $response;
    }

    public function testCredentials(string $username, string $password): array
    {
        $cleanUsername = trim($username);
        if ($cleanUsername === '' || $password === '') {
            return ['success' => false, 'message' => 'Username/Customer ID and password are required.'];
        }

        try {
            $response = Http::acceptJson()
                ->asJson()
                ->withHeaders(['User-Agent' => 'PostmanRuntime/7.39.0'])
                ->timeout(20)
                ->post($this->getConfig()['api_url'] . '/v1/access/login', [
                    'username' => $cleanUsername,
                    'password' => $password,
                ]);

            $ok = $response->successful() && $response->json('success', true) !== false && $response->json('data.access_token');
            if ($ok) {
                $accountKey = hash('sha256', $this->getConfig()['api_url'] . '|' . $cleanUsername);
                $this->storeTokens($response->json('data', []), $accountKey);
                return ['success' => true, 'message' => 'India Post authentication successful. Bearer token active.'];
            }

            $message = $this->authenticationErrorMessage($response);
            Log::warning('India Post authentication rejected', [
                'url' => $this->getConfig()['api_url'] . '/v1/access/login',
                'username' => $cleanUsername,
                'http_status' => $response->status(),
                'message' => $message,
                'response' => $this->safeResponseForLog($response),
            ]);

            return ['success' => false, 'message' => $message, 'status_code' => $response->status()];
        } catch (\Throwable $e) {
            return ['success' => false, 'message' => 'Could not connect to India Post: ' . $e->getMessage()];
        }
    }

    /**
     * Search PIN Code and retrieve postal offices.
     * Marks eligible delivery offices: delivery_office_flag = true and office_type_code != BPO.
     */
    public function searchPincode(string $pincode): array
    {
        $pin = trim($pincode);
        if (preg_match('/^\d{6}$/', $pin) !== 1) {
            throw new RuntimeException('PIN Code must contain exactly 6 digits.');
        }

        $response = $this->get('/v1/pincode-search', ['pincode' => $pin, 'office-type' => 'post']);
        if (!$response->successful()) {
            throw new RuntimeException($this->errorMessage($response, 'India Post PIN Code search failed.'));
        }

        $raw = $response->json();
        $offices = is_array($raw) ? (isset($raw['data']) && is_array($raw['data']) ? $raw['data'] : $raw) : [];

        // Enhance each office with eligibility check
        $normalized = [];
        $hasEligible = false;

        foreach ($offices as $office) {
            if (!is_array($office)) continue;

            $isDelivery = filter_var($office['delivery_office_flag'] ?? false, FILTER_VALIDATE_BOOLEAN);
            $type = strtoupper((string) ($office['office_type_code'] ?? ''));
            $isEligible = ($isDelivery && $type !== 'BPO');

            if ($isEligible) {
                $hasEligible = true;
            }

            $normalized[] = array_merge($office, [
                'delivery_office_flag' => $isDelivery,
                'is_eligible_delivery_office' => $isEligible,
                'office_id' => (string) ($office['office_id'] ?? ''),
                'office_name' => (string) ($office['office_name'] ?? ''),
                'city_name' => (string) ($office['city_name'] ?? ''),
                'state_name' => (string) ($office['state_name'] ?? ''),
            ]);
        }

        return [
            'pincode' => $pin,
            'offices' => $normalized,
            'has_eligible_delivery_office' => $hasEligible,
            'count' => count($normalized),
        ];
    }

    /**
     * Calculate Shipping Tariff according to service type.
     */
    public function calculateTariff(array $params): array
    {
        $service = strtoupper(trim((string) ($params['article_type'] ?? $params['product_code'] ?? 'SP_INLAND_DOC')));
        $weightGrams = max(1, (int) round((float) ($params['weight'] ?? 100)));
        $srcPin = trim((string) ($params['source_pincode'] ?? Setting::get('pincode', '625009')));
        $dstPin = trim((string) ($params['destination_pincode'] ?? ''));
        $length = max(1, (float) ($params['length'] ?? 15));
        $width = max(1, (float) ($params['breadth'] ?? $params['width'] ?? 10));
        $height = max(1, (float) ($params['height'] ?? 2));
        $insVal = max(0, (float) ($params['insurance_value'] ?? 0));
        $codVal = max(0, (float) ($params['cod_value'] ?? 0));
        $ack = filter_var($params['ack'] ?? false, FILTER_VALIDATE_BOOLEAN) ? 'TRUE' : 'FALSE';
        $reg = filter_var($params['reg'] ?? false, FILTER_VALIDATE_BOOLEAN) ? 'TRUE' : 'FALSE';
        $otp = filter_var($params['otp'] ?? false, FILTER_VALIDATE_BOOLEAN) ? 'TRUE' : 'FALSE';
        $pod = (filter_var($params['pod'] ?? false, FILTER_VALIDATE_BOOLEAN) || $ack === 'TRUE') ? 'YES' : 'NO';

        $srcOfficeId = trim((string) ($params['source_office_id'] ?? Setting::get('indiapost_pickup_office_id', '29661417')));
        $dstOfficeId = trim((string) ($params['destination_office_id'] ?? ''));

        // Volumetric weight: (L * W * H) / 5000 in kg => (L * W * H) / 5 in grams
        $volumetricGrams = round(($length * $width * $height) / 5, 2);
        $chargeableGrams = max($weightGrams, (int) round($volumetricGrams));

        $endpoint = '';
        $query = [];

        if (in_array($service, ['SP_INLAND_DOC', 'SP_INLAND_PARCEL', 'SP'])) {
            $endpoint = '/v1/speed-post/tariffs';
            $query = [
                'product-code' => 'SP',
                'weight' => $weightGrams,
                'source-pincode' => $srcPin,
                'destination-pincode' => $dstPin,
                'length' => $this->numericText($length),
                'width' => $this->numericText($width),
                'height' => $this->numericText($height),
                'INS' => (int) $insVal,
                'POD' => $pod,
            ];
        } elseif (in_array($service, ['BUSINESS_PARCEL', 'BP'])) {
            $endpoint = '/v1/business-parcel-tariff/calculate';
            $query = [
                'product-code' => 'BP',
                'weight' => $weightGrams,
                'source-pincode' => $srcPin,
                'destination-pincode' => $dstPin,
                'length' => $this->numericText($length),
                'width' => $this->numericText($width),
                'height' => $this->numericText($height),
                'ins' => (int) $insVal,
            ];
        } elseif (in_array($service, ['24_SPEEDPOST_DOC', '48_SPEEDPOST_DOC'])) {
            $endpoint = '/v1/ddd-ndd-tariff/calculate';
            $query = [
                'product-code' => $service,
                'weight' => $weightGrams,
                'source-pincode' => $srcPin,
                'destination-pincode' => $dstPin,
                'source-office-id' => $srcOfficeId ?: '29661417',
                'destination-office-id' => $dstOfficeId ?: '21360043',
                'ins' => (int) $insVal,
                'REG' => $reg,
                'OTP' => $otp,
                'ACK' => $ack,
            ];
        } elseif (in_array($service, ['24_SPP_PARSPL'])) {
            $endpoint = '/v1/parspl-tariff/calculate';
            $query = [
                'product-code' => '24_SPP_PARSPL',
                'weight' => $weightGrams,
                'length' => $this->numericText($length),
                'width' => $this->numericText($width),
                'height' => $this->numericText($height),
                'source-pincode' => $srcPin,
                'destination-pincode' => $dstPin,
                'source-office-id' => $srcOfficeId ?: '29661417',
                'destination-office-id' => $dstOfficeId ?: '21360043',
                'ins' => (int) $insVal,
                'REG' => $reg,
                'OTP' => 'TRUE', // mandatory for 24_SPP_PARSPL
                'ACK' => $ack,
                'COD' => $codVal > 0 ? 'COD' : '',
                'CODVALUE' => $codVal > 0 ? (string) ((int) $codVal) : '',
            ];
        } else {
            throw new RuntimeException("Unsupported postal service code: {$service}");
        }

        $response = $this->get($endpoint, $query);
        $body = $response->json() ?? [];

        if (!$response->successful() || ($body['success'] ?? true) === false) {
            $err = $body['error'] ?? $body['message'] ?? $this->errorMessage($response, 'Tariff calculation failed.');
            throw new RuntimeException(is_array($err) ? json_encode($err) : $err);
        }

        // Standardize tariff breakdown across all services (supports both legacy & updated DoP keys)
        $baseTariff = (float) ($body['base_tariff'] ?? $body['price'] ?? 0);
        $cgst = (float) ($body['cgst'] ?? 0);
        $sgst = (float) ($body['sgst'] ?? 0);
        $igst = (float) ($body['igst'] ?? 0);
        $totalTax = (float) ($body['total_tax'] ?? $body['gst'] ?? ($cgst + $sgst + $igst));
        $finalAmount = (float) ($body['final_amount'] ?? $body['total_with_tax'] ?? ($baseTariff + $totalTax));

        $vasDetails = is_array($body['vas_charges'] ?? null)
            ? $body['vas_charges']
            : (is_array($body['vas_details'] ?? null) ? $body['vas_details'] : []);

        $codCharges = (float) ($body['cod_charges'] ?? $body['cod_charge'] ?? ($vasDetails['CODVAL'] ?? 0));
        $insuranceCharges = (float) ($body['insurance_charges'] ?? $body['insurance_charge'] ?? ($vasDetails['INSVAL'] ?? 0));
        $podCharge = (float) ($body['pod_charge'] ?? 0);

        $vasCharges = (float) ($body['total_vas'] ?? (
            is_numeric($body['vas_charges'] ?? null)
                ? $body['vas_charges']
                : (!empty($vasDetails)
                    ? array_sum(array_filter($vasDetails, 'is_numeric'))
                    : ($codCharges + $insuranceCharges + $podCharge))
        ));

        return [
            'success' => true,
            'service_type' => $service,
            'actual_weight' => $weightGrams,
            'volumetric_weight' => $volumetricGrams,
            'chargeable_weight' => (float) ($body['chargeable_weight'] ?? $chargeableGrams),
            'base_tariff' => $baseTariff,
            'cgst' => $cgst,
            'sgst' => $sgst,
            'igst' => $igst,
            'total_tax' => $totalTax,
            'vas_charges' => $vasCharges,
            'cod_charges' => $codCharges,
            'insurance_charges' => $insuranceCharges,
            'final_amount' => $finalAmount,
            'currency' => (string) ($body['currency'] ?? 'INR'),
            'delivery_type' => (string) ($body['delivery_type'] ?? 'Inter-city'),
            'distance_km' => (int) ($body['distance_km'] ?? $body['distance'] ?? 0),
            'raw' => $body,
        ];
    }

    /**
     * Format a single article into India Post JSON schema.
     */
    public function formatArticlePayload(array $data): array
    {
        $config = $this->getConfig();
        $weight = max(1, (int) round((float) ($data['weight'] ?? 100)));
        $length = max(1, (float) ($data['length'] ?? 15));
        $breadth = max(1, (float) ($data['breadth'] ?? 10));
        $height = max(1, (float) ($data['height'] ?? 2));
        $type = strtoupper(trim((string) ($data['article_type'] ?? 'SP_INLAND_DOC')));

        // Shape validation per India Post specifications:
        // SP_INLAND_DOC => DOC
        // BUSINESS_PARCEL => NROL or ROLL (never BP)
        // Others => NROL or ROLL
        $shape = strtoupper(trim((string) ($data['shape_of_article'] ?? '')));
        if ($type === 'SP_INLAND_DOC' || $type === '24_SPEEDPOST_DOC' || $type === '48_SPEEDPOST_DOC') {
            $shape = 'DOC';
        } elseif (!in_array($shape, ['NROL', 'ROLL'])) {
            $shape = 'NROL';
        }

        $barcode = strtoupper(trim((string) ($data['barcode_no'] ?? '')));

        $senderPin = trim((string) ($data['sender_pincode'] ?? Setting::get('pincode', $config['booking_office_pin'])));
        $receiverPin = trim((string) ($data['receiver_pincode'] ?? ''));

        $senderPhone = $this->normalizePhone($data['sender_mobile_no'] ?? Setting::get('phone', '7338960563'));
        $senderAltPhone = $this->normalizePhone($data['sender_alt_contact'] ?? Setting::get('alternatePhone', '8754360563'));
        if (strlen($senderAltPhone) !== 10) {
            $senderAltPhone = $senderPhone;
        }

        $receiverPhone = $this->normalizePhone($data['receiver_mobile_no'] ?? '');
        $receiverAltPhone = $this->normalizePhone($data['receiver_alt_contact'] ?? $receiverPhone);
        if (strlen($receiverAltPhone) !== 10) {
            $receiverAltPhone = $receiverPhone;
        }

        $isPickup = strtolower(trim((string) ($data['pickup_or_dropoff'] ?? 'dropoff'))) === 'pickup';
        $pickupOfficeId = (int) ($data['pickup_dropoff_office_id'] ?? $config['pickup_office_id']);

        $cod = filter_var($data['cod'] ?? false, FILTER_VALIDATE_BOOLEAN);
        $codAmount = $cod ? (float) ($data['cod_amount'] ?? 0) : 0;

        $ins = filter_var($data['insurance'] ?? false, FILTER_VALIDATE_BOOLEAN);
        $insAmount = $ins ? (float) ($data['insurance_amount'] ?? 0) : 0;

        $ack = filter_var($data['ack'] ?? false, FILTER_VALIDATE_BOOLEAN) ? 'TRUE' : 'FALSE';
        $reg = filter_var($data['reg'] ?? false, FILTER_VALIDATE_BOOLEAN) ? 'TRUE' : 'FALSE';
        $otp = ($type === '24_SPP_PARSPL' || filter_var($data['otp'] ?? false, FILTER_VALIDATE_BOOLEAN)) ? 'TRUE' : 'FALSE';

        $pDetails = is_array($data['pickup_details'] ?? null) ? $data['pickup_details'] : [];

        return [
            'bulk_customer_id' => (string) $config['customer_id'],
            'contract_id' => (string) $config['contract_no'],
            'barcode_no' => $barcode,
            'pickup_or_dropoff' => $isPickup ? 'pickup' : 'dropoff',
            'pickup_dropoff_office_id' => $pickupOfficeId,
            'article_type' => $type,
            'physical_weight' => $weight,
            'shape_of_article' => $shape,
            'length' => $this->numericText($length),
            'breadth_diameter' => $this->numericText($breadth),
            'height' => $this->numericText($height),
            'priority_flag' => (string) ($data['priority_flag'] ?? ''),
            'delivery_instruction' => $this->cut($data['delivery_instruction'] ?? ''),
            'delivery_slot' => '',
            'instruction_rts' => '',
            'sender_name' => $this->cut($data['sender_name'] ?? Setting::get('businessName', 'Shas Jewellery')),
            'sender_company' => $this->cut($data['sender_company'] ?? Setting::get('businessName', 'Shas Jewellery')),
            'sender_add_line_1' => $this->cut($data['sender_add_line_1'] ?? Setting::get('address', '26/B 1st Floor, CMR Road')),
            'sender_add_line_2' => $this->cut($data['sender_add_line_2'] ?? Setting::get('addressLine2', 'Munichalai')),
            'sender_add_line_3' => $this->cut($data['sender_add_line_3'] ?? Setting::get('addressLine3', '')),
            'sender_city' => $this->cut($data['sender_city'] ?? Setting::get('city', 'Madurai')),
            'sender_state' => $this->cut($data['sender_state'] ?? Setting::get('state', 'Tamil Nadu')),
            'sender_pincode' => $senderPin,
            'sender_emailid' => $this->cut($data['sender_emailid'] ?? Setting::get('email', '')),
            'sender_mobile_no' => $senderPhone,
            'sender_alt_contact' => $senderAltPhone,
            'sender_kyc' => '',
            'sender_tax_reference' => '',
            'receiver_name' => $this->cut($data['receiver_name'] ?? ''),
            'receiver_company' => $this->cut($data['receiver_company'] ?? $data['receiver_name'] ?? ''),
            'receiver_add_line_1' => $this->cut($data['receiver_add_line_1'] ?? ''),
            'receiver_add_line_2' => $this->cut($data['receiver_add_line_2'] ?? ''),
            'receiver_add_line_3' => $this->cut($data['receiver_add_line_3'] ?? ''),
            'receiver_city' => $this->cut($data['receiver_city'] ?? ''),
            'receiver_state' => $this->cut($data['receiver_state'] ?? ''),
            'receiver_pincode' => $receiverPin,
            'receiver_emailid' => $this->cut($data['receiver_emailid'] ?? ''),
            'receiver_mobile_no' => $receiverPhone,
            'receiver_alt_contact' => $receiverAltPhone,
            'receiver_kyc' => '',
            'receiver_tax_reference' => '',
            'alt_address_flag' => 'FALSE',
            'pickup_address_flag' => $isPickup ? 'TRUE' : 'FALSE',
            'drop_off_pincode' => $senderPin,
            'prepayment_code' => '',
            'value_of_prepayment' => 0,
            'codr_cod' => $cod ? 'COD' : '',
            'value_for_codr_cod' => $cod ? $this->numericText($codAmount) : '',
            'insurance_type' => $ins ? 'DOP' : '',
            'value_of_insurance' => $ins ? (int) $insAmount : 0,
            'ack' => $ack,
            'reg' => $reg,
            'otp' => $otp,
            'bulk_reference' => substr((string) ($data['bulk_reference'] ?? ('BK-' . date('YmdHis'))), 0, 50),
            'pickup_address_id' => '',
            'pickup_addressee_name' => $isPickup ? $this->cut($pDetails['addressee_name'] ?? $data['sender_name'] ?? '') : '',
            'pickup_company_name' => $isPickup ? $this->cut($pDetails['company_name'] ?? $data['sender_company'] ?? $data['sender_name'] ?? '') : '',
            'pickup_address_line1' => $isPickup ? $this->cut($pDetails['address_line1'] ?? $data['sender_add_line_1'] ?? '') : '',
            'pickup_address_line2' => $isPickup ? $this->cut($pDetails['address_line2'] ?? $data['sender_add_line_2'] ?? '') : '',
            'pickup_address_line3' => $isPickup ? $this->cut($pDetails['address_line3'] ?? '') : '',
            'pickup_city' => $isPickup ? $this->cut($pDetails['city'] ?? $data['sender_city'] ?? '') : '',
            'pickup_state' => $isPickup ? $this->cut($pDetails['state'] ?? $data['sender_state'] ?? '') : '',
            'pickup_pincode' => $isPickup ? ($pDetails['pincode'] ?? $senderPin) : '',
            'pickup_email_id' => $isPickup ? $this->cut($pDetails['email_id'] ?? '') : '',
            'pickup_alt_contact_no' => $isPickup ? ($pDetails['alt_contact_no'] ?? '0') : '0',
            'pickup_mobile_no' => $isPickup ? $this->normalizePhone($pDetails['mobile_no'] ?? $senderPhone) : '0',
            'pickup_schedule_slot' => $isPickup ? (in_array(($pDetails['schedule_slot'] ?? ''), ['10:00-13:00', '13:00-16:00']) ? $pDetails['schedule_slot'] : '10:00-13:00') : '',
            'pickup_schedule_date' => $isPickup ? $this->formatPickupDate($pDetails['schedule_date'] ?? null) : '',
            'alt_addressee_name' => '',
            'alt_company_name' => '',
            'alt_address_line1' => '',
            'alt_address_line2' => '',
            'alt_address_line3' => '',
            'alt_city' => '',
            'alt_state' => '',
            'alt_pincode' => '',
            'alt_email_id' => '',
            'alt_contact_no' => '0',
            'alt_alternate_mobile_no' => '',
        ];
    }

    /**
     * Submit articles array to /process-articles/{customId}.
     */
    public function submitArticles(array $articles, ?string $customId = null): array
    {
        $config = $this->getConfig();
        $targetCustomId = $customId ?: $config['customer_id'];

        try {
            $response = $this->post('/process-articles/' . rawurlencode($targetCustomId), [
                'articles' => $articles,
            ]);
        } catch (\Throwable $e) {
            return $this->failedSubmissionResponse(
                'Connection to India Post booking API failed: ' . $e->getMessage(),
                $articles,
                'Connection error: ' . $e->getMessage()
            );
        }

        $body = $response->json() ?? [];
        $validArticles = is_array($body['valid_articles'] ?? null) ? $body['valid_articles'] : [];
        $errorArticles = is_array($body['error_articles'] ?? null) ? $body['error_articles'] : [];

        if (empty($validArticles) && empty($errorArticles)) {
            if ($response->successful() && !empty($body['data']) && is_array($body['data'])) {
                $validArticles = $body['data'];
            }
        }

        return [
            'success' => $response->successful() && !empty($validArticles),
            'http_status' => $response->status(),
            'batch_id' => (string) ($body['batch_id'] ?? ''),
            'correlation_id' => (string) ($body['correlation_id'] ?? ''),
            'mail_booking_dom_id' => (string) ($body['mail_booking_dom_id'] ?? ''),
            'offset_number' => (string) ($body['offset_number'] ?? ''),
            'block_number' => (int) ($body['block_number'] ?? 0),
            'valid_articles' => $validArticles,
            'error_articles' => $errorArticles,
            'summary' => $body['summary'] ?? [
                'success_count' => count($validArticles),
                'error_count' => count($errorArticles),
            ],
            'raw' => $body,
        ];
    }

    /**
     * Submit large batch (up to 5000 articles) via documented JSON-file upload endpoint:
     * POST /process-articles-file/{customId} (multipart form-data, key: file)
     */
    public function submitArticlesFile(array $articles, ?string $customId = null): array
    {
        $config = $this->getConfig();
        $targetCustomId = $customId ?: $config['customer_id'];
        $jsonContent = json_encode(['articles' => $articles], JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);

        try {
            $send = fn (string $token) => Http::acceptJson()
                ->withHeaders(['User-Agent' => 'PostmanRuntime/7.39.0'])
                ->withToken($token)
                ->timeout(60)
                ->attach('file', $jsonContent, 'articles_batch_' . date('YmdHis') . '.json')
                ->post($config['api_url'] . '/process-articles-file/' . rawurlencode($targetCustomId));

            $response = $send($this->getToken());
            if ($response->status() === 401) {
                Cache::forget('indiapost_access_' . $this->accountKey($config));
                $response = $send($this->getToken(true));
            }
        } catch (\Throwable $e) {
            return $this->failedSubmissionResponse(
                'File upload booking failed: ' . $e->getMessage(),
                $articles,
                'Connection error: ' . $e->getMessage()
            );
        }

        $body = $response->json() ?? [];
        $validArticles = is_array($body['valid_articles'] ?? null) ? $body['valid_articles'] : [];
        $errorArticles = is_array($body['error_articles'] ?? null) ? $body['error_articles'] : [];

        return [
            'success' => $response->successful() && !empty($validArticles),
            'http_status' => $response->status(),
            'batch_id' => (string) ($body['batch_id'] ?? ''),
            'correlation_id' => (string) ($body['correlation_id'] ?? ''),
            'mail_booking_dom_id' => (string) ($body['mail_booking_dom_id'] ?? ''),
            'offset_number' => (string) ($body['offset_number'] ?? ''),
            'block_number' => (int) ($body['block_number'] ?? 0),
            'valid_articles' => $validArticles,
            'error_articles' => $errorArticles,
            'summary' => $body['summary'] ?? [
                'success_count' => count($validArticles),
                'error_count' => count($errorArticles),
            ],
            'raw' => $body,
        ];
    }

    private function failedSubmissionResponse(string $message, array $articles, string $articleError): array
    {
        return [
            'success' => false,
            'http_status' => 0,
            'batch_id' => '',
            'correlation_id' => '',
            'mail_booking_dom_id' => '',
            'valid_articles' => [],
            'error_articles' => array_map(fn ($art) => [
                'barcode_no' => $art['barcode_no'] ?? '',
                'errors' => [$articleError],
            ], $articles),
            'summary' => ['success_count' => 0, 'error_count' => count($articles)],
            'message' => $message,
        ];
    }

    /**
     * Generate shipping label PDF for accepted booking via /v1/label/create/domestic.
     */
    public function createDomesticShippingLabel(IndiaPostBooking $booking, string $size = 'A6'): array
    {
        if (!in_array($booking->status, [
            IndiaPostBooking::STATUS_API_ACCEPTED,
            IndiaPostBooking::STATUS_LABEL_GENERATED,
            IndiaPostBooking::STATUS_AWAITING_POSTAL_CONFIRMATION,
            IndiaPostBooking::STATUS_POSTALLY_CONFIRMED,
            IndiaPostBooking::STATUS_IN_TRANSIT,
            IndiaPostBooking::STATUS_OUT_FOR_DELIVERY,
        ])) {
            return [
                'success' => false,
                'message' => 'Shipping labels can only be generated for articles accepted by the India Post Booking API.',
            ];
        }

        $config = $this->getConfig();
        $targetSize = in_array(strtoupper($size), ['A6', 'A7']) ? strtoupper($size) : 'A6';

        // Service type mapping per official approach doc:
        // Mandatory (Speed Post, Business Parcel, 24_SPP_PARSPL, 24_SPEEDPOST_DOC, 48_SPEEDPOST_DOC)
        $serviceType = match ($booking->article_type) {
            'BUSINESS_PARCEL' => $config['bp_label_service_type'] ?: 'Business Parcel',
            '24_SPEEDPOST_DOC' => '24_SPEEDPOST_DOC',
            '48_SPEEDPOST_DOC' => '48_SPEEDPOST_DOC',
            '24_SPP_PARSPL' => '24_SPP_PARSPL',
            default => 'Speed Post',
        };

        $payload = [[
            'customer_id' => (int) $config['customer_id'],
            'delivery_office_name' => (string) ($booking->destination_office_name ?? ''),
            'destination_pin' => (string) $booking->receiver_pincode,
            'booking_datetime' => ($booking->created_at ?? now())->format('d-m-Y H:i:s'),
            'channel_type' => 'E',
            'user_type' => 'R',
            'user_id' => (int) $config['customer_id'],
            'barcode_no' => $booking->barcode_no,
            'service_type' => $serviceType,
            'booking_type' => 'COMMERCIAL',
            'article_length' => $this->numericText($booking->length),
            'article_breadth' => $this->numericText($booking->breadth),
            'article_height' => $this->numericText($booking->height),
            'charged_weight' => (int) round($booking->chargeable_weight ?: $booking->weight),
            'physical_weight' => (int) round($booking->weight),
            'volumetric_weight' => (int) round($booking->volumetric_weight ?: 0),
            'insurance_flag' => (bool) $booking->insurance,
            'insurance_value' => (int) round($booking->insurance_amount),
            'recipient_name' => $booking->receiver_name,
            'recipient_mobile' => $booking->receiver_mobile_no,
            'recipient_addressl1' => $booking->receiver_add_line_1,
            'recipient_addressl2' => $booking->receiver_add_line_2 ?: '',
            'recipient_addressl3' => $booking->receiver_add_line_3 ?: '',
            'recipient_city' => $booking->receiver_city,
            'recipient_pin' => (string) $booking->receiver_pincode,
            'recipient_state' => $booking->receiver_state,
            'sender_name' => $booking->sender_name,
            'sender_mobile' => $booking->sender_mobile_no,
            'sender_addressl1' => $booking->sender_add_line_1,
            'sender_addressl2' => $booking->sender_add_line_2 ?: '',
            'sender_addressl3' => $booking->sender_add_line_3 ?: '',
            'sender_city' => $booking->sender_city,
            'sender_pin' => (string) $booking->sender_pincode,
            'sender_state' => $booking->sender_state,
            'transmission_mode' => 'S',
            'payment_mode' => 'CO',
            'routing_data' => '',
            'booking_office_name' => $config['facility_id'],
            'booking_office_pin' => $config['booking_office_pin'],
            'size' => $targetSize,
            'total_amount' => (float) $booking->final_amount,
            'payment_status' => 'PC',
            'value_added_services' => '',
            'identifier' => 'Domestic',
            'bkg_ref_id' => (string) ($booking->mail_booking_dom_id ?: $booking->batch_id ?: $booking->booking_ref_no),
            'priority' => false,
            'registered_flag' => (bool) $booking->reg,
        ]];

        try {
            $response = $this->post('/v1/label/create/domestic', $payload);
            $contentType = strtolower($response->header('Content-Type', ''));

            if (!$response->successful() || (!str_contains($contentType, 'pdf') && !str_contains($contentType, 'octet-stream'))) {
                $err = $response->json('message') ?: ('Label generation HTTP ' . $response->status());
                return ['success' => false, 'message' => $err];
            }

            $path = 'indiapost-labels/' . $booking->barcode_no . '.pdf';
            Storage::disk('public')->put($path, $response->body());
            $url = url('storage/' . $path);

            $booking->update([
                'label_url' => $url,
                'label_size' => $targetSize,
                'label_generated_at' => now(),
                'status' => ($booking->status === IndiaPostBooking::STATUS_API_ACCEPTED)
                    ? IndiaPostBooking::STATUS_LABEL_GENERATED
                    : $booking->status,
                'label_metadata' => [
                    'size' => $targetSize,
                    'service_type' => $serviceType,
                    'generated_at' => now()->toIso8601String(),
                ],
            ]);

            return [
                'success' => true,
                'label_url' => $url,
                'size' => $targetSize,
                'message' => 'Shipping label generated successfully.',
            ];
        } catch (\Throwable $e) {
            return ['success' => false, 'message' => 'Label generation error: ' . $e->getMessage()];
        }
    }

    /**
     * Synchronize consignment tracking details via /v1/tracking/bulk.
     */
    public function syncTrackingForBooking(IndiaPostBooking $booking): array
    {
        $barcode = strtoupper(trim($booking->barcode_no));
        if (empty($barcode)) {
            return ['success' => false, 'message' => 'Missing barcode for tracking.'];
        }

        try {
            $response = $this->post('/v1/tracking/bulk', ['bulk' => [$barcode]]);
        } catch (\Throwable $e) {
            return ['success' => false, 'message' => 'Tracking network error: ' . $e->getMessage()];
        }

        $body = $response->json() ?? [];
        $record = $body['data'][0] ?? null;

        if (!$response->successful() || ($body['success'] ?? true) === false || !is_array($record)) {
            return ['success' => false, 'message' => $this->errorMessage($response, 'India Post tracking data unavailable.')];
        }

        $bookingDetails = $record['booking_details'] ?? [];
        $events = is_array($record['tracking_details'] ?? null) ? $record['tracking_details'] : [];
        $delStatus = strtolower((string) ($record['del_status']['del_status'] ?? ''));

        $bookedOn = (string) ($bookingDetails['booked_on'] ?? '');
        $hasZeroDate = str_starts_with($bookedOn, '0001-01-01') || empty($bookedOn);
        $hasEvents = !empty($events);

        if (!$hasEvents && $hasZeroDate) {
            $retryCount = $booking->sync_retry_count + 1;
            $backoffMinutes = min(1440, (int) (15 * pow(2, min($retryCount, 6))));

            $booking->update([
                'status' => in_array($booking->status, [
                    IndiaPostBooking::STATUS_API_ACCEPTED,
                    IndiaPostBooking::STATUS_LABEL_GENERATED,
                    IndiaPostBooking::STATUS_AWAITING_POSTAL_CONFIRMATION,
                ]) ? IndiaPostBooking::STATUS_AWAITING_POSTAL_CONFIRMATION : $booking->status,
                'postal_status' => 'Awaiting Physical Dispatch',
                'tracking_summary' => 'Consignment data accepted by India Post API. Physical acceptance scan at postal booking facility pending.',
                'last_synced_at' => now(),
                'next_sync_retry_at' => now()->addMinutes($backoffMinutes),
                'sync_retry_count' => $retryCount,
            ]);

            return [
                'success' => true,
                'status' => IndiaPostBooking::STATUS_AWAITING_POSTAL_CONFIRMATION,
                'postal_status' => 'Awaiting Physical Dispatch',
                'tracking_summary' => $booking->tracking_summary,
                'events' => [],
                'is_awaiting_confirmation' => true,
                'message' => 'API accepted consignment data. Consignment is awaiting initial scan at India Post booking facility.',
            ];
        }

        $timeline = array_map(function ($event) {
            return [
                'date' => (string) ($event['date'] ?? ''),
                'time' => (string) ($event['time'] ?? ''),
                'office' => (string) ($event['office'] ?? ''),
                'officeid' => (string) ($event['officeid'] ?? ''),
                'event' => (string) ($event['event'] ?? 'Status Update'),
                'remarks' => (string) ($event['remarks'] ?? ''),
                'rts' => (bool) ($event['rts'] ?? false),
            ];
        }, $events);

        $latestEvent = $timeline[0]['event'] ?? 'Item Booked';
        $latestRemarks = $timeline[0]['remarks'] ?? '';
        $latestText = strtolower($latestEvent . ' ' . $latestRemarks . ' ' . $delStatus);

        $newStatus = match (true) {
            str_contains($latestText, 'delivered') && !str_contains($latestText, 'not deliver') => IndiaPostBooking::STATUS_DELIVERED,
            str_contains($latestText, 'out for delivery'), str_contains($latestText, 'taken out for delivery') => IndiaPostBooking::STATUS_OUT_FOR_DELIVERY,
            str_contains($latestText, 'return'), str_contains($latestText, 'rts') => IndiaPostBooking::STATUS_RETURNED,
            str_contains($latestText, 'dispatch'), str_contains($latestText, 'transit'), str_contains($latestText, 'bag close'), str_contains($latestText, 'received at') => IndiaPostBooking::STATUS_IN_TRANSIT,
            str_contains($latestText, 'item booked'), str_contains($latestText, 'accepted') => IndiaPostBooking::STATUS_POSTALLY_CONFIRMED,
            default => IndiaPostBooking::STATUS_IN_TRANSIT,
        };

        $summaryText = trim($latestEvent . ($latestRemarks ? " ({$latestRemarks})" : ''));

        $booking->update([
            'status' => $newStatus,
            'postal_status' => $latestEvent,
            'tracking_summary' => $summaryText,
            'tracking_data' => $timeline,
            'last_synced_at' => now(),
            'sync_retry_count' => 0,
            'next_sync_retry_at' => null,
        ]);

        if ($booking->shipment_id || $booking->order_id) {
            $shipment = $booking->shipment ?: Shipment::where('order_id', $booking->order_id)->first();
            if ($shipment) {
                $shipmentStatus = match ($newStatus) {
                    IndiaPostBooking::STATUS_DELIVERED => 'DELIVERED',
                    IndiaPostBooking::STATUS_OUT_FOR_DELIVERY => 'OUT FOR DELIVERY',
                    IndiaPostBooking::STATUS_RETURNED => 'RETURNED',
                    IndiaPostBooking::STATUS_POSTALLY_CONFIRMED, IndiaPostBooking::STATUS_IN_TRANSIT => 'IN TRANSIT',
                    default => $shipment->status,
                };

                $shipmentActivities = array_map(fn ($e) => [
                    'date' => $e['date'],
                    'status' => $e['event'],
                    'activity' => $e['remarks'] ?: $e['event'],
                    'location' => $e['office'],
                ], $timeline);

                $shipment->update([
                    'status' => $shipmentStatus,
                    'tracking_data' => $shipmentActivities,
                    'delivered_at' => ($newStatus === IndiaPostBooking::STATUS_DELIVERED && !$shipment->delivered_at) ? now() : $shipment->delivered_at,
                ]);
            }
        }

        return [
            'success' => true,
            'status' => $newStatus,
            'postal_status' => $latestEvent,
            'tracking_summary' => $summaryText,
            'events' => $timeline,
            'booking_details' => $bookingDetails,
            'message' => 'Tracking data synchronized successfully.',
        ];
    }

    public function createOrder(array $data): array
    {
        $config = $this->getConfig();
        $weight = max(1, (int) round(((float) ($data['weight'] ?? .2)) * 1000));
        $length = max(1, (float) ($data['length'] ?? 14));
        $breadth = max(1, (float) ($data['breadth'] ?? 10));
        $height = max(1, (float) ($data['height'] ?? 5));
        $speed = !str_contains(strtolower((string) ($data['courier_name'] ?? 'speed')), 'normal');
        $fitsDocument = $weight <= 500 && $length <= 42 && $breadth <= 29 && $height <= 2;

        $requestedType = strtoupper(trim((string) ($data['article_type'] ?? '')));
        $allowedTypes = ['SP_INLAND_DOC', 'SP_INLAND_PARCEL', 'BUSINESS_PARCEL', '24_SPEEDPOST_DOC', '48_SPEEDPOST_DOC', '24_SPP_PARSPL'];
        $type = in_array($requestedType, $allowedTypes, true)
            ? $requestedType
            : ($speed ? ($fitsDocument ? 'SP_INLAND_DOC' : 'SP_INLAND_PARCEL') : 'BUSINESS_PARCEL');

        $barcode = strtoupper(trim((string) ($data['awb_code'] ?? '')));
        if ($barcode === '') {
            try {
                $barcode = $this->drawAllocatedBarcode();
            } catch (\Throwable $e) {
                return ['success' => false, 'message' => $e->getMessage()];
            }
        } elseif (!$this->isAuthorizedOrValidBarcode($barcode)) {
            return ['success' => false, 'message' => "Invalid or unauthorized India Post barcode: {$barcode}"];
        }

        if (IndiaPostBooking::where('barcode_no', $barcode)->exists() || Shipment::where('awb_code', $barcode)->exists()) {
            return ['success' => false, 'message' => "Duplicate barcode detected: {$barcode} is already assigned to another consignment."];
        }

        $isCod = array_key_exists('cod', $data)
            ? filter_var($data['cod'], FILTER_VALIDATE_BOOLEAN)
            : (strtolower((string) ($data['payment_method'] ?? '')) === 'cod');
        $codAmount = $isCod ? (float) ($data['cod_amount'] ?? $data['total_amount'] ?? 0) : 0;

        $isInsured = filter_var($data['insurance'] ?? false, FILTER_VALIDATE_BOOLEAN);
        $insAmount = $isInsured ? (float) ($data['insurance_amount'] ?? 0) : 0;
        $ack = filter_var($data['ack'] ?? false, FILTER_VALIDATE_BOOLEAN);
        $reg = filter_var($data['reg'] ?? false, FILTER_VALIDATE_BOOLEAN);
        $otp = $type === '24_SPP_PARSPL' || filter_var($data['otp'] ?? false, FILTER_VALIDATE_BOOLEAN);

        $pickupOrDropoff = strtolower(trim((string) ($data['pickup_or_dropoff'] ?? 'dropoff'))) === 'pickup' ? 'pickup' : 'dropoff';
        $pickupOfficeId = (string) ($data['pickup_dropoff_office_id'] ?? $config['pickup_office_id']);
        $pickupDetails = is_array($data['pickup_details'] ?? null) ? $data['pickup_details'] : null;

        $article = $this->formatArticlePayload([
            'weight' => $weight,
            'length' => $length,
            'breadth' => $breadth,
            'height' => $height,
            'article_type' => $type,
            'shape_of_article' => $data['shape_of_article'] ?? null,
            'barcode_no' => $barcode,
            'pickup_or_dropoff' => $pickupOrDropoff,
            'pickup_dropoff_office_id' => $pickupOfficeId,
            'pickup_details' => $pickupDetails,
            'receiver_name' => $data['customer_name'] ?? '',
            'receiver_mobile_no' => $data['customer_phone'] ?? '',
            'receiver_emailid' => $data['customer_email'] ?? '',
            'receiver_add_line_1' => $data['shipping_address'] ?? '',
            'receiver_city' => $data['city'] ?? '',
            'receiver_state' => $data['state'] ?? '',
            'receiver_pincode' => $data['pincode'] ?? '',
            'delivery_instruction' => $data['delivery_instruction'] ?? '',
            'cod' => $isCod,
            'cod_amount' => $codAmount,
            'insurance' => $isInsured,
            'insurance_amount' => $insAmount,
            'ack' => $ack,
            'reg' => $reg,
            'otp' => $otp,
            'bulk_reference' => 'ORD-' . ($data['order_no'] ?? ''),
        ]);

        $volumetric = round(($length * $breadth * $height) / 5, 2);
        $chargeable = max($weight, $volumetric);
        $tariff = is_array($data['tariff_breakdown'] ?? null) ? $data['tariff_breakdown'] : [];
        $labelSize = in_array(strtoupper((string) ($data['label_size'] ?? 'A6')), ['A6', 'A7']) ? strtoupper((string) $data['label_size']) : 'A6';

        $booking = IndiaPostBooking::create([
            'booking_ref_no' => 'IP-' . date('Ymd') . '-' . strtoupper(substr(uniqid(), -6)),
            'order_id' => $data['order_id'] ?? null,
            'order_no' => $data['order_no'] ?? null,
            'customer_id' => $config['customer_id'],
            'contract_id' => $config['contract_no'],
            'barcode_no' => $barcode,
            'article_type' => $type,
            'shape_of_article' => $article['shape_of_article'],
            'weight' => $weight,
            'length' => $length,
            'breadth' => $breadth,
            'height' => $height,
            'volumetric_weight' => $volumetric,
            'chargeable_weight' => $chargeable,
            'pickup_or_dropoff' => $pickupOrDropoff,
            'pickup_dropoff_office_id' => $pickupOfficeId,
            'pickup_details' => $pickupDetails,
            'sender_name' => $article['sender_name'],
            'sender_company' => $article['sender_company'],
            'sender_mobile_no' => $article['sender_mobile_no'],
            'sender_alt_contact' => $article['sender_alt_contact'],
            'sender_emailid' => $article['sender_emailid'],
            'sender_add_line_1' => $article['sender_add_line_1'],
            'sender_add_line_2' => $article['sender_add_line_2'],
            'sender_add_line_3' => $article['sender_add_line_3'],
            'sender_city' => $article['sender_city'],
            'sender_state' => $article['sender_state'],
            'sender_pincode' => $article['sender_pincode'],
            'receiver_name' => $article['receiver_name'],
            'receiver_company' => $article['receiver_company'],
            'receiver_mobile_no' => $article['receiver_mobile_no'],
            'receiver_alt_contact' => $article['receiver_alt_contact'],
            'receiver_emailid' => $article['receiver_emailid'],
            'receiver_add_line_1' => $article['receiver_add_line_1'],
            'receiver_add_line_2' => $article['receiver_add_line_2'],
            'receiver_add_line_3' => $article['receiver_add_line_3'],
            'receiver_city' => $article['receiver_city'],
            'receiver_state' => $article['receiver_state'],
            'receiver_pincode' => $article['receiver_pincode'],
            'destination_office_id' => $data['destination_office_id'] ?? null,
            'destination_office_name' => $data['destination_office_name'] ?? null,
            'cod' => $isCod,
            'cod_amount' => $codAmount,
            'insurance' => $isInsured,
            'insurance_amount' => $insAmount,
            'ack' => $ack,
            'reg' => $reg,
            'otp' => $otp,
            'delivery_instruction' => $data['delivery_instruction'] ?? null,
            'bulk_reference' => $article['bulk_reference'],
            'base_tariff' => (float) ($tariff['base_tariff'] ?? 0),
            'cgst' => (float) ($tariff['cgst'] ?? 0),
            'sgst' => (float) ($tariff['sgst'] ?? 0),
            'igst' => (float) ($tariff['igst'] ?? 0),
            'total_tax' => (float) ($tariff['total_tax'] ?? 0),
            'vas_charges' => (float) ($tariff['vas_charges'] ?? 0),
            'cod_charges' => (float) ($tariff['cod_charges'] ?? 0),
            'insurance_charges' => (float) ($tariff['insurance_charges'] ?? 0),
            'final_amount' => (float) ($tariff['final_amount'] ?? 0),
            'tariff_breakdown' => $tariff ?: null,
            'status' => IndiaPostBooking::STATUS_SUBMITTING,
            'label_size' => $labelSize,
        ]);

        $submission = $this->submitArticles([$article]);
        if (!$submission['success'] || empty($submission['valid_articles'])) {
            $errors = $submission['error_articles'][0]['errors'] ?? [$submission['message'] ?? 'India Post booking rejected the article.'];
            $booking->update([
                'status' => IndiaPostBooking::STATUS_VALIDATION_FAILED,
                'status_note' => 'India Post rejected order dispatch payload.',
                'validation_errors' => $errors,
                'batch_id' => ($submission['batch_id'] ?? null) ?: null,
                'correlation_id' => ($submission['correlation_id'] ?? null) ?: null,
                'api_response' => $submission['raw'] ?? $submission,
            ]);
            $msg = implode(' ', (array) $errors);
            return ['success' => false, 'message' => $msg, 'errors' => $errors, 'booking_id' => $booking->id];
        }

        $valid = $submission['valid_articles'][0];
        $calculatedTariff = (float) ($valid['calculated_tariff'] ?? $booking->final_amount);

        $booking->update([
            'status' => IndiaPostBooking::STATUS_API_ACCEPTED,
            'status_note' => 'Accepted via Order Dispatch. Pending counter scan confirmation.',
            'batch_id' => $submission['batch_id'],
            'correlation_id' => $submission['correlation_id'],
            'mail_booking_dom_id' => $submission['mail_booking_dom_id'],
            'offset_number' => (string) ($valid['offset_number'] ?? ''),
            'block_number' => (int) ($valid['block_number'] ?? 0),
            'final_amount' => $calculatedTariff > 0 ? $calculatedTariff : $booking->final_amount,
            'api_response' => $submission['raw'] ?? $submission,
        ]);

        $this->markBarcodeUsed($barcode, $booking->id);

        $labelRes = $this->createDomesticShippingLabel($booking, $labelSize);
        $booking = $booking->fresh();

        $isExpress = str_contains($type, 'SP');

        return [
            'success' => true,
            'courier_name' => $isExpress ? 'India Speed Post' : 'India Normal Post',
            'awb_code' => $barcode,
            'tracking_url' => self::TRACKING_URL,
            'shiprocket_order_id' => $submission['batch_id'],
            'shiprocket_shipment_id' => $submission['mail_booking_dom_id'],
            'tariff' => (float) $booking->final_amount,
            'status' => 'AWAITING PICKUP',
            'label_url' => $labelRes['label_url'] ?? $booking->label_url,
            'booking_id' => $booking->id,
            'booking_status' => $booking->status,
            'india_post' => [
                'booking_id' => $booking->id,
                'article_type' => $type,
                'batch_id' => $submission['batch_id'],
                'mail_booking_dom_id' => $submission['mail_booking_dom_id'],
                'correlation_id' => $submission['correlation_id'],
                'calculated_tariff' => $booking->final_amount,
                'status' => $booking->status,
            ],
        ];
    }

    public function trackByAwb(string $awbCode, ?array $extraInfo = null): array
    {
        $awbCode = strtoupper(trim($awbCode));
        $booking = IndiaPostBooking::where('barcode_no', $awbCode)->first();
        if ($booking) {
            $syncRes = $this->syncTrackingForBooking($booking);
            if (!($syncRes['success'] ?? false)) {
                return [
                    'success' => false,
                    'message' => $syncRes['message'] ?? 'India Post tracking data unavailable.',
                ];
            }

            $booking = $booking->fresh();
            $mappedShipmentStatus = match ($booking->status) {
                IndiaPostBooking::STATUS_DELIVERED => 'DELIVERED',
                IndiaPostBooking::STATUS_OUT_FOR_DELIVERY => 'OUT FOR DELIVERY',
                IndiaPostBooking::STATUS_RETURNED => 'RETURNED',
                IndiaPostBooking::STATUS_POSTALLY_CONFIRMED, IndiaPostBooking::STATUS_IN_TRANSIT => 'IN TRANSIT',
                default => 'AWAITING PICKUP',
            };

            $activities = array_map(fn ($event) => [
                'date' => (string) ($event['date'] ?? ''),
                'status' => (string) ($event['event'] ?? 'Update'),
                'activity' => trim((string) ($event['remarks'] ?? '')) ?: (string) ($event['event'] ?? 'Tracking update'),
                'location' => (string) ($event['office'] ?? ''),
            ], is_array($booking->tracking_data) ? $booking->tracking_data : []);

            return [
                'success' => true,
                'status' => $mappedShipmentStatus,
                'booking_status' => $booking->status,
                'is_awaiting_confirmation' => (bool) ($syncRes['is_awaiting_confirmation'] ?? false),
                'current_status_text' => $booking->postal_status ?: $booking->tracking_summary,
                'courier_name' => str_contains($booking->article_type, 'SP') ? 'India Speed Post' : 'India Normal Post',
                'expected_date' => null,
                'tracking_url' => self::TRACKING_URL,
                'activities' => $activities,
                'booking_details' => [
                    'article_number' => $booking->barcode_no,
                    'booked_at' => $booking->sender_city,
                    'destination_pincode' => $booking->receiver_pincode,
                    'tariff' => $booking->final_amount,
                    'article_type' => $booking->article_type,
                ],
            ];
        }

        try {
            $response = $this->post('/v1/tracking/bulk', ['bulk' => [$awbCode]]);
        } catch (\Throwable $e) {
            return ['success' => false, 'message' => $e->getMessage()];
        }

        $body = $response->json() ?? [];
        $record = $body['data'][0] ?? null;
        if (!$response->successful() || ($body['success'] ?? true) === false || !is_array($record)) {
            return ['success' => false, 'message' => $this->errorMessage($response, 'India Post tracking data is unavailable.')];
        }

        $events = is_array($record['tracking_details'] ?? null) ? $record['tracking_details'] : [];
        $activities = array_map(fn ($event) => [
            'date' => (string) ($event['date'] ?? ''),
            'status' => (string) ($event['event'] ?? 'Update'),
            'activity' => trim((string) ($event['remarks'] ?? '')) ?: (string) ($event['event'] ?? 'Tracking update'),
            'location' => (string) ($event['office'] ?? ''),
        ], $events);

        return [
            'success' => true,
            'status' => empty($events) ? 'AWAITING PICKUP' : 'IN TRANSIT',
            'is_awaiting_confirmation' => empty($events),
            'current_status_text' => empty($events)
                ? 'Awaiting physical scan at India Post facility.'
                : (string) ($events[0]['event'] ?? 'Consignment recorded'),
            'courier_name' => 'India Post',
            'expected_date' => null,
            'tracking_url' => self::TRACKING_URL,
            'activities' => $activities,
            'booking_details' => $record['booking_details'] ?? [],
        ];
    }

    private function normalizePhone(mixed $phone): string
    {
        $digits = preg_replace('/\D/', '', (string) $phone);
        if (strlen($digits) === 12 && str_starts_with($digits, '91')) {
            $digits = substr($digits, 2);
        } elseif (strlen($digits) === 11 && str_starts_with($digits, '0')) {
            $digits = substr($digits, 1);
        } elseif (strlen($digits) > 10) {
            $digits = substr($digits, -10);
        }
        return $digits;
    }

    /**
     * Draw the next unused barcode from the authorized India Post allocation pool.
     * Never invents or synthesizes random barcodes.
     */
    public function drawAllocatedBarcode(): string
    {
        $candidates = IndiaPostBarcode::where('status', IndiaPostBarcode::STATUS_AVAILABLE)
            ->orderBy('id', 'asc')
            ->get();

        foreach ($candidates as $item) {
            $usedElsewhere = IndiaPostBooking::where('barcode_no', $item->barcode_no)->exists()
                || Shipment::where('awb_code', $item->barcode_no)->exists();
            if (!$usedElsewhere) {
                return $item->barcode_no;
            }
            // Reconcile stale AVAILABLE row if already present in bookings/shipments
            $item->update(['status' => IndiaPostBarcode::STATUS_USED, 'used_at' => now()]);
        }

        throw new RuntimeException(
            'No authorized India Post barcodes available in the allocation pool. Import India Post-supplied barcodes under Settings → India Post or enter an allocated barcode manually.'
        );
    }

    /**
     * Mark a pooled India Post barcode as USED once accepted by booking API.
     */
    public function markBarcodeUsed(string $barcode, ?int $bookingId = null): void
    {
        $code = strtoupper(trim($barcode));
        IndiaPostBarcode::where('barcode_no', $code)->update([
            'status' => IndiaPostBarcode::STATUS_USED,
            'booking_id' => $bookingId,
            'used_at' => now(),
        ]);
    }

    /**
     * Validate a barcode as either present in the authorized allocation pool or compliant with UPU S10 check digit.
     */
    public function isAuthorizedOrValidBarcode(string $barcode): bool
    {
        $code = strtoupper(trim($barcode));
        if (IndiaPostBooking::isValidBarcode($code)) {
            return true;
        }
        return IndiaPostBarcode::where('barcode_no', $code)->exists()
            && preg_match('/^[A-Z0-9]{5,50}$/', $code) === 1;
    }

    private function formatPickupDate(mixed $date): string
    {
        $raw = trim((string) $date);
        try {
            $dt = $raw !== '' ? Carbon::parse($raw) : now()->addDay()->setTime(10, 0, 0);
            if ($dt->hour === 0 && $dt->minute === 0 && $dt->second === 0) {
                $dt->setTime(10, 0, 0);
            }
            return $dt->format('m/d/Y h:i:s A');
        } catch (\Throwable) {
            return now()->addDay()->setTime(10, 0, 0)->format('m/d/Y h:i:s A');
        }
    }

    private function cut(mixed $value): string
    {
        return mb_substr(trim((string) $value), 0, 80);
    }

    private function numericText(float|int $value): string
    {
        return rtrim(rtrim(number_format((float) $value, 3, '.', ''), '0'), '.');
    }

    private function errorMessage(Response $response, string $fallback): string
    {
        $message = $response->json('message');
        if (is_string($message) && trim($message) !== '') {
            return trim($message);
        }
        return $fallback . ' (HTTP ' . $response->status() . ')';
    }

    private function authenticationErrorMessage(Response $response): string
    {
        $body = $response->json();
        if (is_array($body)) {
            foreach (['message', 'error_description', 'detail', 'error'] as $key) {
                if (isset($body[$key])) {
                    if (is_string($body[$key]) && trim($body[$key]) !== '') {
                        return trim($body[$key]) . ' (HTTP ' . $response->status() . ')';
                    }
                    if (is_array($body[$key]) && isset($body[$key]['message'])) {
                        return trim($body[$key]['message']) . ' (HTTP ' . $response->status() . ')';
                    }
                }
            }
            if (!empty($body['errors']) && is_array($body['errors'])) {
                $messages = array_map(fn ($error) => is_string($error)
                    ? $error
                    : (string) ($error['msg'] ?? $error['message'] ?? json_encode($error)), $body['errors']);
                return implode(' ', array_filter($messages)) . ' (HTTP ' . $response->status() . ')';
            }
        }
        $raw = trim(strip_tags($response->body()));
        if ($raw !== '' && strlen($raw) <= 300) {
            return $raw . ' (HTTP ' . $response->status() . ')';
        }
        return 'India Post rejected the credentials. Verify in Customer Self-Service Portal. (HTTP ' . $response->status() . ')';
    }

    private function safeResponseForLog(Response $response): mixed
    {
        $body = $response->json();
        if (is_array($body)) {
            unset($body['access_token'], $body['refresh_token'], $body['id_token']);
            if (isset($body['data']) && is_array($body['data'])) {
                unset($body['data']['access_token'], $body['data']['refresh_token'], $body['data']['id_token']);
            }
            return $body;
        }
        return mb_substr(strip_tags($response->body()), 0, 500);
    }
}
