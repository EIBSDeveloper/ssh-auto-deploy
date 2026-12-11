<?php

namespace App\Http\Controllers;

use App\Models\IndiaPostBarcode;
use App\Models\IndiaPostBooking;
use App\Models\Order;
use App\Models\Setting;
use App\Models\Shipment;
use App\Services\IndiaPostService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Validation\Rule;

class IndiaPostBookingController extends Controller
{
    protected IndiaPostService $indiaPost;

    public function __construct(IndiaPostService $indiaPost)
    {
        $this->indiaPost = $indiaPost;
    }

    /**
     * Dashboard statistics and summary.
     */
    public function dashboard()
    {
        $agg = IndiaPostBooking::query()->selectRaw("
            COUNT(*) as total_bookings,
            SUM(CASE WHEN status IN ('API_ACCEPTED', 'LABEL_GENERATED') THEN 1 ELSE 0 END) as api_accepted,
            SUM(CASE WHEN status IN ('API_ACCEPTED', 'LABEL_GENERATED', 'AWAITING_POSTAL_CONFIRMATION') THEN 1 ELSE 0 END) as awaiting_postal_confirmation,
            SUM(CASE WHEN status = 'POSTALLY_CONFIRMED' THEN 1 ELSE 0 END) as postally_confirmed,
            SUM(CASE WHEN status IN ('IN_TRANSIT', 'OUT_FOR_DELIVERY') THEN 1 ELSE 0 END) as in_transit,
            SUM(CASE WHEN status = 'DELIVERED' THEN 1 ELSE 0 END) as delivered,
            SUM(CASE WHEN status IN ('VALIDATION_FAILED', 'EXCEPTION') THEN 1 ELSE 0 END) as failed_bookings,
            COALESCE(SUM(CASE WHEN status NOT IN ('DRAFT', 'VALIDATION_FAILED') THEN final_amount ELSE 0 END), 0) as total_tariff_amount
        ")->first();

        $stats = [
            'total_bookings' => (int) ($agg->total_bookings ?? 0),
            'api_accepted' => (int) ($agg->api_accepted ?? 0),
            'awaiting_postal_confirmation' => (int) ($agg->awaiting_postal_confirmation ?? 0),
            'postally_confirmed' => (int) ($agg->postally_confirmed ?? 0),
            'in_transit' => (int) ($agg->in_transit ?? 0),
            'delivered' => (int) ($agg->delivered ?? 0),
            'failed_bookings' => (int) ($agg->failed_bookings ?? 0),
            'total_tariff_amount' => (float) ($agg->total_tariff_amount ?? 0),
        ];

        $recent = IndiaPostBooking::orderBy('id', 'desc')->limit(10)->get();
        $config = $this->indiaPost->getConfig();
        $tokenStatus = $this->indiaPost->getTokenStatus();

        return response()->json([
            'success' => true,
            'stats' => $stats,
            'recent_bookings' => $recent,
            'integration' => [
                'is_configured' => $this->indiaPost->isConfigured(),
                'customer_id' => $config['customer_id'],
                'contract_no' => $config['contract_no'],
                'facility_id' => $config['facility_id'],
                'booking_office_pin' => $config['booking_office_pin'],
                'pickup_office_id' => $config['pickup_office_id'],
                'api_url' => $config['api_url'],
                'token_status' => $tokenStatus,
            ],
        ]);
    }

    /**
     * Get default sender profile and configuration.
     */
    public function senderProfile()
    {
        $config = $this->indiaPost->getConfig();
        return response()->json([
            'success' => true,
            'data' => [
                'sender_name' => Setting::get('businessName', 'Shas Jewellery'),
                'sender_company' => Setting::get('businessName', 'Shas Jewellery'),
                'sender_mobile_no' => Setting::get('phone', '7338960563'),
                'sender_alt_contact' => Setting::get('alternatePhone', '8754360563'),
                'sender_emailid' => Setting::get('email', 'support@shasjewellery.com') ?: '',
                'sender_add_line_1' => Setting::get('address', '26/B, 1st Floor'),
                'sender_add_line_2' => Setting::get('addressLine2', 'Chairman Muthuramaiyar Road'),
                'sender_add_line_3' => Setting::get('addressLine3', 'Munichalai'),
                'sender_city' => Setting::get('city', 'Madurai'),
                'sender_state' => Setting::get('state', 'Tamil Nadu'),
                'sender_pincode' => Setting::get('pincode', '625009'),
                'booking_office_pin' => $config['booking_office_pin'],
                'pickup_office_id' => $config['pickup_office_id'],
                'facility_id' => $config['facility_id'],
                'customer_id' => $config['customer_id'],
                'contract_no' => $config['contract_no'],
                'barcode_prefix' => $config['barcode_prefix'],
            ],
        ]);
    }

    /**
     * PIN Code Validation endpoint.
     */
    public function searchPincode(Request $request)
    {
        $validated = $request->validate([
            'pincode' => 'required|digits:6',
        ]);

        try {
            $result = $this->indiaPost->searchPincode($validated['pincode']);
            return response()->json([
                'success' => true,
                'data' => $result,
            ]);
        } catch (\Throwable $e) {
            return response()->json([
                'success' => false,
                'message' => $e->getMessage(),
            ], 422);
        }
    }

    /**
     * Shipping Tariff Calculation endpoint.
     */
    public function calculateTariff(Request $request)
    {
        $validated = $request->validate([
            'article_type' => 'required|string',
            'weight' => 'required|numeric|min:1',
            'length' => 'required|numeric|min:0.5',
            'breadth' => 'required|numeric|min:0.5',
            'height' => 'required|numeric|min:0.1',
            'source_pincode' => 'required|digits:6',
            'destination_pincode' => 'required|digits:6',
            'source_office_id' => 'nullable|string',
            'destination_office_id' => 'nullable|string',
            'insurance_value' => 'nullable|numeric|min:0',
            'cod_value' => 'nullable|numeric|min:0',
            'ack' => 'nullable|boolean',
            'reg' => 'nullable|boolean',
            'otp' => 'nullable|boolean',
            'pod' => 'nullable|boolean',
        ]);

        try {
            $tariff = $this->indiaPost->calculateTariff($validated);
            return response()->json([
                'success' => true,
                'data' => $tariff,
            ]);
        } catch (\Throwable $e) {
            return response()->json([
                'success' => false,
                'message' => $e->getMessage(),
            ], 422);
        }
    }

    /**
     * Validate Barcode Format, Authorization, and Uniqueness.
     */
    public function validateBarcode(Request $request)
    {
        $validated = $request->validate([
            'barcode_no' => 'required|string|max:50',
        ]);

        $barcode = strtoupper(trim($validated['barcode_no']));
        $inPool = IndiaPostBarcode::where('barcode_no', $barcode)->exists();
        $formatValid = $this->indiaPost->isAuthorizedOrValidBarcode($barcode);
        $existsInBookings = IndiaPostBooking::where('barcode_no', $barcode)->exists();
        $existsInShipments = Shipment::where('awb_code', $barcode)->exists();

        return response()->json([
            'success' => true,
            'data' => [
                'barcode_no' => $barcode,
                'in_allocated_pool' => $inPool,
                'is_valid_format' => $formatValid,
                'is_duplicate' => $existsInBookings || $existsInShipments,
                'is_available' => $formatValid && !$existsInBookings && !$existsInShipments,
                'message' => !$formatValid
                    ? 'Invalid barcode format / check digit mismatch, and barcode is not in the authorized India Post pool.'
                    : (($existsInBookings || $existsInShipments)
                        ? 'This barcode is already used in an existing booking.'
                        : ($inPool
                            ? 'Authorized India Post pool barcode verified and available.'
                            : 'Valid 13-character S10 barcode and available.')),
            ],
        ]);
    }

    /**
     * Draw next unused barcode from the admin-imported India Post allocation pool.
     */
    public function suggestBarcode()
    {
        try {
            $barcode = $this->indiaPost->drawAllocatedBarcode();
            return response()->json([
                'success' => true,
                'barcode_no' => $barcode,
                'note' => 'Drawn from authorized India Post allocated barcode pool.',
            ]);
        } catch (\Throwable $e) {
            return response()->json([
                'success' => false,
                'message' => $e->getMessage(),
            ], 422);
        }
    }

    /**
     * List allocated barcodes in the authorized pool along with summary counts.
     */
    public function listBarcodes()
    {
        $stats = [
            'total' => IndiaPostBarcode::count(),
            'available' => IndiaPostBarcode::where('status', IndiaPostBarcode::STATUS_AVAILABLE)->count(),
            'used' => IndiaPostBarcode::where('status', IndiaPostBarcode::STATUS_USED)->count(),
        ];

        $items = IndiaPostBarcode::orderByRaw("CASE WHEN status = 'AVAILABLE' THEN 0 ELSE 1 END")
            ->orderBy('id', 'asc')
            ->limit(200)
            ->get();

        return response()->json([
            'success' => true,
            'stats' => $stats,
            'data' => $items,
        ]);
    }

    /**
     * Import authorized India Post barcodes supplied via Customer Self Service portal / booking office.
     */
    public function importBarcodes(Request $request)
    {
        $validated = $request->validate([
            'barcodes' => 'required',
            'series_label' => 'nullable|string|max:100',
        ]);

        $rawInput = $validated['barcodes'];
        $tokens = is_array($rawInput)
            ? $rawInput
            : preg_split('/[\s,;]+/', (string) $rawInput, -1, PREG_SPLIT_NO_EMPTY);

        $imported = 0;
        $skipped = 0;
        $invalid = [];

        foreach ($tokens as $token) {
            $code = strtoupper(trim((string) $token));
            if ($code === '') {
                continue;
            }
            if (preg_match('/^[A-Z0-9]{5,50}$/', $code) !== 1) {
                $invalid[] = $code;
                continue;
            }

            $alreadyExists = IndiaPostBarcode::where('barcode_no', $code)->exists()
                || IndiaPostBooking::where('barcode_no', $code)->exists()
                || Shipment::where('awb_code', $code)->exists();

            if ($alreadyExists) {
                $skipped++;
                continue;
            }

            IndiaPostBarcode::create([
                'barcode_no' => $code,
                'series_label' => $validated['series_label'] ?? ('Imported ' . date('Y-m-d')),
                'status' => IndiaPostBarcode::STATUS_AVAILABLE,
                'created_by' => $request->user()?->id,
            ]);
            $imported++;
        }

        return response()->json([
            'success' => $imported > 0 || $skipped > 0,
            'message' => "Imported {$imported} allocated barcode(s). Skipped {$skipped} duplicate(s)."
                . (count($invalid) > 0 ? ' Rejected ' . count($invalid) . ' invalid token(s).' : ''),
            'imported_count' => $imported,
            'skipped_count' => $skipped,
            'invalid_tokens' => $invalid,
        ], ($imported === 0 && count($invalid) > 0) ? 422 : 200);
    }

    /**
     * Remove an unused allocated barcode from the pool.
     */
    public function deleteBarcode($id)
    {
        $barcode = IndiaPostBarcode::findOrFail($id);
        if ($barcode->status === IndiaPostBarcode::STATUS_USED) {
            return response()->json([
                'success' => false,
                'message' => 'Cannot delete a barcode that has already been used in a booking.',
            ], 422);
        }
        $barcode->delete();
        return response()->json(['success' => true, 'message' => 'Barcode removed from pool.']);
    }

    /**
     * List Booking History with filtering and search.
     */
    public function index(Request $request)
    {
        $query = IndiaPostBooking::with(['order', 'shipment'])->orderBy('id', 'desc');

        if ($request->filled('status') && $request->status !== 'ALL') {
            $status = $request->status;
            if ($status === 'AWAITING_CONFIRMATION') {
                $query->whereIn('status', [
                    IndiaPostBooking::STATUS_API_ACCEPTED,
                    IndiaPostBooking::STATUS_LABEL_GENERATED,
                    IndiaPostBooking::STATUS_AWAITING_POSTAL_CONFIRMATION,
                ]);
            } elseif ($status === 'FAILED') {
                $query->whereIn('status', [
                    IndiaPostBooking::STATUS_VALIDATION_FAILED,
                    IndiaPostBooking::STATUS_EXCEPTION,
                ]);
            } else {
                $query->where('status', $status);
            }
        }

        if ($request->filled('article_type') && $request->article_type !== 'ALL') {
            $query->where('article_type', $request->article_type);
        }

        if ($request->filled('search')) {
            $s = trim($request->search);
            $query->where(function ($q) use ($s) {
                $q->where('barcode_no', 'like', "%{$s}%")
                    ->orWhere('booking_ref_no', 'like', "%{$s}%")
                    ->orWhere('batch_id', 'like', "%{$s}%")
                    ->orWhere('receiver_name', 'like', "%{$s}%")
                    ->orWhere('receiver_mobile_no', 'like', "%{$s}%")
                    ->orWhere('receiver_pincode', 'like', "%{$s}%")
                    ->orWhere('order_no', 'like', "%{$s}%");
            });
        }

        $bookings = $query->paginate((int) ($request->per_page ?? 25));

        return response()->json([
            'success' => true,
            'data' => $bookings,
        ]);
    }

    /**
     * Show detailed booking view.
     */
    public function show($id)
    {
        $booking = IndiaPostBooking::with(['order', 'shipment'])
            ->where('id', $id)
            ->orWhere('booking_ref_no', $id)
            ->orWhere('barcode_no', $id)
            ->first();

        if (!$booking) {
            return response()->json(['success' => false, 'message' => 'Booking not found.'], 404);
        }

        return response()->json([
            'success' => true,
            'data' => $booking,
        ]);
    }

    /**
     * Create and submit single booking to India Post.
     */
    public function store(Request $request)
    {
        $validated = $request->validate([
            'order_id' => 'nullable|integer',
            'order_no' => 'nullable|string|max:50',
            'barcode_no' => 'required|string|max:30',
            'article_type' => ['required', Rule::in([
                'SP_INLAND_DOC', 'SP_INLAND_PARCEL', 'BUSINESS_PARCEL',
                '24_SPEEDPOST_DOC', '48_SPEEDPOST_DOC', '24_SPP_PARSPL',
            ])],
            'shape_of_article' => ['required', Rule::in(['DOC', 'NROL', 'ROLL'])],
            'weight' => 'required|numeric|min:1',
            'length' => 'required|numeric|min:0.5',
            'breadth' => 'required|numeric|min:0.5',
            'height' => 'required|numeric|min:0.1',
            'pickup_or_dropoff' => ['required', Rule::in(['dropoff', 'pickup'])],
            'pickup_dropoff_office_id' => 'nullable|string|max:30',
            'pickup_details' => 'nullable|array',
            'sender_name' => 'required|string|max:100',
            'sender_company' => 'nullable|string|max:100',
            'sender_mobile_no' => ['required', 'regex:/^[6-9]\d{9}$/'],
            'sender_alt_contact' => 'nullable|string|max:20',
            'sender_emailid' => 'nullable|email|max:120',
            'sender_add_line_1' => 'required|string|max:120',
            'sender_add_line_2' => 'nullable|string|max:120',
            'sender_add_line_3' => 'nullable|string|max:120',
            'sender_city' => 'required|string|max:60',
            'sender_state' => 'required|string|max:60',
            'sender_pincode' => 'required|digits:6',
            'receiver_name' => 'required|string|max:100',
            'receiver_company' => 'nullable|string|max:100',
            'receiver_mobile_no' => ['required', 'regex:/^[6-9]\d{9}$/'],
            'receiver_alt_contact' => 'nullable|string|max:20',
            'receiver_emailid' => 'nullable|email|max:120',
            'receiver_add_line_1' => 'required|string|max:120',
            'receiver_add_line_2' => 'nullable|string|max:120',
            'receiver_add_line_3' => 'nullable|string|max:120',
            'receiver_city' => 'required|string|max:60',
            'receiver_state' => 'required|string|max:60',
            'receiver_pincode' => 'required|digits:6',
            'destination_office_id' => 'nullable|string|max:30',
            'destination_office_name' => 'nullable|string|max:100',
            'cod' => 'boolean',
            'cod_amount' => 'nullable|numeric|min:0',
            'insurance' => 'boolean',
            'insurance_amount' => 'nullable|numeric|min:0',
            'ack' => 'boolean',
            'reg' => 'boolean',
            'otp' => 'boolean',
            'delivery_instruction' => 'nullable|string|max:200',
            'tariff_breakdown' => 'nullable|array',
            'label_size' => ['nullable', Rule::in(['A6', 'A7'])],
            'auto_generate_label' => 'nullable|boolean',
        ]);

        $barcode = strtoupper(trim($validated['barcode_no']));
        if (!$this->indiaPost->isAuthorizedOrValidBarcode($barcode)) {
            return response()->json([
                'success' => false,
                'message' => 'Invalid S10 India Post barcode format/check digit or not found in authorized barcode pool.',
            ], 422);
        }

        if (IndiaPostBooking::where('barcode_no', $barcode)->exists()) {
            return response()->json([
                'success' => false,
                'message' => "Duplicate barcode detected: {$barcode} is already registered in the database.",
            ], 422);
        }

        if ($ruleError = $this->validateBookingBusinessRules($validated)) {
            return response()->json(['success' => false, 'message' => $ruleError], 422);
        }

        // Force OTP for 24_SPP_PARSPL
        if ($validated['article_type'] === '24_SPP_PARSPL') {
            $validated['otp'] = true;
        }

        $config = $this->indiaPost->getConfig();
        $volumetric = round(($validated['length'] * $validated['breadth'] * $validated['height']) / 5, 2);
        $chargeable = max($validated['weight'], $volumetric);
        $tariff = $validated['tariff_breakdown'] ?? [];

        $booking = DB::transaction(function () use ($validated, $barcode, $config, $volumetric, $chargeable, $tariff, $request) {
            $refNo = 'IP-' . date('Ymd') . '-' . strtoupper(substr(uniqid(), -5));

            return IndiaPostBooking::create([
                'booking_ref_no' => $refNo,
                'order_id' => $validated['order_id'] ?? null,
                'order_no' => $validated['order_no'] ?? null,
                'customer_id' => $config['customer_id'],
                'contract_id' => $config['contract_no'],
                'barcode_no' => $barcode,
                'article_type' => $validated['article_type'],
                'shape_of_article' => $validated['shape_of_article'],
                'weight' => $validated['weight'],
                'length' => $validated['length'],
                'breadth' => $validated['breadth'],
                'height' => $validated['height'],
                'volumetric_weight' => $volumetric,
                'chargeable_weight' => $chargeable,
                'pickup_or_dropoff' => $validated['pickup_or_dropoff'],
                'pickup_dropoff_office_id' => $validated['pickup_dropoff_office_id'] ?? $config['pickup_office_id'],
                'pickup_details' => $validated['pickup_details'] ?? null,
                'sender_name' => $validated['sender_name'],
                'sender_company' => $validated['sender_company'] ?? $validated['sender_name'],
                'sender_mobile_no' => $validated['sender_mobile_no'],
                'sender_alt_contact' => $validated['sender_alt_contact'] ?? $validated['sender_mobile_no'],
                'sender_emailid' => $validated['sender_emailid'] ?? '',
                'sender_add_line_1' => $validated['sender_add_line_1'],
                'sender_add_line_2' => $validated['sender_add_line_2'] ?? '',
                'sender_add_line_3' => $validated['sender_add_line_3'] ?? '',
                'sender_city' => $validated['sender_city'],
                'sender_state' => $validated['sender_state'],
                'sender_pincode' => $validated['sender_pincode'],
                'receiver_name' => $validated['receiver_name'],
                'receiver_company' => $validated['receiver_company'] ?? $validated['receiver_name'],
                'receiver_mobile_no' => $validated['receiver_mobile_no'],
                'receiver_alt_contact' => $validated['receiver_alt_contact'] ?? $validated['receiver_mobile_no'],
                'receiver_emailid' => $validated['receiver_emailid'] ?? '',
                'receiver_add_line_1' => $validated['receiver_add_line_1'],
                'receiver_add_line_2' => $validated['receiver_add_line_2'] ?? '',
                'receiver_add_line_3' => $validated['receiver_add_line_3'] ?? '',
                'receiver_city' => $validated['receiver_city'],
                'receiver_state' => $validated['receiver_state'],
                'receiver_pincode' => $validated['receiver_pincode'],
                'destination_office_id' => $validated['destination_office_id'] ?? null,
                'destination_office_name' => $validated['destination_office_name'] ?? null,
                'cod' => (bool) ($validated['cod'] ?? false),
                'cod_amount' => (float) ($validated['cod_amount'] ?? 0),
                'insurance' => (bool) ($validated['insurance'] ?? false),
                'insurance_amount' => (float) ($validated['insurance_amount'] ?? 0),
                'ack' => (bool) ($validated['ack'] ?? false),
                'reg' => (bool) ($validated['reg'] ?? false),
                'otp' => (bool) ($validated['otp'] ?? false),
                'delivery_instruction' => $validated['delivery_instruction'] ?? null,
                'bulk_reference' => !empty($validated['order_no']) ? ('ORD-' . $validated['order_no']) : $refNo,
                'base_tariff' => (float) ($tariff['base_tariff'] ?? 0),
                'cgst' => (float) ($tariff['cgst'] ?? 0),
                'sgst' => (float) ($tariff['sgst'] ?? 0),
                'igst' => (float) ($tariff['igst'] ?? 0),
                'total_tax' => (float) ($tariff['total_tax'] ?? 0),
                'vas_charges' => (float) ($tariff['vas_charges'] ?? 0),
                'cod_charges' => (float) ($tariff['cod_charges'] ?? 0),
                'insurance_charges' => (float) ($tariff['insurance_charges'] ?? 0),
                'final_amount' => (float) ($tariff['final_amount'] ?? 0),
                'tariff_breakdown' => $tariff,
                'status' => IndiaPostBooking::STATUS_SUBMITTING,
                'label_size' => $validated['label_size'] ?? 'A6',
                'created_by' => $request->user()?->id,
            ]);
        });

        // Format and submit to India Post API
        $articlePayload = $this->indiaPost->formatArticlePayload($validated + ['barcode_no' => $barcode, 'bulk_reference' => $booking->bulk_reference]);
        $submission = $this->indiaPost->submitArticles([$articlePayload]);

        // Process valid_articles and error_articles independently!
        $validMatch = collect($submission['valid_articles'])->firstWhere('barcode_no', $barcode);
        $errorMatch = collect($submission['error_articles'])->firstWhere('barcode_no', $barcode);

        if ($validMatch) {
            $calculatedTariff = (float) ($validMatch['calculated_tariff'] ?? $booking->final_amount);
            $booking->update([
                'status' => IndiaPostBooking::STATUS_API_ACCEPTED,
                'status_note' => 'Consignment accepted by India Post Booking API. Pending label generation and physical postal scan.',
                'batch_id' => $submission['batch_id'],
                'correlation_id' => $submission['correlation_id'],
                'mail_booking_dom_id' => $submission['mail_booking_dom_id'],
                'offset_number' => (string) ($validMatch['offset_number'] ?? ''),
                'block_number' => (int) ($validMatch['block_number'] ?? 0),
                'final_amount' => $calculatedTariff > 0 ? $calculatedTariff : $booking->final_amount,
                'api_response' => $submission['raw'] ?? $submission,
            ]);

            $this->indiaPost->markBarcodeUsed($barcode, $booking->id);

            // Auto generate label if requested (default true)
            $labelRes = null;
            if ($request->boolean('auto_generate_label', true)) {
                $labelRes = $this->indiaPost->createDomesticShippingLabel($booking, $booking->label_size);
            }

            // Link to order shipment if order_id was passed
            if ($booking->order_id) {
                $this->syncToOrderShipment($booking);
            }

            return response()->json([
                'success' => true,
                'message' => 'Booking accepted by India Post API.',
                'data' => $booking->fresh(),
                'label_result' => $labelRes,
            ], 201);
        }

        // Validation failed or rejected
        $errors = $errorMatch['errors'] ?? [$submission['message'] ?? 'India Post validation failed.'];
        $booking->update([
            'status' => IndiaPostBooking::STATUS_VALIDATION_FAILED,
            'status_note' => 'India Post rejected the booking payload. Please review validation errors and retry.',
            'batch_id' => $submission['batch_id'] ?: null,
            'correlation_id' => $submission['correlation_id'] ?: null,
            'validation_errors' => $errors,
            'api_response' => $submission['raw'] ?? $submission,
        ]);

        return response()->json([
            'success' => false,
            'message' => 'India Post rejected article validation.',
            'errors' => $errors,
            'data' => $booking->fresh(),
        ], 422);
    }

    /**
     * Retry a failed booking without recreating or duplicating accepted ones.
     */
    public function retry($id, Request $request)
    {
        $booking = IndiaPostBooking::findOrFail($id);

        if (!in_array($booking->status, [
            IndiaPostBooking::STATUS_DRAFT,
            IndiaPostBooking::STATUS_VALIDATION_FAILED,
            IndiaPostBooking::STATUS_EXCEPTION,
        ])) {
            return response()->json([
                'success' => false,
                'message' => 'Cannot retry a booking that has already been accepted by India Post (Status: ' . $booking->status . ').',
            ], 400);
        }

        // Allow updating fields before retrying
        $updatable = $request->only([
            'barcode_no', 'article_type', 'shape_of_article', 'weight', 'length', 'breadth', 'height',
            'pickup_or_dropoff', 'pickup_dropoff_office_id', 'pickup_details',
            'receiver_name', 'receiver_mobile_no', 'receiver_emailid', 'receiver_add_line_1', 'receiver_add_line_2',
            'receiver_add_line_3', 'receiver_city', 'receiver_state', 'receiver_pincode',
            'destination_office_id', 'destination_office_name', 'delivery_instruction',
            'cod', 'cod_amount', 'insurance', 'insurance_amount', 'ack', 'reg', 'otp',
        ]);

        if (isset($updatable['barcode_no'])) {
            $newBarcode = strtoupper(trim($updatable['barcode_no']));
            if (!$this->indiaPost->isAuthorizedOrValidBarcode($newBarcode)) {
                return response()->json(['success' => false, 'message' => 'Invalid barcode format/check digit.'], 422);
            }
            if ($newBarcode !== $booking->barcode_no && IndiaPostBooking::where('barcode_no', $newBarcode)->exists()) {
                return response()->json(['success' => false, 'message' => 'Duplicate barcode.'], 422);
            }
            $updatable['barcode_no'] = $newBarcode;
        }

        $mergedForRules = array_merge($booking->toArray(), $updatable);
        if ($ruleError = $this->validateBookingBusinessRules($mergedForRules)) {
            return response()->json(['success' => false, 'message' => $ruleError], 422);
        }
        if ($mergedForRules['article_type'] === '24_SPP_PARSPL') {
            $updatable['otp'] = true;
        }

        if (isset($updatable['length'], $updatable['breadth'], $updatable['height']) || isset($updatable['weight'])) {
            $l = (float) ($updatable['length'] ?? $booking->length);
            $b = (float) ($updatable['breadth'] ?? $booking->breadth);
            $h = (float) ($updatable['height'] ?? $booking->height);
            $w = (float) ($updatable['weight'] ?? $booking->weight);
            $vol = round(($l * $b * $h) / 5, 2);
            $updatable['volumetric_weight'] = $vol;
            $updatable['chargeable_weight'] = max($w, $vol);
        }

        $booking->update(array_merge($updatable, [
            'status' => IndiaPostBooking::STATUS_SUBMITTING,
            'validation_errors' => null,
        ]));

        $payload = $this->indiaPost->formatArticlePayload($booking->fresh()->toArray());
        $submission = $this->indiaPost->submitArticles([$payload]);

        $validMatch = collect($submission['valid_articles'])->firstWhere('barcode_no', $booking->barcode_no);
        $errorMatch = collect($submission['error_articles'])->firstWhere('barcode_no', $booking->barcode_no);

        if ($validMatch) {
            $calculatedTariff = (float) ($validMatch['calculated_tariff'] ?? $booking->final_amount);
            $booking->update([
                'status' => IndiaPostBooking::STATUS_API_ACCEPTED,
                'status_note' => 'Retry accepted by India Post API.',
                'batch_id' => $submission['batch_id'],
                'correlation_id' => $submission['correlation_id'],
                'mail_booking_dom_id' => $submission['mail_booking_dom_id'],
                'offset_number' => (string) ($validMatch['offset_number'] ?? ''),
                'block_number' => (int) ($validMatch['block_number'] ?? 0),
                'final_amount' => $calculatedTariff > 0 ? $calculatedTariff : $booking->final_amount,
                'api_response' => $submission['raw'] ?? $submission,
                'validation_errors' => null,
            ]);

            $this->indiaPost->markBarcodeUsed($booking->barcode_no, $booking->id);
            $labelRes = $this->indiaPost->createDomesticShippingLabel($booking, $booking->label_size);
            if ($booking->order_id) {
                $this->syncToOrderShipment($booking->fresh());
            }

            return response()->json([
                'success' => true,
                'message' => 'Booking retry succeeded and accepted by India Post.',
                'data' => $booking->fresh(),
                'label_result' => $labelRes,
            ]);
        }

        $errors = $errorMatch['errors'] ?? [$submission['message'] ?? 'Retry validation failed.'];
        $booking->update([
            'status' => IndiaPostBooking::STATUS_VALIDATION_FAILED,
            'validation_errors' => $errors,
            'api_response' => $submission['raw'] ?? $submission,
        ]);

        return response()->json([
            'success' => false,
            'message' => 'Retry failed validation.',
            'errors' => $errors,
            'data' => $booking->fresh(),
        ], 422);
    }

    /**
     * Bulk Booking endpoint for validated CSV/JSON batches.
     * Processes valid_articles and error_articles independently.
     */
    public function bulkStore(Request $request)
    {
        $validated = $request->validate([
            'articles' => 'required|array|min:1|max:5000',
            'articles.*.barcode_no' => 'required|string|max:30',
            'articles.*.article_type' => 'required|string',
            'articles.*.weight' => 'required|numeric|min:1',
            'articles.*.receiver_name' => 'required|string',
            'articles.*.receiver_mobile_no' => 'required|string',
            'articles.*.receiver_add_line_1' => 'required|string',
            'articles.*.receiver_city' => 'required|string',
            'articles.*.receiver_state' => 'required|string',
            'articles.*.receiver_pincode' => 'required|digits:6',
        ]);

        $config = $this->indiaPost->getConfig();
        $senderDefaults = [
            'sender_name' => Setting::get('businessName', 'Shas Jewellery'),
            'sender_company' => Setting::get('businessName', 'Shas Jewellery'),
            'sender_mobile_no' => Setting::get('phone', '7338960563'),
            'sender_alt_contact' => Setting::get('alternatePhone', '8754360563'),
            'sender_emailid' => Setting::get('email', 'support@shasjewellery.com') ?: '',
            'sender_add_line_1' => Setting::get('address', '26/B, 1st Floor'),
            'sender_add_line_2' => Setting::get('addressLine2', 'Chairman Muthuramaiyar Road'),
            'sender_add_line_3' => Setting::get('addressLine3', 'Munichalai'),
            'sender_city' => Setting::get('city', 'Madurai'),
            'sender_state' => Setting::get('state', 'Tamil Nadu'),
            'sender_pincode' => Setting::get('pincode', '625009'),
        ];

        $toSubmit = [];
        $localErrors = [];
        $seenBarcodes = [];
        $bookingsMap = [];

        foreach ($validated['articles'] as $idx => $row) {
            $barcode = strtoupper(trim($row['barcode_no']));

            if (in_array($barcode, $seenBarcodes)) {
                $localErrors[] = ['index' => $idx, 'barcode_no' => $barcode, 'errors' => ['Duplicate barcode inside batch.']];
                continue;
            }
            $seenBarcodes[] = $barcode;

            if (!$this->indiaPost->isAuthorizedOrValidBarcode($barcode)) {
                $localErrors[] = ['index' => $idx, 'barcode_no' => $barcode, 'errors' => ['Invalid S10 barcode format or not in authorized pool.']];
                continue;
            }

            if (IndiaPostBooking::where('barcode_no', $barcode)->exists()) {
                $localErrors[] = ['index' => $idx, 'barcode_no' => $barcode, 'errors' => ['Barcode already exists in database.']];
                continue;
            }

            $merged = array_merge($senderDefaults, $row, ['barcode_no' => $barcode]);
            $formatted = $this->indiaPost->formatArticlePayload($merged);
            $toSubmit[] = $formatted;

            $volumetric = round((($merged['length'] ?? 15) * ($merged['breadth'] ?? 10) * ($merged['height'] ?? 2)) / 5, 2);

            $booking = IndiaPostBooking::create([
                'booking_ref_no' => 'IP-' . date('Ymd') . '-' . strtoupper(substr(uniqid(), -5)),
                'customer_id' => $config['customer_id'],
                'contract_id' => $config['contract_no'],
                'barcode_no' => $barcode,
                'article_type' => $formatted['article_type'],
                'shape_of_article' => $formatted['shape_of_article'],
                'weight' => $formatted['physical_weight'],
                'length' => (float) $formatted['length'],
                'breadth' => (float) $formatted['breadth_diameter'],
                'height' => (float) $formatted['height'],
                'volumetric_weight' => $volumetric,
                'chargeable_weight' => max($formatted['physical_weight'], $volumetric),
                'pickup_or_dropoff' => $formatted['pickup_or_dropoff'],
                'pickup_dropoff_office_id' => $formatted['pickup_dropoff_office_id'],
                'sender_name' => $formatted['sender_name'],
                'sender_company' => $formatted['sender_company'],
                'sender_mobile_no' => $formatted['sender_mobile_no'],
                'sender_alt_contact' => $formatted['sender_alt_contact'],
                'sender_emailid' => $formatted['sender_emailid'],
                'sender_add_line_1' => $formatted['sender_add_line_1'],
                'sender_add_line_2' => $formatted['sender_add_line_2'],
                'sender_add_line_3' => $formatted['sender_add_line_3'],
                'sender_city' => $formatted['sender_city'],
                'sender_state' => $formatted['sender_state'],
                'sender_pincode' => $formatted['sender_pincode'],
                'receiver_name' => $formatted['receiver_name'],
                'receiver_company' => $formatted['receiver_company'],
                'receiver_mobile_no' => $formatted['receiver_mobile_no'],
                'receiver_alt_contact' => $formatted['receiver_alt_contact'],
                'receiver_emailid' => $formatted['receiver_emailid'],
                'receiver_add_line_1' => $formatted['receiver_add_line_1'],
                'receiver_add_line_2' => $formatted['receiver_add_line_2'],
                'receiver_add_line_3' => $formatted['receiver_add_line_3'],
                'receiver_city' => $formatted['receiver_city'],
                'receiver_state' => $formatted['receiver_state'],
                'receiver_pincode' => $formatted['receiver_pincode'],
                'cod' => !empty($formatted['codr_cod']),
                'cod_amount' => (float) ($formatted['value_for_codr_cod'] ?: 0),
                'insurance' => !empty($formatted['insurance_type']),
                'insurance_amount' => (float) ($formatted['value_of_insurance'] ?: 0),
                'ack' => $formatted['ack'] === 'TRUE',
                'reg' => $formatted['reg'] === 'TRUE',
                'otp' => $formatted['otp'] === 'TRUE',
                'bulk_reference' => $formatted['bulk_reference'],
                'status' => IndiaPostBooking::STATUS_SUBMITTING,
                'created_by' => $request->user()?->id,
            ]);

            $bookingsMap[$barcode] = $booking;
        }

        if (empty($toSubmit)) {
            return response()->json([
                'success' => false,
                'message' => 'No valid articles to submit after pre-validation.',
                'local_errors' => $localErrors,
            ], 422);
        }

        $submission = (count($toSubmit) > 50 || $request->boolean('use_file_endpoint', false))
            ? $this->indiaPost->submitArticlesFile($toSubmit)
            : $this->indiaPost->submitArticles($toSubmit);

        $acceptedResults = [];
        $rejectedResults = $localErrors;

        foreach ($submission['valid_articles'] as $valid) {
            $bCode = strtoupper(trim((string) ($valid['barcode_no'] ?? '')));
            if (isset($bookingsMap[$bCode])) {
                $booking = $bookingsMap[$bCode];
                $booking->update([
                    'status' => IndiaPostBooking::STATUS_API_ACCEPTED,
                    'status_note' => 'Batch item accepted by India Post API.',
                    'batch_id' => $submission['batch_id'],
                    'correlation_id' => $submission['correlation_id'],
                    'mail_booking_dom_id' => $submission['mail_booking_dom_id'],
                    'offset_number' => (string) ($valid['offset_number'] ?? ''),
                    'block_number' => (int) ($valid['block_number'] ?? 0),
                    'final_amount' => (float) ($valid['calculated_tariff'] ?? 0),
                    'api_response' => $submission['raw'] ?? $submission,
                ]);
                $this->indiaPost->markBarcodeUsed($bCode, $booking->id);
                $this->indiaPost->createDomesticShippingLabel($booking, 'A6');
                $acceptedResults[] = $booking->fresh();
            }
        }

        foreach ($submission['error_articles'] as $err) {
            $bCode = strtoupper(trim((string) ($err['barcode_no'] ?? '')));
            if (isset($bookingsMap[$bCode])) {
                $booking = $bookingsMap[$bCode];
                $errors = $err['errors'] ?? ['Validation failed'];
                $booking->update([
                    'status' => IndiaPostBooking::STATUS_VALIDATION_FAILED,
                    'validation_errors' => $errors,
                    'batch_id' => $submission['batch_id'] ?: null,
                    'correlation_id' => $submission['correlation_id'] ?: null,
                    'api_response' => $submission['raw'] ?? $submission,
                ]);
                $rejectedResults[] = [
                    'barcode_no' => $bCode,
                    'booking_id' => $booking->id,
                    'errors' => $errors,
                ];
            }
        }

        return response()->json([
            'success' => count($acceptedResults) > 0,
            'message' => sprintf(
                'Processed batch: %d accepted, %d failed.',
                count($acceptedResults),
                count($rejectedResults)
            ),
            'batch_id' => $submission['batch_id'],
            'correlation_id' => $submission['correlation_id'],
            'accepted_count' => count($acceptedResults),
            'rejected_count' => count($rejectedResults),
            'accepted_articles' => $acceptedResults,
            'rejected_articles' => $rejectedResults,
        ]);
    }

    /**
     * Generate/Regenerate Label PDF.
     */
    public function generateLabel($id, Request $request)
    {
        $booking = IndiaPostBooking::findOrFail($id);
        $size = $request->input('size', $booking->label_size ?: 'A6');
        $result = $this->indiaPost->createDomesticShippingLabel($booking, $size);

        return response()->json($result, $result['success'] ? 200 : 422);
    }

    /**
     * Synchronize single booking tracking.
     */
    public function syncTracking($id)
    {
        $booking = IndiaPostBooking::findOrFail($id);
        $result = $this->indiaPost->syncTrackingForBooking($booking);

        return response()->json([
            'success' => $result['success'],
            'message' => $result['message'] ?? '',
            'data' => $booking->fresh(),
            'sync_result' => $result,
        ], $result['success'] ? 200 : 422);
    }

    /**
     * Batch synchronize all pending/in-transit bookings respecting rate limits and retry schedule.
     */
    public function syncAll(Request $request)
    {
        $force = $request->boolean('force', false);

        $query = IndiaPostBooking::whereIn('status', [
            IndiaPostBooking::STATUS_API_ACCEPTED,
            IndiaPostBooking::STATUS_LABEL_GENERATED,
            IndiaPostBooking::STATUS_AWAITING_POSTAL_CONFIRMATION,
            IndiaPostBooking::STATUS_POSTALLY_CONFIRMED,
            IndiaPostBooking::STATUS_IN_TRANSIT,
            IndiaPostBooking::STATUS_OUT_FOR_DELIVERY,
        ]);

        if (!$force) {
            $query->where(function ($q) {
                $q->whereNull('next_sync_retry_at')
                    ->orWhere('next_sync_retry_at', '<=', now());
            });
        }

        $bookings = $query->orderBy('last_synced_at', 'asc')->limit(20)->get();
        $updated = 0;
        $awaiting = 0;

        foreach ($bookings as $booking) {
            $res = $this->indiaPost->syncTrackingForBooking($booking);
            if ($res['success']) {
                $updated++;
                if (!empty($res['is_awaiting_confirmation'])) {
                    $awaiting++;
                }
            }
        }

        return response()->json([
            'success' => true,
            'message' => "Synchronized {$updated} booking(s) ({$awaiting} awaiting physical postal confirmation).",
            'synced_count' => $updated,
            'awaiting_confirmation_count' => $awaiting,
        ]);
    }

    /**
     * Stream or download label PDF directly.
     */
    public function downloadLabel($id)
    {
        $booking = IndiaPostBooking::findOrFail($id);
        $path = 'indiapost-labels/' . $booking->barcode_no . '.pdf';

        if (!\Illuminate\Support\Facades\Storage::disk('public')->exists($path)) {
            // Try generating it on demand if accepted
            $res = $this->indiaPost->createDomesticShippingLabel($booking, $booking->label_size ?: 'A6');
            if (!$res['success'] || !\Illuminate\Support\Facades\Storage::disk('public')->exists($path)) {
                return response()->json([
                    'success' => false,
                    'message' => $res['message'] ?? 'Label PDF not found.',
                ], 404);
            }
        }

        $content = \Illuminate\Support\Facades\Storage::disk('public')->get($path);
        return response($content, 200, [
            'Content-Type' => 'application/pdf',
            'Content-Disposition' => 'inline; filename="label-' . $booking->barcode_no . '.pdf"',
        ]);
    }

    private function validateBookingBusinessRules(array $data): ?string
    {
        $type = strtoupper(trim((string) ($data['article_type'] ?? '')));
        $shape = strtoupper(trim((string) ($data['shape_of_article'] ?? '')));
        $length = (float) ($data['length'] ?? 0);
        $breadth = (float) ($data['breadth'] ?? 0);
        $height = (float) ($data['height'] ?? 0);
        $pickupOrDropoff = strtolower(trim((string) ($data['pickup_or_dropoff'] ?? 'dropoff')));

        if ($type === 'BUSINESS_PARCEL' && !in_array($shape, ['NROL', 'ROLL'])) {
            return 'For Business Parcel, shape_of_article must be NROL (rectangular) or ROLL (cylindrical).';
        }

        if (!in_array($type, ['SP_INLAND_DOC', '24_SPEEDPOST_DOC', '48_SPEEDPOST_DOC'])) {
            if ($length < 14 || $breadth < 9 || $height < 1) {
                return 'Parcel dimensions must be at least 14 × 9 × 1 cm as required by India Post.';
            }
        }

        if ($pickupOrDropoff === 'pickup') {
            $p = $data['pickup_details'] ?? [];
            if (empty($p['schedule_date']) || empty($p['schedule_slot'])) {
                return 'Pickup schedule date and time slot are required for pickup bookings.';
            }
        }

        return null;
    }

    /**
     * Helper to keep legacy shipments table in sync when booking links to an Order.
     */
    private function syncToOrderShipment(IndiaPostBooking $booking): void
    {
        if (!$booking->order_id) {
            return;
        }
        $order = Order::find($booking->order_id);
        if (!$order) {
            return;
        }

        $lastShipment = Shipment::orderBy('id', 'desc')->first();
        $nextNum = $lastShipment ? ($lastShipment->id + 101) : 101;
        $shipmentNo = 'SHP-' . $nextNum;

        $shipment = Shipment::updateOrCreate(
            ['order_id' => $order->id],
            [
                'shipment_no' => $shipmentNo,
                'order_no' => $order->order_no,
                'customer_name' => $booking->receiver_name,
                'customer_phone' => $booking->receiver_mobile_no,
                'customer_email' => $booking->receiver_emailid,
                'shipping_address' => trim($booking->receiver_add_line_1 . ' ' . $booking->receiver_add_line_2),
                'city' => $booking->receiver_city,
                'state' => $booking->receiver_state,
                'pincode' => $booking->receiver_pincode,
                'courier_name' => str_contains($booking->article_type, 'SP') ? 'India Speed Post' : 'India Normal Post',
                'awb_code' => $booking->barcode_no,
                'shiprocket_order_id' => $booking->batch_id,
                'shiprocket_shipment_id' => $booking->mail_booking_dom_id,
                'tracking_url' => 'https://www.indiapost.gov.in/_layouts/15/dop.portal.tracking/trackconsignment.aspx',
                'label_url' => $booking->label_url,
                'status' => 'AWAITING PICKUP',
                'total_amount' => $booking->cod ? $booking->cod_amount : $order->total_amount,
                'payment_method' => $booking->cod ? 'COD' : 'Prepaid',
                'weight' => round($booking->weight / 1000, 3),
                'length' => $booking->length,
                'breadth' => $booking->breadth,
                'height' => $booking->height,
                'shipped_at' => now(),
            ]
        );

        $booking->update(['shipment_id' => $shipment->id]);
        $order->update([
            'shipment_id' => $shipment->id,
            'awb_code' => $booking->barcode_no,
            'tracking_url' => $shipment->tracking_url,
        ]);
    }
}
