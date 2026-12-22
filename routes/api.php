<?php

use App\Http\Controllers\Api\V1\AuthController;
use App\Http\Controllers\Api\V1\ProductApiController;
use App\Http\Controllers\IpaymuWebhookController;
use App\Http\Controllers\MidtransWebhookController;
use App\Http\Controllers\PaymentController;
use App\Http\Controllers\PosController;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;

Route::prefix('v1')->group(function () {
    Route::get('health', fn () => response()->json(['status' => 'ok', 'service' => 'kibong-pos']));

    // Auth API
    Route::post('auth/login', [AuthController::class, 'login'])->middleware('throttle:login');

    // Midtrans & iPaymu Webhooks (Public, verified & rate limited)
    Route::post('webhooks/midtrans', [MidtransWebhookController::class, 'handle'])
        ->middleware('throttle:webhook')
        ->name('api.webhooks.midtrans');
    Route::post('webhooks/ipaymu', [IpaymuWebhookController::class, 'handle'])
        ->middleware('throttle:webhook')
        ->name('api.webhooks.ipaymu');

    // Protected REST API
    Route::middleware(['auth:sanctum', 'outlet.access', 'throttle:api'])->group(function () {
        Route::get('auth/me', [AuthController::class, 'me']);
        Route::post('auth/change-password', [AuthController::class, 'changePassword']);
        Route::get('auth/sessions', [AuthController::class, 'sessions']);
        Route::post('auth/logout', [AuthController::class, 'logout']);

        Route::get('products', [ProductApiController::class, 'index'])->middleware('permission:products.view');
        Route::get('products/barcode/{barcode}', [ProductApiController::class, 'findByBarcode'])->middleware('permission:products.view');

        Route::post('checkout', [PosController::class, 'checkout'])->middleware('permission:pos.access');
        Route::post('payments/{payment}/token', [PaymentController::class, 'createToken']);
        Route::post('payments/{payment}/reconcile', [PaymentController::class, 'reconcile']);
        Route::post('payments/{payment}/cancel', [PaymentController::class, 'cancel']);

        Route::get('customers', function (Request $request) {
            return response()->json([
                'data' => \App\Models\Customer::where('business_id', $request->user()->business_id)
                    ->where('is_active', true)
                    ->orderBy('name')
                    ->get(),
            ]);
        })->middleware('permission:customers.manage');

        Route::get('sales', function (Request $request) {
            return response()->json([
                'data' => \App\Models\Sale::with(['items', 'payments'])
                    ->where('business_id', $request->user()->business_id)
                    ->latest()
                    ->paginate(20),
            ]);
        })->middleware('permission:sales.view');
    });
});
