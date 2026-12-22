<?php

namespace App\Http\Controllers;

use App\Models\Product;
use App\Models\Purchase;
use App\Models\PurchaseItem;
use App\Models\PurchasePayment;
use App\Models\Supplier;
use App\Services\AuditLogService;
use App\Services\InventoryService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

class PurchaseController extends Controller
{
    public function __construct(private InventoryService $inventoryService) {}

    public function index(Request $request): Response
    {
        $user = $request->user();
        $businessId = $user->business_id;
        $outletId = $request->attributes->get('active_outlet')?->id ?? $user->default_outlet_id;

        $purchases = Purchase::with(['supplier:id,name,code', 'items.product:id,name,sku', 'payments'])
            ->where('business_id', $businessId)
            ->where('outlet_id', $outletId)
            ->latest()
            ->paginate(15)
            ->withQueryString();

        return Inertia::render('purchases/index', [
            'purchases' => $purchases,
            'suppliers' => Supplier::where('business_id', $businessId)->where('is_active', true)->orderBy('name')->get(),
            'products' => Product::where('business_id', $businessId)->where('is_active', true)->orderBy('name')->get(['id', 'name', 'sku', 'cost_price']),
        ]);
    }

    public function storeSupplier(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'code' => ['required', 'string', 'max:32'],
            'name' => ['required', 'string', 'max:255'],
            'contact_person' => ['nullable', 'string', 'max:255'],
            'phone' => ['nullable', 'string', 'max:32'],
            'email' => ['nullable', 'email'],
            'address' => ['nullable', 'string'],
            'payment_terms_days' => ['nullable', 'integer', 'min:0'],
        ]);

        Supplier::create([
            ...$validated,
            'business_id' => $request->user()->business_id,
            'payment_terms_days' => $validated['payment_terms_days'] ?? 0,
            'is_active' => true,
        ]);

        return back()->with('success', 'Supplier berhasil ditambahkan.');
    }

    public function store(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'supplier_id' => ['required', 'exists:suppliers,id'],
            'invoice_number' => ['nullable', 'string', 'max:64'],
            'payment_type' => ['required', 'in:cash,credit'],
            'due_date' => ['nullable', 'date'],
            'notes' => ['nullable', 'string'],
            'receive_immediately' => ['boolean'],
            'items' => ['required', 'array', 'min:1'],
            'items.*.product_id' => ['required', 'exists:products,id'],
            'items.*.qty_ordered' => ['required', 'numeric', 'gt:0'],
            'items.*.unit_cost' => ['required', 'numeric', 'min:0'],
        ]);

        $user = $request->user();
        $outletId = $request->attributes->get('active_outlet')?->id ?? $user->default_outlet_id;

        DB::transaction(function () use ($validated, $user, $outletId) {
            $subtotal = 0;
            foreach ($validated['items'] as $item) {
                $subtotal += ((float) $item['qty_ordered']) * ((float) $item['unit_cost']);
            }

            $receiveNow = (bool) ($validated['receive_immediately'] ?? false);
            $isCash = $validated['payment_type'] === 'cash';

            $purchase = Purchase::create([
                'business_id' => $user->business_id,
                'outlet_id' => $outletId,
                'supplier_id' => $validated['supplier_id'],
                'user_id' => $user->id,
                'po_number' => 'PO-'.now()->format('YmdHis').'-'.random_int(100, 999),
                'invoice_number' => $validated['invoice_number'] ?? null,
                'order_date' => now()->toDateString(),
                'received_date' => $receiveNow ? now()->toDateString() : null,
                'payment_type' => $validated['payment_type'],
                'payment_status' => $isCash ? 'paid' : 'unpaid',
                'status' => $receiveNow ? 'received' : 'ordered',
                'due_date' => $validated['due_date'] ?? null,
                'subtotal' => $subtotal,
                'total_amount' => $subtotal,
                'paid_amount' => $isCash ? $subtotal : 0,
                'notes' => $validated['notes'] ?? null,
            ]);

            foreach ($validated['items'] as $item) {
                $qty = (float) $item['qty_ordered'];
                $cost = (float) $item['unit_cost'];
                PurchaseItem::create([
                    'purchase_id' => $purchase->id,
                    'product_id' => $item['product_id'],
                    'qty_ordered' => $qty,
                    'qty_received' => $receiveNow ? $qty : 0,
                    'unit_cost' => $cost,
                    'subtotal' => $qty * $cost,
                ]);

                if ($receiveNow) {
                    $this->inventoryService->adjustStock(
                        businessId: $user->business_id,
                        outletId: $outletId,
                        productId: $item['product_id'],
                        qtyChange: $qty,
                        type: 'purchase',
                        userId: $user->id,
                        referenceType: Purchase::class,
                        referenceId: $purchase->id,
                        unitCost: $cost,
                        notes: "Penerimaan PO {$purchase->po_number}"
                    );
                }
            }

            if ($isCash) {
                PurchasePayment::create([
                    'purchase_id' => $purchase->id,
                    'user_id' => $user->id,
                    'payment_method' => 'cash',
                    'amount' => $subtotal,
                    'payment_date' => now()->toDateString(),
                    'notes' => 'Pembayaran tunai saat PO dibuat',
                ]);
            }

            AuditLogService::log('purchase.created', $purchase, null, ['po_number' => $purchase->po_number, 'total' => $subtotal], $outletId);
        });

        return back()->with('success', 'Purchase Order berhasil dibuat.');
    }

    public function receive(Request $request, Purchase $purchase): RedirectResponse
    {
        abort_if($purchase->business_id !== $request->user()->business_id, 403);

        if ($purchase->status === 'received') {
            return back()->with('error', 'Purchase Order sudah diterima sebelumnya.');
        }

        $user = $request->user();

        DB::transaction(function () use ($purchase, $user) {
            foreach ($purchase->items as $item) {
                $remaining = (float) $item->qty_ordered - (float) $item->qty_received;
                if ($remaining > 0) {
                    $item->update(['qty_received' => $item->qty_ordered]);
                    $this->inventoryService->adjustStock(
                        businessId: $purchase->business_id,
                        outletId: $purchase->outlet_id,
                        productId: $item->product_id,
                        qtyChange: $remaining,
                        type: 'purchase',
                        userId: $user->id,
                        referenceType: Purchase::class,
                        referenceId: $purchase->id,
                        unitCost: (float) $item->unit_cost,
                        notes: "Penerimaan Barang PO {$purchase->po_number}"
                    );
                }
            }

            $purchase->update([
                'status' => 'received',
                'received_date' => now()->toDateString(),
            ]);

            AuditLogService::log('purchase.received', $purchase, null, ['po_number' => $purchase->po_number], $purchase->outlet_id);
        });

        return back()->with('success', 'Barang diterima dan stok otomatis bertambah.');
    }

    public function pay(Request $request, Purchase $purchase): RedirectResponse
    {
        abort_if($purchase->business_id !== $request->user()->business_id, 403);

        $validated = $request->validate([
            'amount' => ['required', 'numeric', 'gt:0'],
            'payment_method' => ['required', 'string', 'max:32'],
            'reference_number' => ['nullable', 'string', 'max:128'],
            'notes' => ['nullable', 'string'],
        ]);

        DB::transaction(function () use ($purchase, $validated, $request) {
            PurchasePayment::create([
                'purchase_id' => $purchase->id,
                'user_id' => $request->user()->id,
                'payment_method' => $validated['payment_method'],
                'reference_number' => $validated['reference_number'] ?? null,
                'amount' => $validated['amount'],
                'payment_date' => now()->toDateString(),
                'notes' => $validated['notes'] ?? null,
            ]);

            $newPaid = (float) $purchase->paid_amount + (float) $validated['amount'];
            $status = $newPaid >= (float) $purchase->total_amount ? 'paid' : 'partial';

            $purchase->update([
                'paid_amount' => $newPaid,
                'payment_status' => $status,
            ]);
        });

        return back()->with('success', 'Pembayaran hutang supplier berhasil dicatat.');
    }
}
