<?php

namespace App\Http\Controllers;

use App\Models\Refund;
use App\Models\RefundItem;
use App\Models\Sale;
use App\Models\User;
use App\Services\AuditLogService;
use App\Services\CheckoutService;
use App\Services\InventoryService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

class SaleController extends Controller
{
    public function __construct(
        private InventoryService $inventoryService,
        private CheckoutService $checkoutService,
    ) {}

    public function index(Request $request): Response
    {
        $user = $request->user();
        $businessId = $user->business_id;

        $query = Sale::with(['outlet:id,name', 'user:id,name', 'customer:id,name,phone', 'items', 'payments', 'refunds'])
            ->where('business_id', $businessId);

        if ($outletId = $request->integer('outlet_id')) {
            $query->where('outlet_id', $outletId);
        } elseif ($activeOutlet = $request->attributes->get('active_outlet')) {
            $query->where('outlet_id', $activeOutlet->id);
        }

        if ($status = $request->string('status')->trim()->toString()) {
            $query->where('status', $status);
        }

        if ($cashierId = $request->integer('user_id')) {
            $query->where('user_id', $cashierId);
        }

        if ($method = $request->string('payment_method')->trim()->toString()) {
            $query->whereHas('payments', fn ($q) => $q->where('payment_method', $method));
        }

        if ($from = $request->date('date_from')) {
            $query->whereDate('created_at', '>=', $from);
        }

        if ($to = $request->date('date_to')) {
            $query->whereDate('created_at', '<=', $to);
        }

        if ($search = $request->string('search')->trim()->toString()) {
            $query->where('invoice_number', 'like', "%{$search}%");
        }

        if ($request->string('type')->toString() === 'customer_order') {
            $query->where('status', 'pending')
                ->where(function ($q) {
                    $q->where('invoice_number', 'like', 'ORD-%')
                        ->orWhere('notes', 'like', '%Self-Order%');
                });
        }

        return Inertia::render('sales/index', [
            'sales' => $query->latest()->paginate(20)->withQueryString(),
            'cashiers' => User::where('business_id', $businessId)->orderBy('name')->get(['id', 'name']),
            'filters' => $request->only(['search', 'status', 'user_id', 'payment_method', 'date_from', 'date_to', 'type']),
        ]);
    }

    public function confirmPayment(Request $request, Sale $sale): RedirectResponse
    {
        abort_if($sale->business_id !== $request->user()->business_id, 403);

        if ($sale->status === 'completed') {
            return back()->with('error', 'Pesanan ini sudah diselesaikan.');
        }

        if ($sale->payment_status === 'paid') {
            $sale->update(['status' => 'completed', 'completed_at' => now()]);

            return back()->with('success', 'Pesanan pelanggan ditandai selesai.');
        }

        DB::transaction(function () use ($sale, $request) {
            $sale->payments()->where('status', 'pending')->update([
                'status' => 'paid',
                'paid_at' => now(),
                'user_id' => $request->user()->id,
            ]);

            $this->checkoutService->finalizePaidSale(
                sale: $sale,
                shift: null,
                cashPaid: (float) $sale->grand_total,
                nonCashPaid: 0,
                changeAmount: 0,
                actorUserId: $request->user()->id
            );
        });

        return back()->with('success', 'Pesanan pelanggan diselesaikan & stok diperbarui.');
    }

