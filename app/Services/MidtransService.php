<?php

namespace App\Services;

use App\Models\Payment;
use App\Models\PaymentGatewayLog;
use App\Models\Sale;
use Illuminate\Support\Facades\Http;
use Midtrans\Config;
use Midtrans\Snap;
use RuntimeException;

class MidtransService
{
    public function configure(): void
    {
        Config::$serverKey = (string) config('midtrans.server_key');
        Config::$isProduction = (bool) config('midtrans.is_production', false);
        Config::$isSanitized = (bool) config('midtrans.is_sanitized', true);
        Config::$is3ds = (bool) config('midtrans.is_3ds', true);
    }

    public function createSnapTransaction(Sale $sale, Payment $payment, array $enabledPayments = []): array
    {
        $this->configure();

        $orderId = $payment->gateway_order_id ?: ($sale->invoice_number.'-P'.$payment->id);
        $grossAmount = (int) round((float) $payment->amount);

        $params = [
            'transaction_details' => [
                'order_id' => $orderId,
                'gross_amount' => $grossAmount,
            ],
            'customer_details' => [
                'first_name' => $sale->customer?->name ?? 'Pelanggan Umum',
                'email' => $sale->customer?->email ?? 'customer@kibongpos.id',
                'phone' => $sale->customer?->phone ?? '081200000000',
            ],
            'expiry' => [
                'start_time' => now()->format('Y-m-d H:i:s O'),
                'unit' => 'minutes',
                'duration' => 30,
            ],
        ];

        if (! empty($enabledPayments)) {
            $params['enabled_payments'] = $enabledPayments;
        }

        if (empty(config('midtrans.server_key'))) {
            throw new RuntimeException('MIDTRANS_SERVER_KEY belum dikonfigurasi di .env.');
        }

        $snapResponse = Snap::createTransaction($params);

        $snapToken = $snapResponse->token ?? null;
        $redirectUrl = $snapResponse->redirect_url ?? null;

        $payment->update([
            'gateway_order_id' => $orderId,
            'snap_token' => $snapToken,
            'payment_url' => $redirectUrl,
            'expired_at' => now()->addMinutes(30),
            'raw_response' => (array) $snapResponse,
        ]);

        PaymentGatewayLog::create([
            'payment_id' => $payment->id,
            'sale_id' => $sale->id,
            'gateway' => 'midtrans',
            'event_type' => 'create_snap_transaction',
            'order_id' => $orderId,
            'signature_valid' => true,
            'payload' => $params,
            'processed_at' => now(),
        ]);

        return [
            'snap_token' => $snapToken,
            'payment_url' => $redirectUrl,
            'order_id' => $orderId,
            'client_key' => config('midtrans.client_key'),
            'is_production' => config('midtrans.is_production'),
        ];
    }

    public function verifyWebhookSignature(string $orderId, string $statusCode, string $grossAmount, string $signatureKey): bool
    {
        $serverKey = (string) config('midtrans.server_key');
        if ($serverKey === '') {
            return false;
        }

        $expected = hash('sha512', $orderId.$statusCode.$grossAmount.$serverKey);

        return hash_equals($expected, $signatureKey);
    }

    public function checkTransactionStatus(string $orderId): array
    {
        $serverKey = (string) config('midtrans.server_key');
        $baseUrl = config('midtrans.is_production')
            ? 'https://api.midtrans.com/v2'
            : 'https://api.sandbox.midtrans.com/v2';

        $response = Http::withBasicAuth($serverKey, '')
            ->acceptJson()
            ->get("{$baseUrl}/{$orderId}/status");

        if ($response->failed()) {
            throw new RuntimeException('Gagal memeriksa status transaksi ke Midtrans: '.$response->body());
        }

        return $response->json();
    }

    public function cancelTransaction(string $orderId): array
    {
        $serverKey = (string) config('midtrans.server_key');
        $baseUrl = config('midtrans.is_production')
            ? 'https://api.midtrans.com/v2'
            : 'https://api.sandbox.midtrans.com/v2';

        $response = Http::withBasicAuth($serverKey, '')
            ->acceptJson()
            ->post("{$baseUrl}/{$orderId}/cancel");

        return $response->json() ?? [];
    }

    public function refundTransaction(string $orderId, float $amount, string $reason): array
    {
        $serverKey = (string) config('midtrans.server_key');
        $baseUrl = config('midtrans.is_production')
            ? 'https://api.midtrans.com/v2'
            : 'https://api.sandbox.midtrans.com/v2';

        $response = Http::withBasicAuth($serverKey, '')
            ->acceptJson()
            ->post("{$baseUrl}/{$orderId}/refund", [
                'refund_key' => 'REF-'.now()->format('YmdHis'),
                'amount' => (int) round($amount),
                'reason' => $reason,
            ]);

        return $response->json() ?? [];
    }
}
