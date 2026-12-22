<?php

namespace App\Services;

use App\Models\Inventory;
use App\Models\Outlet;
use App\Models\Product;
use App\Models\StockMovement;
use Illuminate\Support\Facades\DB;
use RuntimeException;

class InventoryService
{
    public function adjustStock(
        int $businessId,
        int $outletId,
        int $productId,
        float $qtyChange,
        string $type,
        ?int $variantId = null,
        ?int $userId = null,
        ?string $referenceType = null,
        ?int $referenceId = null,
        float $unitCost = 0,
        ?string $notes = null
    ): StockMovement {
        return DB::transaction(function () use (
            $businessId, $outletId, $productId, $qtyChange, $type,
            $variantId, $userId, $referenceType, $referenceId, $unitCost, $notes
        ) {
            $inventory = Inventory::where('outlet_id', $outletId)
                ->where('product_id', $productId)
                ->where('product_variant_id', $variantId)
                ->lockForUpdate()
                ->first();

            $product = Product::findOrFail($productId);
            $outlet = Outlet::findOrFail($outletId);

            if (! $inventory) {
                $inventory = Inventory::create([
                    'business_id' => $businessId,
                    'outlet_id' => $outletId,
                    'product_id' => $productId,
                    'product_variant_id' => $variantId,
                    'quantity' => 0,
                    'min_stock' => $product->min_stock,
                ]);
                $inventory = Inventory::where('id', $inventory->id)->lockForUpdate()->first();
            }

            $qtyBefore = (float) $inventory->quantity;
            $qtyAfter = $qtyBefore + $qtyChange;

            if ($qtyAfter < 0 && ! $outlet->allow_negative_stock) {
                throw new RuntimeException("Stok tidak mencukupi untuk produk {$product->name} (tersedia: {$qtyBefore}).");
            }

            $inventory->update(['quantity' => $qtyAfter]);

            return StockMovement::create([
                'business_id' => $businessId,
                'outlet_id' => $outletId,
                'product_id' => $productId,
                'product_variant_id' => $variantId,
                'user_id' => $userId,
                'type' => $type,
                'reference_type' => $referenceType,
                'reference_id' => $referenceId,
                'qty_change' => $qtyChange,
                'qty_before' => $qtyBefore,
                'qty_after' => $qtyAfter,
                'unit_cost' => $unitCost ?: (float) $product->cost_price,
                'notes' => $notes,
            ]);
        });
    }

    public function setOpnameStock(
        int $businessId,
        int $outletId,
        int $productId,
        float $actualQty,
        ?int $variantId = null,
        ?int $userId = null,
        ?string $notes = null
    ): StockMovement {
        return DB::transaction(function () use ($businessId, $outletId, $productId, $actualQty, $variantId, $userId, $notes) {
            $inventory = Inventory::where('outlet_id', $outletId)
                ->where('product_id', $productId)
                ->where('product_variant_id', $variantId)
                ->lockForUpdate()
                ->first();

            $qtyBefore = $inventory ? (float) $inventory->quantity : 0.0;
            $diff = $actualQty - $qtyBefore;

            return $this->adjustStock(
                businessId: $businessId,
                outletId: $outletId,
                productId: $productId,
                qtyChange: $diff,
                type: 'opname',
                variantId: $variantId,
                userId: $userId,
                notes: $notes ?: "Stock Opname: {$qtyBefore} -> {$actualQty}"
            );
        });
    }
}
