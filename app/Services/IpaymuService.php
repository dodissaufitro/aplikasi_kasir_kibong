<?php

namespace App\Services;

use App\Models\Payment;
use App\Models\PaymentGatewayLog;
use App\Models\Sale;
use Illuminate\Support\Facades\Http;
use RuntimeException;

class IpaymuService
{
    public function baseUrl(): string
    {
        return config('ipaymu.is_production')
            ? 'https://my.ipaymu.com/api/v2'
            : 'https://sandbox.ipaymu.com/api/v2';
    }

    public function generateSignature(string $method, array $body): string
    {
        $va = (string) config('ipaymu.va');
        $apiKey = (string) config('ipaymu.api_key');

        if ($va === '' || $apiKey === '') {
            throw new RuntimeException('IPAYMU_VA dan IPAYMU_API_KEY belum dikonfigurasi di .env.');
        }

        $jsonBody = json_encode($body, JSON_UNESCAPED_SLASHES);
        $bodyHash = strtolower(hash('sha256', $jsonBody));
        $stringToSign = strtoupper($method).':'.$va.':'.$bodyHash.':'.$apiKey;

        return hash_hmac('sha256', $stringToSign, $apiKey);
    }

    public function createPayment(Sale $sale, Payment $payment): array
    {
        $sale->loadMissing('items', 'customer');

        $referenceId = $payment->gateway_order_id ?: ($sale->invoice_number.'-IP'.$payment->id);

        $products = [];
        $qtys = [];
        $prices = [];

        foreach ($sale->items as $item) {
            $products[] = $item->product_name;
            $qtys[] = (int) max(1, round((float) $item->qty));
            $prices[] = (int) round((float) $item->total / max(1, (float) $item->qty));
        }

        $body = [
            'product' => $products,
            'qty' => $qtys,
            'price' => $prices,
            'returnUrl' => url('/?payment_status=success&ref='.$referenceId),
            'cancelUrl' => url('/?payment_status=cancelled&ref='.$referenceId),
            'notifyUrl' => url('/api/v1/webhooks/ipaymu'),
            'referenceId' => $referenceId,
            'buyerName' => $sale->customer?->name ?? 'Pelanggan',
            'buyerPhone' => $sale->customer?->phone && $sale->customer->phone !== '-' ? $sale->customer->phone : '081200000000',
            'buyerEmail' => $sale->customer?->email ?? 'customer@kibongpos.id',
        ];

        $signature = $this->generateSignature('POST', $body);
        $va = (string) config('ipaymu.va');

        $response = Http::withHeaders([
            'Content-Type' => 'application/json',
            'va' => $va,
            'signature' => $signature,
            'timestamp' => now()->format('YmdHis'),
        ])->withBody(json_encode($body, JSON_UNESCAPED_SLASHES), 'application/json')
            ->post($this->baseUrl().'/payment');

        $json = $response->json() ?? [];

        PaymentGatewayLog::create([
            'payment_id' => $payment->id,
            'sale_id' => $sale->id,
            'gateway' => 'ipaymu',
            'event_type' => 'create_payment',
            'order_id' => $referenceId,
            'status_code' => (string) ($json['Status'] ?? $response->status()),
            'signature_valid' => true,
            'payload' => ['request' => $body, 'response' => $json],
            'processed_at' => now(),
        ]);

        if ($response->failed() || (int) ($json['Status'] ?? 0) !== 200) {
            throw new RuntimeException($json['Message'] ?? 'Gagal membuat transaksi iPaymu.');
        }

        $paymentUrl = $json['Data']['Url'] ?? null;
        $sessionId = $json['Data']['SessionID'] ?? null;

        $payment->update([
            'provider' => 'ipaymu',
            'gateway_order_id' => $referenceId,
            'snap_token' => $sessionId,
            'payment_url' => $paymentUrl,
            'expired_at' => now()->addHours(24),
            'raw_response' => $json,
        ]);

        return [
            'payment_url' => $paymentUrl,
            'session_id' => $sessionId,
            'reference_id' => $referenceId,
            'is_production' => config('ipaymu.is_production'),
        ];
    }

    public function createDirectQrisPayment(Sale $sale, Payment $payment): array
    {
        $sale->loadMissing('items', 'customer');

        $referenceId = $payment->gateway_order_id ?: ($sale->invoice_number.'-IP'.$payment->id);
        $amount = (int) round((float) $payment->amount);

        $body = [
            'name' => $sale->customer?->name ?? 'Pelanggan',
            'phone' => $sale->customer?->phone && $sale->customer->phone !== '-' ? $sale->customer->phone : '081200000000',
            'email' => $sale->customer?->email ?? 'customer@kibongpos.id',
            'amount' => $amount,
            'notifyUrl' => url('/api/v1/webhooks/ipaymu'),
            'expired' => 24,
            'expiredType' => 'hours',
            'referenceId' => $referenceId,
            'paymentMethod' => 'qris',
            'paymentChannel' => 'qris',
        ];

        $signature = $this->generateSignature('POST', $body);
        $va = (string) config('ipaymu.va');

        $response = Http::withHeaders([
            'Content-Type' => 'application/json',
            'va' => $va,
            'signature' => $signature,
            'timestamp' => now()->format('YmdHis'),
        ])->withBody(json_encode($body, JSON_UNESCAPED_SLASHES), 'application/json')
            ->post($this->baseUrl().'/payment/direct');

        $json = $response->json() ?? [];

        PaymentGatewayLog::create([
            'payment_id' => $payment->id,
            'sale_id' => $sale->id,
            'gateway' => 'ipaymu',
            'event_type' => 'create_direct_qris',
            'order_id' => $referenceId,
            'transaction_id' => (string) ($json['Data']['TransactionId'] ?? ''),
            'status_code' => (string) ($json['Status'] ?? $response->status()),
            'signature_valid' => true,
            'payload' => ['request' => $body, 'response' => $json],
            'processed_at' => now(),
        ]);

        if ($response->failed() || (int) ($json['Status'] ?? 0) !== 200) {
            return $this->createPayment($sale, $payment);
        }

        $qrString = $json['Data']['QrString'] ?? null;
        $qrImage = $json['Data']['QrImage'] ?? null;

        $payment->update([
            'provider' => 'ipaymu',
            'gateway_order_id' => $referenceId,
            'gateway_transaction_id' => (string) ($json['Data']['TransactionId'] ?? ''),
            'snap_token' => $qrString,
            'payment_url' => $qrImage,
            'expired_at' => now()->addHours(24),
            'raw_response' => $json,
        ]);

        return [
            'qr_string' => $qrString,
            'qr_image' => $qrImage,
            'reference_id' => $referenceId,
            'is_production' => config('ipaymu.is_production'),
        ];
    }

    public function checkTransaction(string $transactionId): array
    {
        $body = ['transactionId' => $transactionId];
        $signature = $this->generateSignature('POST', $body);

        $response = Http::withHeaders([
            'Content-Type' => 'application/json',
            'va' => (string) config('ipaymu.va'),
            'signature' => $signature,
            'timestamp' => now()->format('YmdHis'),
        ])->withBody(json_encode($body, JSON_UNESCAPED_SLASHES), 'application/json')
            ->post($this->baseUrl().'/transaction');

        if ($response->failed()) {
            throw new RuntimeException('Gagal memeriksa status transaksi iPaymu: '.$response->body());
        }

        return $response->json() ?? [];
    }
}
