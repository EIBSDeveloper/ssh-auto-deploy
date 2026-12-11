<?php

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;
use App\Http\Controllers\AuthController;
use App\Http\Controllers\ProductController;
use App\Http\Controllers\OrderController;
use App\Http\Controllers\CustomerController;
use App\Http\Controllers\WooWebhookController;
use App\Http\Controllers\NotificationController;

Route::post('/login', [AuthController::class, 'login']);

// Notifications
Route::get('/notifications', [NotificationController::class, 'index']);
Route::put('/notifications/mark-read', [NotificationController::class, 'markAsRead']);
Route::delete('/notifications/clear', [NotificationController::class, 'clear']);

// Orders (Public route for Customer Registration Portal)
Route::post('/orders', [OrderController::class, 'store']);

Route::middleware('auth:sanctum')->group(function () {
    Route::get('/user', function (Request $request) {
        $user = $request->user();
        if (!$user) {
            return response()->json(['message' => 'Unauthorized'], 401);
        }

        $role = $user->roles->first();
        return response()->json([
            'id' => $user->id,
            'name' => $user->name,
            'email' => $user->email,
            'mobile' => $user->mobile,
            'profile_picture' => $user->profile_picture,
            'role' => $role ? $role->name : ($user->email === 'admin@shas.com' ? 'Super Admin' : null),
            'permissions' => $user->getFormattedPermissions(),
        ]);
    });
    Route::post('/user/profile', [AuthController::class, 'updateProfile']);
    Route::post('/logout', [AuthController::class, 'logout']);
    
    // Inventory Routes
    Route::get('/products', [ProductController::class, 'index']);
    Route::put('/products/{id}/stock', [ProductController::class, 'updateStock']);
    
    // Customer Routes
    Route::get('/customers', [\App\Http\Controllers\CustomerController::class, 'index']);

    // User Management
    Route::get('/users', [\App\Http\Controllers\UserController::class, 'index']);
    Route::post('/users', [\App\Http\Controllers\UserController::class, 'store']);
    Route::put('/users/{user}', [\App\Http\Controllers\UserController::class, 'update']);
    Route::put('/users/{user}/status', [\App\Http\Controllers\UserController::class, 'updateStatus']);
    Route::delete('/users/{user}', [\App\Http\Controllers\UserController::class, 'destroy']);

    // Role Management
    Route::get('/roles', [\App\Http\Controllers\RoleController::class, 'index']);
    Route::post('/roles', [\App\Http\Controllers\RoleController::class, 'store']);
    Route::put('/roles/{role}', [\App\Http\Controllers\RoleController::class, 'update']);

    // Admin Orders
    Route::get('/orders/pending-count', [\App\Http\Controllers\OrderController::class, 'pendingCount']);
    Route::get('/orders/sync-check', [\App\Http\Controllers\OrderController::class, 'syncCheck']);
    Route::get('/orders', [\App\Http\Controllers\OrderController::class, 'index']);
    Route::get('/orders/{id}', [\App\Http\Controllers\OrderController::class, 'show']);
    Route::put('/orders/{id}', [\App\Http\Controllers\OrderController::class, 'update']);
    Route::delete('/orders/{id}', [\App\Http\Controllers\OrderController::class, 'destroy']);
    Route::post('/orders/{id}/resend-confirmation', [\App\Http\Controllers\OrderController::class, 'resendConfirmationEmail']);

    // Settings & Order Statuses
    Route::post('/settings', [\App\Http\Controllers\SettingController::class, 'update']);
    Route::apiResource('/order-statuses', \App\Http\Controllers\OrderStatusController::class);
    Route::apiResource('/payment-statuses', \App\Http\Controllers\PaymentStatusController::class);

    // Product Add-ons (Dynamic & Reusable)
    Route::get('/product-addons', [\App\Http\Controllers\ProductAddonController::class, 'index']);
    Route::post('/product-addons', [\App\Http\Controllers\ProductAddonController::class, 'store']);
    Route::delete('/product-addons/{id}', [\App\Http\Controllers\ProductAddonController::class, 'destroy']);

    // WooCommerce Manual Sync
    Route::post('/woo/sync-products', [\App\Http\Controllers\WooSyncController::class, 'syncProducts']);
    Route::post('/woo/sync-orders', [\App\Http\Controllers\WooSyncController::class, 'syncOrders']);

    // Shipments & India Post Logistics Integration
    Route::get('/shipments', [\App\Http\Controllers\ShipmentController::class, 'index']);
    Route::get('/shipments/{id}', [\App\Http\Controllers\ShipmentController::class, 'show']);
    Route::post('/shipments/create-from-order', [\App\Http\Controllers\ShipmentController::class, 'createFromOrder']);
    Route::post('/shipments/bulk-create', [\App\Http\Controllers\ShipmentController::class, 'bulkCreate']);
    Route::get('/shipments/{id}/track', [\App\Http\Controllers\ShipmentController::class, 'track']);
    Route::post('/shipments/sync-all', [\App\Http\Controllers\ShipmentController::class, 'syncAll']);
    Route::put('/shipments/{id}/status', [\App\Http\Controllers\ShipmentController::class, 'updateStatus']);

    // India Post Integration Settings
    Route::get('/settings/indiapost', [\App\Http\Controllers\IndiaPostController::class, 'getSettings']);
    Route::post('/settings/indiapost', [\App\Http\Controllers\IndiaPostController::class, 'saveSettings']);
    Route::post('/settings/indiapost/test', [\App\Http\Controllers\IndiaPostController::class, 'testConnection']);

    // India Post Complete Domestic Booking System
    Route::prefix('indiapost')->group(function () {
        Route::get('/dashboard', [\App\Http\Controllers\IndiaPostBookingController::class, 'dashboard']);
        Route::get('/sender-profile', [\App\Http\Controllers\IndiaPostBookingController::class, 'senderProfile']);
        Route::get('/pincode', [\App\Http\Controllers\IndiaPostBookingController::class, 'searchPincode']);
        Route::post('/tariff', [\App\Http\Controllers\IndiaPostBookingController::class, 'calculateTariff']);
        Route::post('/validate-barcode', [\App\Http\Controllers\IndiaPostBookingController::class, 'validateBarcode']);
        Route::get('/suggest-barcode', [\App\Http\Controllers\IndiaPostBookingController::class, 'suggestBarcode']);
        Route::get('/barcodes', [\App\Http\Controllers\IndiaPostBookingController::class, 'listBarcodes']);
        Route::post('/barcodes/import', [\App\Http\Controllers\IndiaPostBookingController::class, 'importBarcodes']);
        Route::delete('/barcodes/{id}', [\App\Http\Controllers\IndiaPostBookingController::class, 'deleteBarcode']);

        Route::get('/bookings', [\App\Http\Controllers\IndiaPostBookingController::class, 'index']);
        Route::post('/bookings', [\App\Http\Controllers\IndiaPostBookingController::class, 'store']);
        Route::post('/bookings/bulk', [\App\Http\Controllers\IndiaPostBookingController::class, 'bulkStore']);
        Route::post('/bookings/sync-all', [\App\Http\Controllers\IndiaPostBookingController::class, 'syncAll']);
        Route::get('/bookings/{id}', [\App\Http\Controllers\IndiaPostBookingController::class, 'show']);
        Route::post('/bookings/{id}/retry', [\App\Http\Controllers\IndiaPostBookingController::class, 'retry']);
        Route::post('/bookings/{id}/generate-label', [\App\Http\Controllers\IndiaPostBookingController::class, 'generateLabel']);
        Route::get('/bookings/{id}/label', [\App\Http\Controllers\IndiaPostBookingController::class, 'downloadLabel']);
        Route::post('/bookings/{id}/sync-tracking', [\App\Http\Controllers\IndiaPostBookingController::class, 'syncTracking']);
    });

    // Legacy Shiprocket Settings Aliases (Backwards Compatibility)
    Route::get('/settings/shiprocket', [\App\Http\Controllers\IndiaPostController::class, 'getSettings']);
    Route::post('/settings/shiprocket', [\App\Http\Controllers\IndiaPostController::class, 'saveSettings']);
    Route::post('/settings/shiprocket/test', [\App\Http\Controllers\IndiaPostController::class, 'testConnection']);

    // Email Settings & Templates
    Route::get('/settings/email', [\App\Http\Controllers\EmailSettingController::class, 'getSettings']);
    Route::post('/settings/email', [\App\Http\Controllers\EmailSettingController::class, 'saveSettings']);
    Route::post('/settings/email/templates', [\App\Http\Controllers\EmailSettingController::class, 'saveTemplates']);
    Route::post('/settings/email/templates/reset', [\App\Http\Controllers\EmailSettingController::class, 'resetTemplate']);
    Route::post('/settings/email/test', [\App\Http\Controllers\EmailSettingController::class, 'testEmail']);
});

// Public Settings (Required for logo & branding on login page and guest portals)
Route::get('/settings', [\App\Http\Controllers\SettingController::class, 'index']);

// Public Order Creation (Customer Registration Portal)
Route::post('/orders', [\App\Http\Controllers\OrderController::class, 'store']);

// Public Order Fetching (Customer Confirmation Portal)
Route::get('/orders/by-no/{order_no}', [\App\Http\Controllers\OrderController::class, 'showByOrderNo']);

// Public Customer Tracking Portal (Lookup by AWB, Shipment No, or Order No)
Route::get('/public-track/{tracking_id}', [\App\Http\Controllers\ShipmentController::class, 'publicTrack']);

// WooCommerce Webhooks (No authentication required because it is called by WooCommerce, or add simple secret checking)
Route::post('/woo/orders', [\App\Http\Controllers\WooWebhookController::class, 'handleOrder']);
Route::get('/orders/stream', [\App\Http\Controllers\LiveStreamController::class, 'stream']);
