<?php

namespace App\Http\Controllers;

use App\Models\Payment;
use App\Models\PaymentGatewayLog;
use App\Services\CheckoutService;
use App\Services\MidtransService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Throwable;

class PaymentController extends Controller
{
    public function __construct(
        private MidtransService $midtransService,
        private CheckoutService $checkoutService,
    ) {}

    public function createToken(Request $request, Payment $payment): JsonResponse
    {
        abort_if($payment->business_id !== $request->user()->business_id, 403);

        try {
            $data = $this->midtransService->createSnapTransaction($payment->sale, $payment);

            return response()->json(['data' => $data]);
        } catch (Throwable $e) {
            return response()->json(['message' => $e->getMessage()], 422);
        }
    }

    public function reconcile(Request $request, Payment $payment): JsonResponse
    {
        abort_if($payment->business_id !== $request->user()->business_id, 403);

        if (! $payment->gateway_order_id) {
            return response()->json(['message' => 'Order ID gateway tidak ditemukan.'], 422);
        }

        try {
            $status = $this->midtransService->checkTransactionStatus($payment->gateway_order_id);
            $txStatus = $status['transaction_status'] ?? 'pending';

            PaymentGatewayLog::create([
                'payment_id' => $payment->id,
                'sale_id' => $payment->sale_id,
                'gateway' => 'midtrans',
                'event_type' => 'reconcile_status',
                'order_id' => $payment->gateway_order_id,
                'transaction_id' => $status['transaction_id'] ?? null,
                'status_code' => $status['status_code'] ?? null,
                'signature_valid' => true,
                'payload' => $status,
                'processed_at' => now(),
            ]);

            if (in_array($txStatus, ['settlement', 'capture'], true) && $payment->status !== 'paid') {
                $payment->update([
                    'status' => 'paid',
                    'gateway_transaction_id' => $status['transaction_id'] ?? null,
                    'paid_at' => now(),
                    'raw_response' => $status,
                ]);
                $this->checkoutService->finalizePaidSale($payment->sale, $payment->sale->shift, 0, (float) $payment->amount);
            }

            return response()->json(['status' => $txStatus, 'payment' => $payment->fresh()]);
        } catch (Throwable $e) {
            return response()->json(['message' => $e->getMessage()], 422);
        }
    }

    public function cancel(Request $request, Payment $payment): JsonResponse
    {
        abort_if($payment->business_id !== $request->user()->business_id, 403);

        if ($payment->status !== 'pending') {
            return response()->json(['message' => 'Hanya pembayaran pending yang dapat dibatalkan.'], 422);
        }

        if ($payment->gateway_order_id && ! empty(config('midtrans.server_key'))) {
            $this->midtransService->cancelTransaction($payment->gateway_order_id);
        }

        $payment->update(['status' => 'cancelled']);
        $payment->sale->update(['payment_status' => 'failed', 'status' => 'cancelled']);

        return response()->json(['message' => 'Pembayaran pending dibatalkan.']);
    }
}
