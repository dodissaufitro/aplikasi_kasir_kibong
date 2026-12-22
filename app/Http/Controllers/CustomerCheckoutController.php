<?php

namespace App\Http\Controllers;

use App\Models\Customer;
use App\Models\Outlet;
use App\Models\Payment;
use App\Models\Product;
use App\Models\Sale;
use App\Models\SaleItem;
use App\Models\User;
use App\Services\IpaymuService;
use App\Services\PromotionService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Throwable;

class CustomerCheckoutController extends Controller
{
    public function __construct(
        private PromotionService $promotionService,
        private IpaymuService $ipaymuService,
    ) {}

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'idempotency_key' => ['nullable', 'string', 'max:100'],
            'customer_name' => ['nullable', 'string', 'max:120'],
            'customer_phone' => ['nullable', 'string', 'max:32'],
            'payment_method' => ['required', 'in:cash,ipaymu'],
            'notes' => ['nullable', 'string', 'max:500'],
            'items' => ['required', 'array', 'min:1'],
            'items.*.product_id' => ['required', 'exists:products,id'],
            'items.*.qty' => ['required', 'numeric', 'gt:0'],
        ]);

        if (! empty($validated['idempotency_key'])) {
            $existing = Sale::with(['items', 'payments', 'outlet'])
                ->where('idempotency_key', $validated['idempotency_key'])
                ->first();
            if ($existing) {
                return response()->json(['sale' => $existing, 'message' => 'Pesanan berhasil dibuat.']);
            }
        }

        $outlet = Outlet::where('is_active', true)->firstOrFail();
        $staffUser = $request->user() ?? User::where('business_id', $outlet->business_id)->firstOrFail();

        try {
            $sale = DB::transaction(function () use ($validated, $outlet, $staffUser) {
                $customer = null;
                if (! empty($validated['customer_name']) || ! empty($validated['customer_phone'])) {
                    $customer = Customer::firstOrCreate(
                        [
                            'business_id' => $outlet->business_id,
                            'phone' => $validated['customer_phone'] ?: '-',
                            'name' => $validated['customer_name'] ?: 'Pelanggan',
                        ],
                        [
                            'customer_code' => 'CUST-'.now()->format('ymd').'-'.random_int(100, 999),
                            'membership_level' => 'regular',
                            'is_active' => true,
                        ]
                    );
                }

                $subtotal = 0.0;
                $taxTotal = 0.0;
                $totalCost = 0.0;
                $preparedItems = [];

                foreach ($validated['items'] as $row) {
                    $product = Product::where('business_id', $outlet->business_id)
                        ->where('is_active', true)
                        ->findOrFail($row['product_id']);

                    $qty = (float) $row['qty'];
                    $unitPrice = $this->promotionService->resolveUnitPrice($product, $qty);
                    $lineSubtotal = round($unitPrice * $qty, 2);
                    $taxRate = (float) ($product->tax_rate > 0 ? $product->tax_rate : $outlet->tax_rate);
                    $lineTax = round($lineSubtotal * ($taxRate / 100), 2);
                    $lineTotal = round($lineSubtotal + $lineTax, 2);

                    $subtotal += $lineSubtotal;
                    $taxTotal += $lineTax;
                    $totalCost += ((float) $product->cost_price * $qty);

                    $preparedItems[] = [
                        'product' => $product,
                        'qty' => $qty,
                        'unit_price' => $unitPrice,
                        'tax_rate' => $taxRate,
                        'tax_amount' => $lineTax,
                        'subtotal' => $lineSubtotal,
                        'total' => $lineTotal,
                    ];
                }

                $grandTotal = round($subtotal + $taxTotal, 2);

                $sale = Sale::create([
                    'business_id' => $outlet->business_id,
                    'outlet_id' => $outlet->id,
                    'user_id' => $staffUser->id,
                    'customer_id' => $customer?->id,
                    'invoice_number' => 'ORD-'.$outlet->code.'-'.now()->format('YmdHis').'-'.random_int(100, 999),
                    'idempotency_key' => $validated['idempotency_key'] ?? null,
                    'status' => 'pending',
                    'payment_status' => $validated['payment_method'] === 'ipaymu' ? 'pending' : 'unpaid',
                    'subtotal' => $subtotal,
                    'tax_total' => $taxTotal,
                    'grand_total' => $grandTotal,
                    'gross_profit' => round($subtotal - $totalCost, 2),
                    'notes' => $validated['notes'] ?? 'Self-Order Pelanggan',
                ]);

                foreach ($preparedItems as $item) {
                    SaleItem::create([
                        'sale_id' => $sale->id,
                        'product_id' => $item['product']->id,
                        'sku' => $item['product']->sku,
                        'product_name' => $item['product']->name,
                        'unit_name' => $item['product']->unit_name,
                        'conversion_qty' => 1,
                        'qty' => $item['qty'],
                        'cost_price' => $item['product']->cost_price,
                        'unit_price' => $item['unit_price'],
                        'discount_type' => 'none',
                        'discount_value' => 0,
                        'discount_amount' => 0,
                        'tax_rate' => $item['tax_rate'],
                        'tax_amount' => $item['tax_amount'],
                        'subtotal' => $item['subtotal'],
                        'total' => $item['total'],
                    ]);
                }

                Payment::create([
                    'business_id' => $outlet->business_id,
                    'outlet_id' => $outlet->id,
                    'sale_id' => $sale->id,
                    'user_id' => $staffUser->id,
                    'payment_method' => $validated['payment_method'],
                    'provider' => $validated['payment_method'] === 'ipaymu' ? 'ipaymu' : null,
                    'amount' => $grandTotal,
                    'tendered_amount' => $grandTotal,
                    'status' => 'pending',
                    'gateway_order_id' => $validated['payment_method'] === 'ipaymu' ? $sale->invoice_number.'-IP' : null,
                ]);

                return $sale->load(['items', 'payments', 'outlet', 'customer']);
            });

            $ipaymuData = null;
            $ipaymuConfigured = ! empty(config('ipaymu.va')) && ! empty(config('ipaymu.api_key'));
            if ($validated['payment_method'] === 'ipaymu' && $ipaymuConfigured) {
                $payment = $sale->payments->first();
                if ($payment) {
                    $ipaymuData = $this->ipaymuService->createDirectQrisPayment($sale, $payment);
                }
            }

            return response()->json([
                'message' => $validated['payment_method'] === 'ipaymu'
                    ? ($ipaymuConfigured
                        ? 'Silakan scan QRIS iPaymu untuk menyelesaikan pembayaran.'
                        : 'Pesanan dibuat, namun IPAYMU_VA & IPAYMU_API_KEY belum diisi di .env.')
                    : 'Pesanan dibuat! Tunjukkan nomor pesanan ini ke kasir untuk pembayaran tunai.',
                'sale' => $sale->fresh(['items', 'payments', 'outlet', 'customer']),
                'ipaymu' => $ipaymuData,
                'ipaymu_configured' => $ipaymuConfigured,
            ], 201);
        } catch (Throwable $e) {
            return response()->json(['message' => $e->getMessage()], 422);
        }
    }
}
