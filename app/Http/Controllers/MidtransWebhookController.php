<?php

namespace App\Http\Controllers;

use App\Models\Payment;
use App\Models\PaymentGatewayLog;
use App\Models\Sale;
use App\Services\CheckoutService;
use App\Services\MidtransService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class MidtransWebhookController extends Controller
{
    public function __construct(
        private MidtransService $midtransService,
        private CheckoutService $checkoutService,
    ) {}

    public function handle(Request $request): JsonResponse
    {
        $payload = $request->all();
        $orderId = (string) ($payload['order_id'] ?? '');
        $statusCode = (string) ($payload['status_code'] ?? '');
        $grossAmount = (string) ($payload['gross_amount'] ?? '');
        $signatureKey = (string) ($payload['signature_key'] ?? '');
        $transactionId = (string) ($payload['transaction_id'] ?? '');
        $transactionStatus = (string) ($payload['transaction_status'] ?? '');
        $fraudStatus = (string) ($payload['fraud_status'] ?? 'accept');

        $signatureValid = $this->midtransService->verifyWebhookSignature($orderId, $statusCode, $grossAmount, $signatureKey);

        $payment = Payment::where('gateway_order_id', $orderId)->first();

        PaymentGatewayLog::create([
            'payment_id' => $payment?->id,
            'sale_id' => $payment?->sale_id,
            'gateway' => 'midtrans',
            'event_type' => 'webhook_'.$transactionStatus,
            'order_id' => $orderId,
            'transaction_id' => $transactionId,
            'status_code' => $statusCode,
            'signature_valid' => $signatureValid,
            'payload' => $payload,
            'headers' => [
                'user-agent' => $request->userAgent(),
                'ip' => $request->ip(),
            ],
            'processed_at' => now(),
        ]);

        if (! $signatureValid) {
            return response()->json(['message' => 'Invalid signature'], 403);
        }

        if (! $payment) {
            return response()->json(['message' => 'Payment not found'], 404);
        }

        DB::transaction(function () use ($payment, $transactionStatus, $fraudStatus, $transactionId, $payload) {
            $lockedPayment = Payment::where('id', $payment->id)->lockForUpdate()->first();
            $sale = Sale::where('id', $lockedPayment->sale_id)->lockForUpdate()->first();

            // Idempotency: if already paid, do not process stock deduction or shift update twice
            if ($lockedPayment->status === 'paid') {
                return;
            }

            $isSuccess = ($transactionStatus === 'capture' && $fraudStatus === 'accept')
                || $transactionStatus === 'settlement';

            if ($isSuccess) {
                $lockedPayment->update([
                    'status' => 'paid',
                    'gateway_transaction_id' => $transactionId ?: $lockedPayment->gateway_transaction_id,
                    'payment_method' => $payload['payment_type'] ?? $lockedPayment->payment_method,
                    'paid_at' => now(),
                    'raw_response' => $payload,
                ]);

                $this->checkoutService->finalizePaidSale(
                    sale: $sale,
                    shift: $sale->shift,
                    cashPaid: 0,
                    nonCashPaid: (float) $lockedPayment->amount,
                    changeAmount: 0,
                    actorUserId: $sale->user_id
                );
            } elseif (in_array($transactionStatus, ['deny', 'cancel', 'expire', 'failure'], true)) {
                $mappedStatus = match ($transactionStatus) {
                    'expire' => 'expired',
                    'cancel' => 'cancelled',
                    default => 'failed',
                };

                $lockedPayment->update([
                    'status' => $mappedStatus,
                    'gateway_transaction_id' => $transactionId ?: $lockedPayment->gateway_transaction_id,
                    'raw_response' => $payload,
                ]);

                $sale->update([
                    'payment_status' => $mappedStatus,
                    'status' => $mappedStatus === 'cancelled' ? 'cancelled' : 'pending',
                ]);
            }
        });

        return response()->json(['message' => 'Webhook processed']);
    }
}
