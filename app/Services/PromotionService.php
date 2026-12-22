<?php

namespace App\Services;

use App\Models\Customer;
use App\Models\Product;
use App\Models\Voucher;

class PromotionService
{
    public function resolveUnitPrice(Product $product, float $qty, ?float $overrideUnitPrice = null): float
    {
        if ($overrideUnitPrice !== null) {
            return $overrideUnitPrice;
        }

        if (
            $product->wholesale_price !== null
            && $product->wholesale_min_qty > 0
            && $qty >= $product->wholesale_min_qty
        ) {
            return (float) $product->wholesale_price;
        }

        return (float) $product->selling_price;
    }

    public function calculateItemDiscount(float $unitPrice, float $qty, string $type, float $value): float
    {
        $lineTotal = $unitPrice * $qty;

        return match ($type) {
            'percentage' => round($lineTotal * min(100, max(0, $value)) / 100, 2),
            'fixed' => round(min($lineTotal, max(0, $value)), 2),
            default => 0.0,
        };
    }

    public function validateVoucher(int $businessId, string $code, float $subtotal): ?Voucher
    {
        $voucher = Voucher::where('business_id', $businessId)
            ->where('code', strtoupper(trim($code)))
            ->where('is_active', true)
            ->first();

        if (! $voucher) {
            return null;
        }

        $now = now();
        if ($voucher->starts_at && $now->lt($voucher->starts_at)) {
            return null;
        }
        if ($voucher->ends_at && $now->gt($voucher->ends_at)) {
            return null;
        }
        if ($voucher->usage_limit !== null && $voucher->used_count >= $voucher->usage_limit) {
            return null;
        }
        if ($subtotal < (float) $voucher->min_purchase) {
            return null;
        }

        return $voucher;
    }

    public function calculateVoucherDiscount(Voucher $voucher, float $subtotal): float
    {
        $discount = $voucher->discount_type === 'percentage'
            ? $subtotal * ((float) $voucher->discount_value / 100)
            : (float) $voucher->discount_value;

        if ($voucher->max_discount !== null) {
            $discount = min($discount, (float) $voucher->max_discount);
        }

        return round(min($subtotal, max(0, $discount)), 2);
    }

    public function calculateCustomerDiscount(?Customer $customer, float $subtotal): float
    {
        if (! $customer || (float) $customer->discount_percent <= 0) {
            return 0.0;
        }

        return round($subtotal * ((float) $customer->discount_percent / 100), 2);
    }
}
