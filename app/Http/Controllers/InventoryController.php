<?php

namespace App\Http\Controllers;

use App\Models\Inventory;
use App\Models\Outlet;
use App\Models\Product;
use App\Models\StockMovement;
use App\Models\StockTransfer;
use App\Models\StockTransferItem;
use App\Services\AuditLogService;
use App\Services\InventoryService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;
use Throwable;

class InventoryController extends Controller
{
    public function __construct(private InventoryService $inventoryService) {}

    public function index(Request $request): Response
    {
        $user = $request->user();
        $businessId = $user->business_id;
        $outletId = $request->attributes->get('active_outlet')?->id ?? $user->default_outlet_id;

        $inventories = Inventory::with(['product:id,sku,barcode,name,unit_name,cost_price,min_stock', 'variant:id,name,sku'])
            ->where('business_id', $businessId)
            ->where('outlet_id', $outletId)
            ->orderByDesc('updated_at')
            ->paginate(20)
            ->withQueryString();

        $movements = StockMovement::with(['product:id,name,sku', 'user:id,name'])
            ->where('business_id', $businessId)
            ->where('outlet_id', $outletId)
            ->latest()
            ->limit(30)
            ->get();

        $transfers = StockTransfer::with(['fromOutlet:id,name', 'toOutlet:id,name', 'items.product:id,name,sku'])
            ->where('business_id', $businessId)
            ->latest()
            ->limit(20)
            ->get();

        return Inertia::render('inventory/index', [
            'inventories' => $inventories,
            'movements' => $movements,
            'transfers' => $transfers,
            'products' => Product::where('business_id', $businessId)->where('is_active', true)->orderBy('name')->get(['id', 'name', 'sku']),
            'outlets' => Outlet::where('business_id', $businessId)->where('is_active', true)->get(['id', 'name', 'code']),
        ]);
    }

    public function adjust(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'product_id' => ['required', 'exists:products,id'],
            'product_variant_id' => ['nullable', 'exists:product_variants,id'],
            'type' => ['required', 'in:in,out,adjustment,opname'],
            'quantity' => ['required', 'numeric', 'min:0'],
            'notes' => ['nullable', 'string', 'max:500'],
        ]);

        $user = $request->user();
        $outletId = $request->attributes->get('active_outlet')?->id ?? $user->default_outlet_id;

        try {
            if ($validated['type'] === 'opname') {
                $movement = $this->inventoryService->setOpnameStock(
                    businessId: $user->business_id,
                    outletId: $outletId,
                    productId: $validated['product_id'],
                    actualQty: (float) $validated['quantity'],
                    variantId: $validated['product_variant_id'] ?? null,
                    userId: $user->id,
                    notes: $validated['notes'] ?? null
                );
            } else {
                $qtyChange = $validated['type'] === 'out'
                    ? -abs((float) $validated['quantity'])
                    : abs((float) $validated['quantity']);

                $movement = $this->inventoryService->adjustStock(
                    businessId: $user->business_id,
                    outletId: $outletId,
                    productId: $validated['product_id'],
                    qtyChange: $qtyChange,
                    type: $validated['type'],
                    variantId: $validated['product_variant_id'] ?? null,
                    userId: $user->id,
                    notes: $validated['notes'] ?? null
                );
            }

            AuditLogService::log('inventory.'.$validated['type'], $movement, null, $movement->toArray(), $outletId);

            return back()->with('success', 'Stok berhasil diperbarui dan dicatat di kartu stok.');
        } catch (Throwable $e) {
            return back()->with('error', $e->getMessage());
        }
    }

    public function transfer(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'to_outlet_id' => ['required', 'exists:outlets,id'],
            'product_id' => ['required', 'exists:products,id'],
            'qty' => ['required', 'numeric', 'gt:0'],
            'notes' => ['nullable', 'string', 'max:500'],
        ]);

        $user = $request->user();
        $fromOutletId = $request->attributes->get('active_outlet')?->id ?? $user->default_outlet_id;

        if ((int) $validated['to_outlet_id'] === (int) $fromOutletId) {
            return back()->with('error', 'Cabang tujuan tidak boleh sama dengan cabang asal.');
        }

        try {
            DB::transaction(function () use ($validated, $user, $fromOutletId) {
                $transfer = StockTransfer::create([
                    'business_id' => $user->business_id,
                    'transfer_number' => 'TRF-'.now()->format('YmdHis').'-'.random_int(100, 999),
                    'from_outlet_id' => $fromOutletId,
                    'to_outlet_id' => $validated['to_outlet_id'],
                    'status' => 'received',
                    'notes' => $validated['notes'] ?? null,
                    'created_by' => $user->id,
                    'received_by' => $user->id,
                    'shipped_at' => now(),
                    'received_at' => now(),
                ]);

                StockTransferItem::create([
                    'stock_transfer_id' => $transfer->id,
                    'product_id' => $validated['product_id'],
                    'qty_sent' => $validated['qty'],
                    'qty_received' => $validated['qty'],
                ]);

                $this->inventoryService->adjustStock(
                    businessId: $user->business_id,
                    outletId: $fromOutletId,
                    productId: $validated['product_id'],
                    qtyChange: -abs((float) $validated['qty']),
                    type: 'transfer_out',
                    userId: $user->id,
                    referenceType: StockTransfer::class,
                    referenceId: $transfer->id,
                    notes: "Transfer keluar {$transfer->transfer_number}"
                );

                $this->inventoryService->adjustStock(
                    businessId: $user->business_id,
                    outletId: (int) $validated['to_outlet_id'],
                    productId: $validated['product_id'],
                    qtyChange: abs((float) $validated['qty']),
                    type: 'transfer_in',
                    userId: $user->id,
                    referenceType: StockTransfer::class,
                    referenceId: $transfer->id,
                    notes: "Transfer masuk {$transfer->transfer_number}"
                );

                AuditLogService::log('inventory.transfer', $transfer, null, $transfer->toArray(), $fromOutletId);
            });

            return back()->with('success', 'Transfer stok antar cabang berhasil diproses.');
        } catch (Throwable $e) {
            return back()->with('error', $e->getMessage());
        }
    }
}
