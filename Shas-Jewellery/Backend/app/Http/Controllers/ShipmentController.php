<?php

namespace App\Http\Controllers;

use App\Models\IndiaPostBooking;
use App\Models\Order;
use App\Models\Shipment;
use App\Models\Notification;
use App\Models\Setting;
use App\Services\IndiaPostService;
use App\Services\EmailNotificationService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class ShipmentController extends Controller
{
    protected IndiaPostService $indiaPost;
    protected EmailNotificationService $emailService;

    public function __construct(IndiaPostService $indiaPost, EmailNotificationService $emailService)
    {
        $this->indiaPost = $indiaPost;
        $this->emailService = $emailService;
    }

    /**
     * Get all shipments with filters, stats, and search.
     */
    public function index(Request $request)
    {
        $query = Shipment::with('order')->orderBy('id', 'desc');

        // Status Filter
        if ($request->filled('status') && $request->status !== 'All') {
            $query->where('status', $request->status);
        }

        // Search Filter
        if ($request->filled('search')) {
            $s = trim($request->search);
            $query->where(function ($q) use ($s) {
                $q->where('shipment_no', 'like', "%{$s}%")
                    ->orWhere('order_no', 'like', "%{$s}%")
                    ->orWhere('customer_name', 'like', "%{$s}%")
                    ->orWhere('customer_phone', 'like', "%{$s}%")
                    ->orWhere('courier_name', 'like', "%{$s}%")
                    ->orWhere('awb_code', 'like', "%{$s}%");
            });
        }

        $shipments = $query->get();

        // Batch-load linked India Post booking metadata (single query)
        $shipmentIds = $shipments->pluck('id')->all();
        $awbCodes = $shipments->pluck('awb_code')->filter()->all();
        $bookingsByShipmentId = [];
        $bookingsByBarcode = [];

        if (!empty($shipmentIds) || !empty($awbCodes)) {
            $bookings = IndiaPostBooking::query()
                ->where(function ($q) use ($shipmentIds, $awbCodes) {
                    if (!empty($shipmentIds)) {
                        $q->whereIn('shipment_id', $shipmentIds);
                    }
                    if (!empty($awbCodes)) {
                        $q->orWhereIn('barcode_no', $awbCodes);
                    }
                })
                ->get([
                    'id', 'shipment_id', 'barcode_no', 'article_type', 'shape_of_article',
                    'status', 'postal_status', 'tracking_summary', 'batch_id', 'correlation_id',
                    'label_url', 'label_size', 'final_amount', 'base_tariff', 'cgst', 'sgst',
                    'total_tax', 'vas_charges', 'last_synced_at', 'validation_errors',
                ]);

            foreach ($bookings as $bk) {
                $summary = $this->formatBookingSummary($bk);
                if ($bk->shipment_id) {
                    $bookingsByShipmentId[$bk->shipment_id] = $summary;
                }
                if ($bk->barcode_no) {
                    $bookingsByBarcode[strtoupper($bk->barcode_no)] = $summary;
                }
            }
        }

        $shipments->transform(function ($s) use ($bookingsByShipmentId, $bookingsByBarcode) {
            $meta = $bookingsByShipmentId[$s->id]
                ?? ($s->awb_code ? ($bookingsByBarcode[strtoupper($s->awb_code)] ?? null) : null);
            $s->setAttribute('india_post_booking', $meta);
            return $s;
        });

        // Calculate statistics in a single SQL aggregate query
        $statsRow = Shipment::query()->selectRaw("
            COUNT(*) as total,
            SUM(CASE WHEN status = 'IN TRANSIT' THEN 1 ELSE 0 END) as in_transit,
            SUM(CASE WHEN status = 'OUT FOR DELIVERY' THEN 1 ELSE 0 END) as out_for_delivery,
            SUM(CASE WHEN status = 'DELIVERED' THEN 1 ELSE 0 END) as delivered,
            SUM(CASE WHEN status IN ('PENDING', 'AWAITING PICKUP') THEN 1 ELSE 0 END) as pending_pickup
        ")->first();

        $stats = [
            'total' => (int) ($statsRow->total ?? 0),
            'in_transit' => (int) ($statsRow->in_transit ?? 0),
            'out_for_delivery' => (int) ($statsRow->out_for_delivery ?? 0),
            'delivered' => (int) ($statsRow->delivered ?? 0),
            'pending_pickup' => (int) ($statsRow->pending_pickup ?? 0),
        ];

        return response()->json([
            'success' => true,
            'data' => $shipments,
            'stats' => $stats,
        ]);
    }

    /**
     * Get details of a single shipment.
     */
    public function show($id)
    {
        $shipment = Shipment::with('order')
            ->where('id', $id)
            ->orWhere('shipment_no', $id)
            ->first();

        if (!$shipment) {
            return response()->json([
                'success' => false,
                'message' => 'Shipment not found',
            ], 404);
        }

        $this->attachIndiaPostBooking($shipment);

        return response()->json([
            'success' => true,
            'data' => $shipment,
        ]);
    }

    /**
     * Dispatch order directly to India Post & create shipment record.
     */
    public function createFromOrder(Request $request)
    {
        $validated = $request->validate([
            'order_id' => 'required',
            'courier_name' => 'nullable|string',
            'article_type' => 'nullable|string|in:SP_INLAND_DOC,SP_INLAND_PARCEL,BUSINESS_PARCEL,24_SPEEDPOST_DOC,48_SPEEDPOST_DOC,24_SPP_PARSPL',
            'shape_of_article' => 'nullable|string|in:DOC,NROL,ROLL',
            'awb_code' => 'nullable|string',
            'weight' => 'nullable|numeric|min:0.001',
            'length' => 'nullable|numeric|min:0.5',
            'breadth' => 'nullable|numeric|min:0.5',
            'height' => 'nullable|numeric|min:0.1',
            'city' => 'nullable|string|max:80',
            'state' => 'nullable|string|max:80',
            'pincode' => 'nullable|digits:6',
            'destination_office_id' => 'nullable|string|max:30',
            'destination_office_name' => 'nullable|string|max:120',
            'pickup_or_dropoff' => 'nullable|string|in:dropoff,pickup',
            'pickup_dropoff_office_id' => 'nullable|string|max:30',
            'pickup_details' => 'nullable|array',
            'cod' => 'nullable|boolean',
            'cod_amount' => 'nullable|numeric|min:0',
            'insurance' => 'nullable|boolean',
            'insurance_amount' => 'nullable|numeric|min:0',
            'ack' => 'nullable|boolean',
            'reg' => 'nullable|boolean',
            'otp' => 'nullable|boolean',
            'label_size' => 'nullable|string|in:A6,A7',
            'delivery_instruction' => 'nullable|string|max:200',
            'tariff_breakdown' => 'nullable|array',
            'notes' => 'nullable|string',
        ]);

        $order = Order::where('id', $validated['order_id'])
            ->orWhere('order_no', $validated['order_id'])
            ->orWhere('order_no', '#' . $validated['order_id'])
            ->first();

        if (!$order) {
            return response()->json([
                'success' => false,
                'message' => 'Order not found',
            ], 404);
        }

        // Check if shipment already exists for this order
        $existingShipment = Shipment::where('order_id', $order->id)->first();
        if ($existingShipment && !empty($existingShipment->awb_code)) {
            return response()->json([
                'success' => true,
                'message' => 'Shipment already exists for this order',
                'data' => $existingShipment,
                'already_exists' => true,
            ]);
        }

        // Extract and parse address components
        $addressParts = $this->parseAddressDetails($order->shipping_address ?? '');

        // Determine next unique shipment number
        $lastShipment = Shipment::orderBy('id', 'desc')->first();
        $nextNum = $lastShipment ? ($lastShipment->id + 101) : 101;
        $shipmentNo = 'SHP-' . $nextNum;

        // Determine courier preference strictly between India Speed Post and India Normal Post
        $defaultCourier = ($order->delivery_mode === 'speed' || floatval($order->shipping_fee) > 0)
            ? 'India Speed Post'
            : 'India Normal Post';

        $requestedCourier = $validated['courier_name'] ?? null;
        $chosenCourier = in_array($requestedCourier, ['India Speed Post', 'India Normal Post'])
            ? $requestedCourier
            : $defaultCourier;

        $city = !empty($validated['city']) ? $validated['city'] : $addressParts['city'];
        $state = !empty($validated['state']) ? $validated['state'] : $addressParts['state'];
        $pincode = !empty($validated['pincode']) ? $validated['pincode'] : $addressParts['pincode'];

        // Build parameters for India Post Official Domestic API
        $postPayload = [
            'order_id' => $order->id,
            'order_no' => $order->order_no,
            'customer_name' => $order->customer_name,
            'customer_phone' => $order->customer_phone,
            'customer_email' => $order->customer_email,
            'shipping_address' => $order->shipping_address,
            'city' => $city,
            'state' => $state,
            'pincode' => $pincode,
            'destination_office_id' => $validated['destination_office_id'] ?? null,
            'destination_office_name' => $validated['destination_office_name'] ?? null,
            'items' => $order->items ?? [],
            'product_name' => $order->product_name,
            'qty' => $order->qty,
            'total_amount' => $order->amount,
            'payment_method' => (strtolower($order->payment_status ?? '') === 'paid') ? 'Prepaid' : 'COD',
            'courier_name' => $chosenCourier,
            'article_type' => $validated['article_type'] ?? null,
            'shape_of_article' => $validated['shape_of_article'] ?? null,
            'weight' => $validated['weight'] ?? 0.2,
            'length' => $validated['length'] ?? 14.0,
            'breadth' => $validated['breadth'] ?? 10.0,
            'height' => $validated['height'] ?? 5.0,
            'pickup_or_dropoff' => $validated['pickup_or_dropoff'] ?? 'dropoff',
            'pickup_dropoff_office_id' => $validated['pickup_dropoff_office_id'] ?? null,
            'pickup_details' => $validated['pickup_details'] ?? null,
            'cod' => $validated['cod'] ?? ((strtolower($order->payment_status ?? '') !== 'paid')),
            'cod_amount' => $validated['cod_amount'] ?? $order->amount,
            'insurance' => $validated['insurance'] ?? false,
            'insurance_amount' => $validated['insurance_amount'] ?? 0,
            'ack' => $validated['ack'] ?? false,
            'reg' => $validated['reg'] ?? false,
            'otp' => $validated['otp'] ?? false,
            'label_size' => $validated['label_size'] ?? 'A6',
            'delivery_instruction' => $validated['delivery_instruction'] ?? null,
            'tariff_breakdown' => $validated['tariff_breakdown'] ?? null,
            'awb_code' => $validated['awb_code'] ?? null,
        ];

        // Call India Post Service
        $postResult = $this->indiaPost->createOrder($postPayload);

        if (!($postResult['success'] ?? false)) {
            return response()->json([
                'success' => false,
                'message' => $postResult['message'] ?? 'India Post article creation failed.',
                'errors' => $postResult['errors'] ?? [],
                'booking_id' => $postResult['booking_id'] ?? null,
            ], 422);
        }

        $courierName = $postResult['courier_name'] ?? $chosenCourier;
        if (!in_array($courierName, ['India Speed Post', 'India Normal Post'])) {
            $courierName = str_contains($courierName, 'Speed') ? 'India Speed Post' : 'India Normal Post';
        }

        $awbCode = $postResult['awb_code'];
        $trackingUrl = $postResult['tracking_url'] ?? "https://www.indiapost.gov.in";
        $estimatedDelivery = $postResult['estimated_delivery'] ?? now()->addDays(str_contains($courierName, 'Speed') ? 2 : 4)->format('Y-m-d');

        // The live India Post API is the source of truth for later events.
        $initialActivities = [
            [
                'date' => now()->format('Y-m-d H:i'),
                'status' => 'Article Data Accepted',
                'activity' => "India Post accepted the article data; awaiting physical booking scan ({$courierName})",
                'location' => 'Origin Post Office / BPC Hub',
            ],
        ];

        // Create Shipment
        $shipment = Shipment::create([
            'shipment_no' => $shipmentNo,
            'order_id' => $order->id,
            'order_no' => $order->order_no,
            'customer_name' => $order->customer_name,
            'customer_phone' => $order->customer_phone,
            'customer_email' => $order->customer_email,
            'shipping_address' => $order->shipping_address,
            'city' => $city,
            'state' => $state,
            'pincode' => $pincode,
            'courier_name' => $courierName,
            'courier_id' => $postResult['courier_id'] ?? null,
            'awb_code' => $awbCode,
            'shiprocket_order_id' => $postResult['shiprocket_order_id'] ?? null,
            'shiprocket_shipment_id' => $postResult['shiprocket_shipment_id'] ?? null,
            'tracking_url' => $trackingUrl,
            'label_url' => $postResult['label_url'] ?? null,
            'manifest_url' => $postResult['manifest_url'] ?? null,
            'status' => $postResult['status'] ?? 'AWAITING PICKUP',
            'tracking_data' => $initialActivities,
            'estimated_delivery' => $estimatedDelivery,
            'items' => $order->items ?? [],
            'total_amount' => $order->amount,
            'payment_method' => !empty($postPayload['cod']) ? 'COD' : 'Prepaid',
            'weight' => $validated['weight'] ?? 0.2,
            'length' => $validated['length'] ?? 14.0,
            'breadth' => $validated['breadth'] ?? 10.0,
            'height' => $validated['height'] ?? 5.0,
            'shipped_at' => now(),
        ]);

        if (!empty($postResult['booking_id'])) {
            IndiaPostBooking::where('id', $postResult['booking_id'])->update(['shipment_id' => $shipment->id]);
        }

        $this->attachIndiaPostBooking($shipment);

        // Link back to Order & update Order status
        $order->update([
            'shipment_id' => $shipment->id,
            'awb_code' => $awbCode,
            'tracking_url' => $trackingUrl,
            'status' => 'Shipped',
        ]);

        // Create Notification
        Notification::create([
            'message' => "<strong class=\"text-sm mr-1\">Shipment Dispatched</strong> {$shipmentNo} for {$order->customer_name} via {$courierName}",
            'profile' => 'user-profile.jpeg',
            'order_id' => $order->id,
            'is_read' => false,
        ]);

        // Send Shipment Dispatched Email to customer
        $this->emailService->sendShipmentDispatched($shipment);

        return response()->json([
            'success' => true,
            'message' => "Shipment created successfully! AWB: {$awbCode} via {$courierName}",
            'data' => $shipment,
            'tracking_url' => $trackingUrl,
            'label_url' => $postResult['label_url'] ?? null,
            'india_post' => $postResult['india_post'] ?? null,
        ], 201);
    }

    /**
     * Bulk create shipments for multiple selected orders.
     */
    public function bulkCreate(Request $request)
    {
        $validated = $request->validate([
            'order_ids' => 'required|array|min:1',
            'courier_name' => 'nullable|string',
        ]);

        $created = [];
        $skipped = [];

        foreach ($validated['order_ids'] as $orderId) {
            $req = new Request([
                'order_id' => $orderId,
                'courier_name' => $validated['courier_name'] ?? null,
            ]);
            $res = $this->createFromOrder($req);
            $resData = json_decode($res->getContent(), true);

            if ($resData['success'] ?? false) {
                $created[] = $resData['data'];
            } else {
                $skipped[] = ['order_id' => $orderId, 'reason' => $resData['message'] ?? 'Failed'];
            }
        }

        $allFailed = count($created) === 0 && count($skipped) > 0;
        $message = $allFailed
            ? ($skipped[0]['reason'] ?? 'India Post rejected all selected shipments.')
            : 'Created ' . count($created) . ' shipment(s); skipped ' . count($skipped) . '.';

        return response()->json([
            'success' => !$allFailed,
            'message' => $message,
            'created_count' => count($created),
            'skipped_count' => count($skipped),
            'shipments' => $created,
            'skipped' => $skipped,
        ], $allFailed ? 422 : 200);
    }

    /**
     * Fetch live tracking update from Shiprocket API for this shipment.
     */
    public function track($id)
    {
        $shipment = Shipment::where('id', $id)
            ->orWhere('shipment_no', $id)
            ->first();

        if (!$shipment) {
            return response()->json([
                'success' => false,
                'message' => 'Shipment not found',
            ], 404);
        }

        if (empty($shipment->awb_code)) {
            return response()->json([
                'success' => false,
                'message' => 'Shipment has no AWB number assigned yet',
            ], 422);
        }

        $trackingRes = $this->indiaPost->trackByAwb($shipment->awb_code, [
            'city' => $shipment->city,
            'pincode' => $shipment->pincode,
            'customer_name' => $shipment->customer_name,
        ]);

        if ($trackingRes['success'] ?? false) {
            $newStatus = $trackingRes['status'] ?? $shipment->status;
            $updates = [
                'status' => $newStatus,
            ];

            if (!empty($trackingRes['activities'])) {
                $updates['tracking_data'] = $trackingRes['activities'];
            }
            if (!empty($trackingRes['expected_date'])) {
                $updates['estimated_delivery'] = $trackingRes['expected_date'];
            }
            if (!empty($trackingRes['tracking_url'])) {
                $updates['tracking_url'] = $trackingRes['tracking_url'];
            }
            if ($newStatus === 'DELIVERED' && !$shipment->delivered_at) {
                $updates['delivered_at'] = now();
                if ($shipment->order) {
                    $shipment->order->update(['status' => 'Delivered']);
                    $this->emailService->sendOrderDelivered($shipment->order, $shipment);
                }
            }

            $shipment->update($updates);
        }

        $freshShipment = $shipment->fresh();
        $this->attachIndiaPostBooking($freshShipment);

        $success = (bool) ($trackingRes['success'] ?? false);
        return response()->json([
            'success' => $success,
            'data' => $freshShipment,
            'tracking' => $trackingRes,
            'message' => $success ? ($trackingRes['current_status_text'] ?? null) : ($trackingRes['message'] ?? 'Tracking update failed.'),
        ], $success ? 200 : 502);
    }

    /**
     * Format consistent India Post booking summary metadata for shipment responses.
     */
    protected function formatBookingSummary(IndiaPostBooking $bk): array
    {
        return [
            'id' => $bk->id,
            'booking_id' => $bk->id,
            'status' => $bk->status,
            'postal_status' => $bk->postal_status,
            'tracking_summary' => $bk->tracking_summary,
            'article_type' => $bk->article_type,
            'shape_of_article' => $bk->shape_of_article,
            'batch_id' => $bk->batch_id,
            'correlation_id' => $bk->correlation_id,
            'label_url' => $bk->label_url,
            'label_size' => $bk->label_size,
            'final_amount' => $bk->final_amount,
            'base_tariff' => $bk->base_tariff,
            'cgst' => $bk->cgst,
            'sgst' => $bk->sgst,
            'total_tax' => $bk->total_tax,
            'vas_charges' => $bk->vas_charges,
            'last_synced_at' => $bk->last_synced_at,
            'validation_errors' => $bk->validation_errors,
        ];
    }

    protected function attachIndiaPostBooking(Shipment $shipment): Shipment
    {
        $bk = IndiaPostBooking::where('shipment_id', $shipment->id)
            ->when($shipment->awb_code, fn ($q) => $q->orWhere('barcode_no', $shipment->awb_code))
            ->first();
        if ($bk) {
            $shipment->setAttribute('india_post_booking', $this->formatBookingSummary($bk));
        }

        return $shipment;
    }

    /**
     * Manually update the delivery stage/status from ViewShipment drawer.
     */
    public function updateStatus(Request $request, $id)
    {
        $validated = $request->validate([
            'status' => 'required|string|in:PENDING,AWAITING PICKUP,IN TRANSIT,OUT FOR DELIVERY,DELIVERED,CANCELLED',
            'location' => 'nullable|string',
            'activity' => 'nullable|string',
        ]);

        $shipment = Shipment::where('id', $id)->orWhere('shipment_no', $id)->first();
        if (!$shipment) {
            return response()->json(['success' => false, 'message' => 'Shipment not found'], 404);
        }

        $status = $validated['status'];
        $activities = is_array($shipment->tracking_data) ? $shipment->tracking_data : [];

        $location = !empty($validated['location']) ? $validated['location'] : ($shipment->city ?? 'Madurai Hub');
        $activityText = !empty($validated['activity']) ? $validated['activity'] : "Status updated to {$status}";

        $activities[] = [
            'date' => now()->format('d/m/Y H:i:s'),
            'status' => ucwords(strtolower(str_replace('_', ' ', $status))),
            'activity' => $activityText,
            'location' => $location,
        ];

        $shipment->status = $status;
        $shipment->tracking_data = $activities;

        if ($status === 'DELIVERED') {
            $shipment->delivered_at = now();
            if ($shipment->order) {
                $shipment->order->update(['status' => 'Delivered']);
                $this->emailService->sendOrderDelivered($shipment->order, $shipment);
            }
        } elseif (in_array($status, ['IN TRANSIT', 'OUT FOR DELIVERY'])) {
            $this->emailService->sendShipmentDispatched($shipment);
        }

        $shipment->save();

        return response()->json([
            'success' => true,
            'message' => "Shipment status updated to {$status}",
            'data' => $shipment,
        ]);
    }

    /**
     * Auto-sync all active / in-transit shipments with India Post.
     */
    public function syncAll()
    {
        $activeShipments = Shipment::whereIn('status', ['BOOKED', 'PENDING', 'AWAITING PICKUP', 'IN TRANSIT', 'OUT FOR DELIVERY'])
            ->whereNotNull('awb_code')
            ->get();

        $synced = 0;
        foreach ($activeShipments as $s) {
            $trackingRes = $this->indiaPost->trackByAwb($s->awb_code, [
                'city' => $s->city,
                'pincode' => $s->pincode,
                'customer_name' => $s->customer_name,
            ]);
            if ($trackingRes['success'] ?? false) {
                $newStatus = $trackingRes['status'] ?? $s->status;
                $updates = ['status' => $newStatus];
                if (!empty($trackingRes['activities'])) {
                    $updates['tracking_data'] = $trackingRes['activities'];
                }
                if (!empty($trackingRes['expected_date'])) {
                    $updates['estimated_delivery'] = $trackingRes['expected_date'];
                }
                if ($newStatus === 'DELIVERED' && !$s->delivered_at) {
                    $updates['delivered_at'] = now();
                    if ($s->order) {
                        $s->order->update(['status' => 'Delivered']);
                        $this->emailService->sendOrderDelivered($s->order, $s);
                    }
                }
                $s->update($updates);
                $synced++;
            }
        }

        return response()->json([
            'success' => true,
            'message' => "Successfully synced {$synced} shipment(s) with India Post!",
            'synced_count' => $synced,
        ]);
    }

    /**
     * Helper to extract city, state, pincode from shipping address text.
     */
    protected function parseAddressDetails(string $address): array
    {
        $city = 'Chennai';
        $state = '';
        $pincode = '600001';

        // Match 6 digit Indian pincode
        if (preg_match('/\b([1-9][0-9]{5})\b/', $address, $pinMatch)) {
            $pincode = $pinMatch[1];
        }

        // Check common cities
        $knownCities = [
            'Madurai', 'Chennai', 'Coimbatore', 'Trichy', 'Salem', 'Tirunelveli', 'Erode', 'Vellore',
            'Bangalore', 'Bengaluru', 'Mysore', 'Mysuru', 'Mangalore', 'Mumbai', 'Pune',
            'Delhi', 'Hyderabad', 'Kolkata', 'Ahmedabad', 'Jaipur', 'Kochi', 'Thiruvananthapuram', 'Calicut',
        ];
        foreach ($knownCities as $c) {
            if (stripos($address, $c) !== false) {
                $city = $c;
                break;
            }
        }

        $stateByCity = [
            'Bangalore' => 'Karnataka', 'Bengaluru' => 'Karnataka', 'Mysore' => 'Karnataka', 'Mysuru' => 'Karnataka', 'Mangalore' => 'Karnataka',
            'Mumbai' => 'Maharashtra', 'Pune' => 'Maharashtra',
            'Delhi' => 'Delhi',
            'Chennai' => 'Tamil Nadu', 'Madurai' => 'Tamil Nadu', 'Coimbatore' => 'Tamil Nadu',
            'Trichy' => 'Tamil Nadu', 'Salem' => 'Tamil Nadu', 'Tirunelveli' => 'Tamil Nadu', 'Erode' => 'Tamil Nadu', 'Vellore' => 'Tamil Nadu',
            'Hyderabad' => 'Telangana', 'Kolkata' => 'West Bengal', 'Ahmedabad' => 'Gujarat',
            'Jaipur' => 'Rajasthan', 'Kochi' => 'Kerala', 'Thiruvananthapuram' => 'Kerala', 'Calicut' => 'Kerala',
        ];
        $state = $stateByCity[$city] ?? ($state ?: 'Tamil Nadu');

        return [
            'city' => $city,
            'state' => $state,
            'pincode' => $pincode,
        ];
    }

    /**
     * Public tracking endpoint for customer self-service portal.
     * Accessible by AWB code, shipment number, or order number.
     */
    public function publicTrack($trackingId)
    {
        $id = trim($trackingId);
        $cleanOrderNo = ltrim($id, '#');

        $shipment = Shipment::where('awb_code', $id)
            ->orWhere('shipment_no', $id)
            ->orWhere('order_no', $id)
            ->orWhere('order_no', '#' . $cleanOrderNo)
            ->orWhere('order_no', $cleanOrderNo)
            ->with(['order'])
            ->first();

        if (!$shipment && is_numeric($id)) {
            $shipment = Shipment::where('order_id', (int) $id)->with(['order'])->first();
        }

        if (!$shipment) {
            return response()->json([
                'success' => false,
                'message' => 'No shipment record found for the provided tracking code or order number.',
            ], 404);
        }

        return response()->json([
            'success' => true,
            'data' => [
                'shipment_no' => $shipment->shipment_no,
                'order_no' => $shipment->order_no,
                'customer_name' => $shipment->customer_name,
                'city' => $shipment->city,
                'state' => $shipment->state,
                'pincode' => $shipment->pincode,
                'shipping_address' => $shipment->shipping_address,
                'courier_name' => $shipment->courier_name ?: 'India Speed Post',
                'awb_code' => $shipment->awb_code,
                'status' => $shipment->status,
                'tracking_data' => $shipment->tracking_data ?? [],
                'estimated_delivery' => $shipment->estimated_delivery,
                'shipped_at' => $shipment->shipped_at,
                'delivered_at' => $shipment->delivered_at,
                'items' => $shipment->items ?? ($shipment->order?->items ?? []),
                'official_portal_url' => 'https://www.indiapost.gov.in/_layouts/15/dop.portal.tracking/trackconsignment.aspx',
                'store_info' => [
                    'name' => Setting::get('businessName', Setting::get('store_name', '')),
                    'phone' => Setting::get('phone', Setting::get('store_phone', '')),
                    'alternate_phone' => Setting::get('alternatePhone', ''),
                    'email' => Setting::get('mail_username', 'shasjewelery@gmail.com'),
                    'address' => implode(', ', array_filter([
                        Setting::get('address', Setting::get('store_address', '')),
                        Setting::get('addressLine2', ''),
                        Setting::get('addressLine3', ''),
                        Setting::get('landmark', ''),
                        Setting::get('city', Setting::get('store_city', '')),
                        Setting::get('state', Setting::get('store_state', '')),
                        Setting::get('pincode', Setting::get('store_pincode', '')),
                    ])),
                ],
            ]
        ]);
    }
}
