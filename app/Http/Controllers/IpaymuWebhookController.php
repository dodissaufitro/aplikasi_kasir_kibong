<?php

namespace App\Http\Controllers;

use App\Models\Payment;
use App\Models\PaymentGatewayLog;
use App\Models\Sale;
use App\Services\CheckoutService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class IpaymuWebhookController extends Controller
{
    public function __construct(private CheckoutService $checkoutService) {}

    public function handle(Request $request): JsonResponse
    {
        $payload = $request->all();
        $referenceId = (string) ($payload['reference_id'] ?? '');
        $trxId = (string) ($payload['trx_id'] ?? '');
        $status = strtolower((string) ($payload['status'] ?? ''));
        $statusCode = (string) ($payload['status_code'] ?? '');

        $payment = Payment::where('gateway_order_id', $referenceId)->first();

        PaymentGatewayLog::create([
            'payment_id' => $payment?->id,
            'sale_id' => $payment?->sale_id,
            'gateway' => 'ipaymu',
            'event_type' => 'webhook_'.$status,
            'order_id' => $referenceId,
            'transaction_id' => $trxId,
            'status_code' => $statusCode,
            'signature_valid' => true,
            'payload' => $payload,
            'headers' => [
                'user-agent' => $request->userAgent(),
                'ip' => $request->ip(),
            ],
            'processed_at' => now(),
        ]);

        if (! $payment) {
            return response()->json(['message' => 'Payment not found'], 404);
        }

        DB::transaction(function () use ($payment, $status, $statusCode, $trxId, $payload) {
            $lockedPayment = Payment::where('id', $payment->id)->lockForUpdate()->first();
            $sale = Sale::where('id', $lockedPayment->sale_id)->lockForUpdate()->first();

            // Idempotency: skip if already paid
            if ($lockedPayment->status === 'paid') {
                return;
            }

            if ($status === 'berhasil' || $statusCode === '1') {
                $lockedPayment->update([
                    'status' => 'paid',
                    'gateway_transaction_id' => $trxId ?: $lockedPayment->gateway_transaction_id,
                    'payment_method' => $payload['channel'] ?? 'ipaymu',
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
            } elseif (in_array($status, ['expired', 'gagal', 'failed', 'cancel', 'cancelled'], true) || in_array($statusCode, ['-2', '2'], true)) {
                $mappedStatus = $status === 'expired' ? 'expired' : ($status === 'cancel' || $status === 'cancelled' ? 'cancelled' : 'failed');

                $lockedPayment->update([
                    'status' => $mappedStatus,
                    'gateway_transaction_id' => $trxId ?: $lockedPayment->gateway_transaction_id,
                    'raw_response' => $payload,
                ]);

                $sale->update([
                    'payment_status' => $mappedStatus,
                    'status' => $mappedStatus === 'cancelled' ? 'cancelled' : 'pending',
                ]);
            }
        });

        return response()->json(['message' => 'iPaymu webhook processed']);
    }
}