    public function void(Request $request, Sale $sale): RedirectResponse
    {
        abort_if($sale->business_id !== $request->user()->business_id, 403);

        $validated = $request->validate([
            'reason' => ['required', 'string', 'max:255'],
        ]);

        if (in_array($sale->status, ['voided', 'cancelled'], true)) {
            return back()->with('error', 'Transaksi sudah dibatalkan/void sebelumnya.');
        }

        DB::transaction(function () use ($sale, $validated, $request) {
            if ($sale->payment_status === 'paid') {
                foreach ($sale->items as $item) {
                    $this->inventoryService->adjustStock(
                        businessId: $sale->business_id,
                        outletId: $sale->outlet_id,
                        productId: $item->product_id,
                        qtyChange: (float) $item->qty * (float) $item->conversion_qty,
                        type: 'return',
                        variantId: $item->product_variant_id,
                        userId: $request->user()->id,
                        referenceType: Sale::class,
                        referenceId: $sale->id,
                        notes: "Void transaksi {$sale->invoice_number}: {$validated['reason']}"
                    );
                }
            }

            $sale->update([
                'status' => 'voided',
                'voided_at' => now(),
                'voided_by' => $request->user()->id,
                'void_reason' => $validated['reason'],
            ]);

            Refund::create([
                'business_id' => $sale->business_id,
                'outlet_id' => $sale->outlet_id,
                'sale_id' => $sale->id,
                'user_id' => $request->user()->id,
                'refund_number' => 'VOID-'.now()->format('YmdHis').'-'.$sale->id,
                'type' => 'void',
                'amount' => $sale->paid_total,
                'reason' => $validated['reason'],
                'restock_items' => true,
                'status' => 'completed',
                'processed_at' => now(),
            ]);

            AuditLogService::log('sale.voided', $sale, null, ['reason' => $validated['reason']], $sale->outlet_id);
        });

        return back()->with('success', 'Transaksi berhasil di-void dan stok dikembalikan.');
    }

    public function refund(Request $request, Sale $sale): RedirectResponse
    {
        abort_if($sale->business_id !== $request->user()->business_id, 403);

        $validated = $request->validate([
            'amount' => ['required', 'numeric', 'gt:0'],
            'reason' => ['required', 'string', 'max:255'],
            'restock_items' => ['boolean'],
        ]);

        if ($sale->payment_status !== 'paid') {
            return back()->with('error', 'Hanya transaksi yang sudah lunas yang dapat di-refund.');
        }

        DB::transaction(function () use ($sale, $validated, $request) {
            $restock = (bool) ($validated['restock_items'] ?? true);

            $refund = Refund::create([
                'business_id' => $sale->business_id,
                'outlet_id' => $sale->outlet_id,
                'sale_id' => $sale->id,
                'user_id' => $request->user()->id,
                'refund_number' => 'REF-'.now()->format('YmdHis').'-'.$sale->id,
                'type' => 'refund',
                'amount' => $validated['amount'],
                'reason' => $validated['reason'],
                'restock_items' => $restock,
                'status' => 'completed',
                'processed_at' => now(),
            ]);

            if ($restock) {
                foreach ($sale->items as $item) {
                    RefundItem::create([
                        'refund_id' => $refund->id,
                        'sale_item_id' => $item->id,
                        'product_id' => $item->product_id,
                        'product_variant_id' => $item->product_variant_id,
                        'qty' => $item->qty,
                        'amount' => $item->total,
                    ]);

                    $this->inventoryService->adjustStock(
                        businessId: $sale->business_id,
                        outletId: $sale->outlet_id,
                        productId: $item->product_id,
                        qtyChange: (float) $item->qty * (float) $item->conversion_qty,
                        type: 'return',
                        variantId: $item->product_variant_id,
                        userId: $request->user()->id,
                        referenceType: Refund::class,
                        referenceId: $refund->id,
                        notes: "Refund {$refund->refund_number}"
                    );
                }
            }

            $isFullRefund = (float) $validated['amount'] >= (float) $sale->grand_total;
            $sale->update([
                'status' => $isFullRefund ? 'refunded' : 'partial_refund',
                'payment_status' => $isFullRefund ? 'refunded' : $sale->payment_status,
            ]);

            AuditLogService::log('sale.refunded', $refund, null, ['amount' => $validated['amount'], 'reason' => $validated['reason']], $sale->outlet_id);
        });

        return back()->with('success', 'Refund berhasil diproses.');
    }
}
