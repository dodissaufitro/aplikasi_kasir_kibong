<?php

namespace App\Services;

use App\Models\CashierShift;
use App\Models\Customer;
use App\Models\LoyaltyPoint;
use App\Models\Outlet;
use App\Models\Payment;
use App\Models\Product;
use App\Models\ProductUnit;
use App\Models\ProductVariant;
use App\Models\Sale;
use App\Models\SaleItem;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use RuntimeException;

class CheckoutService
{
    public function __construct(
        private InventoryService $inventoryService,
        private PromotionService $promotionService,
        private ShiftService $shiftService,
    ) {}

    public function checkout(User $user, Outlet $outlet, array $payload): Sale
    {
        $idempotencyKey = $payload['idempotency_key'] ?? null;
        if ($idempotencyKey) {
            $existing = Sale::with(['items', 'payments', 'customer', 'outlet'])
                ->where('idempotency_key', $idempotencyKey)
                ->first();
            if ($existing) {
                return $existing;
            }
        }

        $isHeld = (bool) ($payload['hold'] ?? false);
        $shift = $this->shiftService->getActiveShift($outlet->id, $user->id);

        if (! $isHeld && $outlet->require_open_shift && ! $shift) {
            throw new RuntimeException('Shift kasir belum dibuka. Silakan buka shift terlebih dahulu.');
        }

        return DB::transaction(function () use ($user, $outlet, $payload, $isHeld, $shift, $idempotencyKey) {
            $customer = ! empty($payload['customer_id'])
                ? Customer::where('business_id', $user->business_id)->find($payload['customer_id'])
                : null;

            $subtotal = 0.0;
            $itemDiscountTotal = 0.0;
            $taxTotal = 0.0;
            $totalCost = 0.0;
            $preparedItems = [];

            foreach ($payload['items'] as $row) {
                $product = Product::with('bundleItems')->where('business_id', $user->business_id)->findOrFail($row['product_id']);
                $variant = ! empty($row['product_variant_id'])
                    ? ProductVariant::where('product_id', $product->id)->find($row['product_variant_id'])
                    : null;
                $unit = ! empty($row['product_unit_id'])
                    ? ProductUnit::where('product_id', $product->id)->find($row['product_unit_id'])
                    : null;

                $qty = (float) $row['qty'];
                $conversionQty = $unit ? (float) $unit->conversion_qty : 1.0;

                $basePrice = $variant
                    ? (float) $variant->selling_price
                    : ($unit ? (float) $unit->selling_price : $this->promotionService->resolveUnitPrice($product, $qty));

                $costPrice = $variant ? (float) $variant->cost_price : (float) $product->cost_price;

                $discountType = $row['discount_type'] ?? $product->discount_type ?? 'none';
                $discountValue = (float) ($row['discount_value'] ?? $product->discount_value ?? 0);
                $itemDiscount = $this->promotionService->calculateItemDiscount($basePrice, $qty, $discountType, $discountValue);

                $lineSubtotal = round($basePrice * $qty, 2);
                $afterDiscount = max(0, $lineSubtotal - $itemDiscount);

                $taxRate = (float) ($product->tax_rate > 0 ? $product->tax_rate : $outlet->tax_rate);
                $lineTax = round($afterDiscount * ($taxRate / 100), 2);
                $lineTotal = round($afterDiscount + $lineTax, 2);

                $subtotal += $lineSubtotal;
                $itemDiscountTotal += $itemDiscount;
                $taxTotal += $lineTax;
                $totalCost += ($costPrice * $qty * $conversionQty);

                $preparedItems[] = [
                    'product' => $product,
                    'variant' => $variant,
                    'unit' => $unit,
                    'sku' => $variant?->sku ?? $product->sku,
                    'product_name' => $variant ? "{$product->name} ({$variant->name})" : $product->name,
                    'unit_name' => $unit?->unit_name ?? $product->unit_name,
                    'conversion_qty' => $conversionQty,
                    'qty' => $qty,
                    'cost_price' => $costPrice,
                    'unit_price' => $basePrice,
                    'discount_type' => $discountType,
                    'discount_value' => $discountValue,
                    'discount_amount' => $itemDiscount,
                    'tax_rate' => $taxRate,
                    'tax_amount' => $lineTax,
                    'subtotal' => $lineSubtotal,
                    'total' => $lineTotal,
                    'notes' => $row['notes'] ?? null,
                ];
            }

            $netAfterItemDiscount = max(0, $subtotal - $itemDiscountTotal);

            // Order level discount + Voucher + Member discount
            $orderDiscountType = $payload['order_discount_type'] ?? 'none';
            $orderDiscountValue = (float) ($payload['order_discount_value'] ?? 0);
            $orderDiscountAmount = $this->promotionService->calculateItemDiscount($netAfterItemDiscount, 1, $orderDiscountType, $orderDiscountValue);

            $voucher = null;
            if (! empty($payload['voucher_code'])) {
                $voucher = $this->promotionService->validateVoucher($user->business_id, $payload['voucher_code'], $netAfterItemDiscount);
                if (! $voucher) {
                    throw new RuntimeException('Kode voucher tidak valid atau tidak memenuhi syarat.');
                }
                $orderDiscountAmount += $this->promotionService->calculateVoucherDiscount($voucher, max(0, $netAfterItemDiscount - $orderDiscountAmount));
            }

            if ($customer && (float) $customer->discount_percent > 0) {
                $orderDiscountAmount += $this->promotionService->calculateCustomerDiscount($customer, max(0, $netAfterItemDiscount - $orderDiscountAmount));
            }

            $orderDiscountAmount = round(min($netAfterItemDiscount, $orderDiscountAmount), 2);
            $taxableBase = max(0, $netAfterItemDiscount - $orderDiscountAmount);
            $serviceCharge = round($taxableBase * ((float) $outlet->service_charge_rate / 100), 2);
            $grandTotal = round($taxableBase + $taxTotal + $serviceCharge, 2);
            $grossProfit = round($taxableBase - $totalCost, 2);

            $sale = Sale::create([
                'business_id' => $user->business_id,
                'outlet_id' => $outlet->id,
                'cashier_shift_id' => $shift?->id,
                'user_id' => $user->id,
                'customer_id' => $customer?->id,
                'voucher_id' => $voucher?->id,
                'invoice_number' => 'INV-'.$outlet->code.'-'.now()->format('YmdHis').'-'.strtoupper(\Illuminate\Support\Str::random(6)),
                'idempotency_key' => $idempotencyKey,
                'status' => $isHeld ? 'held' : 'pending',
                'payment_status' => 'unpaid',
                'subtotal' => $subtotal,
                'item_discount_total' => $itemDiscountTotal,
                'order_discount_type' => $orderDiscountType,
                'order_discount_value' => $orderDiscountValue,
                'order_discount_amount' => $orderDiscountAmount,
                'tax_total' => $taxTotal,
                'service_charge' => $serviceCharge,
                'grand_total' => $grandTotal,
                'paid_total' => 0,
                'change_amount' => 0,
                'gross_profit' => $grossProfit,
                'notes' => $payload['notes'] ?? null,
                'held_at' => $isHeld ? now() : null,
            ]);

            foreach ($preparedItems as $item) {
                SaleItem::create([
                    'sale_id' => $sale->id,
                    'product_id' => $item['product']->id,
                    'product_variant_id' => $item['variant']?->id,
                    'product_unit_id' => $item['unit']?->id,
                    'sku' => $item['sku'],
                    'product_name' => $item['product_name'],
                    'unit_name' => $item['unit_name'],
                    'conversion_qty' => $item['conversion_qty'],
                    'qty' => $item['qty'],
                    'cost_price' => $item['cost_price'],
                    'unit_price' => $item['unit_price'],
                    'discount_type' => $item['discount_type'],
                    'discount_value' => $item['discount_value'],
                    'discount_amount' => $item['discount_amount'],
                    'tax_rate' => $item['tax_rate'],
                    'tax_amount' => $item['tax_amount'],
                    'subtotal' => $item['subtotal'],
                    'total' => $item['total'],
                    'notes' => $item['notes'],
                ]);
            }

            if ($isHeld) {
                return $sale->load(['items', 'payments', 'customer', 'outlet']);
            }

            $paymentsInput = $payload['payments'] ?? [];
            if (empty($paymentsInput)) {
                throw new RuntimeException('Minimal satu metode pembayaran wajib dipilih.');
            }

            $totalPaidImmediate = 0.0;
            $hasPendingGateway = false;
            $cashPaid = 0.0;
            $nonCashPaid = 0.0;
            $totalTendered = 0.0;

            foreach ($paymentsInput as $pay) {
                $method = $pay['payment_method'];
                $amount = (float) $pay['amount'];
                $tendered = (float) ($pay['tendered_amount'] ?? $amount);
                $isGateway = in_array($method, ['ipaymu', 'midtrans', 'payment_gateway'], true);

                if ($isGateway) {
                    $hasPendingGateway = true;
                    $provider = $method === 'midtrans' ? 'midtrans' : 'ipaymu';
                    Payment::create([
                        'business_id' => $user->business_id,
                        'outlet_id' => $outlet->id,
                        'sale_id' => $sale->id,
                        'user_id' => $user->id,
                        'payment_method' => $method,
                        'provider' => $provider,
                        'amount' => $amount,
                        'tendered_amount' => $amount,
                        'change_amount' => 0,
                        'status' => 'pending',
                        'gateway_order_id' => $sale->invoice_number.'-G'.random_int(10, 99),
                    ]);
                } else {
                    $appliedAmount = min($amount, $grandTotal - $totalPaidImmediate);
                    $change = $method === 'cash' ? max(0, $tendered - $appliedAmount) : 0;

                    Payment::create([
                        'business_id' => $user->business_id,
                        'outlet_id' => $outlet->id,
                        'sale_id' => $sale->id,
                        'user_id' => $user->id,
                        'payment_method' => $method,
                        'provider' => $pay['provider'] ?? null,
                        'reference_number' => $pay['reference_number'] ?? null,
                        'amount' => $appliedAmount,
                        'tendered_amount' => $tendered,
                        'change_amount' => $change,
                        'status' => 'paid',
                        'paid_at' => now(),
                    ]);

                    $totalPaidImmediate += $appliedAmount;
                    $totalTendered += $tendered;
                    if ($method === 'cash') {
                        $cashPaid += $appliedAmount;
                    } else {
                        $nonCashPaid += $appliedAmount;
                    }
                }
            }

            if ($hasPendingGateway) {
                $sale->update([
                    'status' => 'pending',
                    'payment_status' => $totalPaidImmediate > 0 ? 'partial' : 'pending',
                    'paid_total' => $totalPaidImmediate,
                ]);
            } else {
                if ($totalPaidImmediate + 0.01 < $grandTotal) {
                    throw new RuntimeException('Total pembayaran kurang dari Grand Total.');
                }

                $this->finalizePaidSale($sale, $shift, $cashPaid, $nonCashPaid, max(0, $totalTendered - $grandTotal), $user->id);
            }

            if ($voucher) {
                $voucher->increment('used_count');
            }

            return $sale->fresh(['items', 'payments', 'customer', 'outlet', 'user']);
        });
    }

