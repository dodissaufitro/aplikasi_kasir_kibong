<?php

namespace App\Http\Controllers;

use App\Models\Category;
use App\Models\Customer;
use App\Models\Outlet;
use App\Models\Product;
use App\Models\Sale;
use App\Services\CheckoutService;
use App\Services\IpaymuService;
use App\Services\MidtransService;
use App\Services\ShiftService;
use Barryvdh\DomPDF\Facade\Pdf;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response as HttpResponse;
use Inertia\Inertia;
use Inertia\Response;
use Throwable;

class PosController extends Controller
{
    public function __construct(
        private CheckoutService $checkoutService,
        private ShiftService $shiftService,
        private MidtransService $midtransService,
        private IpaymuService $ipaymuService,
    ) {}

    public function index(Request $request): Response
    {
        $user = $request->user();
        $businessId = $user->business_id;
        $outlet = $request->attributes->get('active_outlet') ?? Outlet::findOrFail($user->default_outlet_id);

        $products = Product::with([
            'category:id,name',
            'variants' => fn ($q) => $q->where('is_active', true),
            'units',
            'inventories' => fn ($q) => $q->where('outlet_id', $outlet->id),
        ])
            ->where('business_id', $businessId)
            ->where('is_active', true)
            ->orderBy('name')
            ->get();

        $activeShift = $this->shiftService->getActiveShift($outlet->id, $user->id);

        $heldSales = Sale::with(['items', 'customer:id,name'])
            ->where('outlet_id', $outlet->id)
            ->where('status', 'held')
            ->latest('held_at')
            ->get();

        return Inertia::render('pos/index', [
            'products' => $products,
            'categories' => Category::where('business_id', $businessId)->where('is_active', true)->orderBy('name')->get(['id', 'name']),
            'customers' => Customer::where('business_id', $businessId)->where('is_active', true)->orderBy('name')->get(['id', 'customer_code', 'name', 'phone', 'membership_level', 'points_balance', 'discount_percent']),
            'activeShift' => $activeShift,
            'heldSales' => $heldSales,
            'outlet' => $outlet,
            'midtransClientKey' => config('midtrans.client_key'),
            'midtransIsProduction' => config('midtrans.is_production'),
        ]);
    }

    public function checkout(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'idempotency_key' => ['nullable', 'string', 'max:100'],
            'customer_id' => ['nullable', 'exists:customers,id'],
            'voucher_code' => ['nullable', 'string', 'max:64'],
            'order_discount_type' => ['nullable', 'in:none,percentage,fixed'],
            'order_discount_value' => ['nullable', 'numeric', 'min:0'],
            'hold' => ['boolean'],
            'notes' => ['nullable', 'string', 'max:500'],
            'items' => ['required', 'array', 'min:1'],
            'items.*.product_id' => ['required', 'exists:products,id'],
            'items.*.product_variant_id' => ['nullable', 'exists:product_variants,id'],
            'items.*.product_unit_id' => ['nullable', 'exists:product_units,id'],
            'items.*.qty' => ['required', 'numeric', 'gt:0'],
            'items.*.discount_type' => ['nullable', 'in:none,percentage,fixed'],
            'items.*.discount_value' => ['nullable', 'numeric', 'min:0'],
            'items.*.notes' => ['nullable', 'string', 'max:255'],
            'payments' => ['nullable', 'array'],
            'payments.*.payment_method' => ['required_with:payments', 'string', 'max:32'],
            'payments.*.amount' => ['required_with:payments', 'numeric', 'min:0'],
            'payments.*.tendered_amount' => ['nullable', 'numeric', 'min:0'],
            'payments.*.provider' => ['nullable', 'string', 'max:64'],
            'payments.*.reference_number' => ['nullable', 'string', 'max:128'],
        ]);

        $user = $request->user();
        $outlet = $request->attributes->get('active_outlet') ?? Outlet::findOrFail($user->default_outlet_id);

        try {
            $sale = $this->checkoutService->checkout($user, $outlet, $validated);

            $gatewayData = null;
            $ipaymuData = null;
            $pendingIpaymu = $sale->payments->first(fn ($p) => $p->provider === 'ipaymu' && $p->status === 'pending');
            $pendingMidtrans = $sale->payments->first(fn ($p) => $p->provider === 'midtrans' && $p->status === 'pending');

            if ($pendingIpaymu && ! empty(config('ipaymu.va')) && ! empty(config('ipaymu.api_key'))) {
                $ipaymuData = $this->ipaymuService->createPayment($sale, $pendingIpaymu);
            } elseif ($pendingMidtrans && ! empty(config('midtrans.server_key'))) {
                $gatewayData = $this->midtransService->createSnapTransaction($sale, $pendingMidtrans);
            }

            return response()->json([
                'message' => $sale->status === 'held' ? 'Transaksi ditahan (Hold).' : 'Transaksi berhasil diproses.',
                'sale' => $sale->fresh(['items', 'payments', 'customer', 'outlet', 'user']),
                'midtrans' => $gatewayData,
                'ipaymu' => $ipaymuData,
            ], 201);
        } catch (Throwable $e) {
            return response()->json(['message' => $e->getMessage()], 422);
        }
    }

    public function receiptPdf(Request $request, Sale $sale): HttpResponse
    {
        abort_if($sale->business_id !== $request->user()->business_id, 403);

        $sale->load(['items', 'payments', 'customer', 'outlet', 'user', 'business']);
        $width = $request->query('width', $sale->outlet->printer_width ?? '80mm');
        $paperWidth = $width === '58mm' ? 164.4 : 226.7;

        $pdf = Pdf::loadView('pdf.receipt', [
            'sale' => $sale,
            'width' => $width,
        ])->setPaper([0, 0, $paperWidth, 650], 'portrait');

        return $pdf->stream("struk-{$sale->invoice_number}.pdf");
    }
}