    public function finalizePaidSale(
        Sale $sale,
        ?CashierShift $shift = null,
        float $cashPaid = 0,
        float $nonCashPaid = 0,
        float $changeAmount = 0,
        ?int $actorUserId = null
    ): void {
        if ($sale->payment_status === 'paid' && $sale->status === 'completed') {
            return;
        }

        $sale->loadMissing('items.product.bundleItems', 'customer');

        foreach ($sale->items as $item) {
            $deductQty = (float) $item->qty * (float) $item->conversion_qty;
            if ($item->product && $item->product->is_bundle && $item->product->bundleItems->isNotEmpty()) {
                foreach ($item->product->bundleItems as $bundleComponent) {
                    $this->inventoryService->adjustStock(
                        businessId: $sale->business_id,
                        outletId: $sale->outlet_id,
                        productId: $bundleComponent->item_product_id,
                        qtyChange: -($deductQty * (float) $bundleComponent->qty),
                        type: 'sale',
                        variantId: $bundleComponent->item_variant_id,
                        userId: $actorUserId ?? $sale->user_id,
                        referenceType: Sale::class,
                        referenceId: $sale->id,
                        unitCost: (float) $item->cost_price,
                        notes: "Penjualan Bundling {$sale->invoice_number}"
                    );
                }
            } else {
                $this->inventoryService->adjustStock(
                    businessId: $sale->business_id,
                    outletId: $sale->outlet_id,
                    productId: $item->product_id,
                    qtyChange: -$deductQty,
                    type: 'sale',
                    variantId: $item->product_variant_id,
                    userId: $actorUserId ?? $sale->user_id,
                    referenceType: Sale::class,
                    referenceId: $sale->id,
                    unitCost: (float) $item->cost_price,
                    notes: "Penjualan {$sale->invoice_number}"
                );
            }
        }

        $pointsEarned = 0;
        if ($sale->customer) {
            $pointsEarned = (int) floor((float) $sale->grand_total / 10000);
            if ($pointsEarned > 0) {
                $newBalance = $sale->customer->points_balance + $pointsEarned;
                $sale->customer->update([
                    'points_balance' => $newBalance,
                    'total_spent' => (float) $sale->customer->total_spent + (float) $sale->grand_total,
                ]);

                LoyaltyPoint::create([
                    'business_id' => $sale->business_id,
                    'customer_id' => $sale->customer_id,
                    'sale_id' => $sale->id,
                    'type' => 'earn',
                    'points' => $pointsEarned,
                    'balance_after' => $newBalance,
                    'description' => "Poin dari transaksi {$sale->invoice_number}",
                    'created_by' => $actorUserId ?? $sale->user_id,
                ]);
            }
        }

        $sale->update([
            'status' => 'completed',
            'payment_status' => 'paid',
            'paid_total' => $sale->grand_total,
            'change_amount' => $changeAmount,
            'points_earned' => $pointsEarned,
            'completed_at' => now(),
        ]);

        if ($shift) {
            if ($cashPaid > 0) {
                $shift->increment('cash_sales_total', $cashPaid);
            }
            if ($nonCashPaid > 0) {
                $shift->increment('non_cash_sales_total', $nonCashPaid);
            }
            $shift->refresh();
            $shift->update([
                'expected_cash' => $this->shiftService->computeExpectedCash($shift),
            ]);
        }

        AuditLogService::log('sale.completed', $sale, null, [
            'invoice_number' => $sale->invoice_number,
            'grand_total' => $sale->grand_total,
        ], $sale->outlet_id, $sale->business_id);
    }
}
