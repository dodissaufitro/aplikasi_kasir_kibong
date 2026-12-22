<?php

namespace App\Http\Controllers;

use App\Exports\SalesReportExport;
use App\Models\CashierShift;
use App\Models\Inventory;
use App\Models\Outlet;
use App\Models\Payment;
use App\Models\Purchase;
use App\Models\Refund;
use App\Models\Sale;
use App\Models\SaleItem;
use App\Models\User;
use Barryvdh\DomPDF\Facade\Pdf;
use Illuminate\Http\Request;
use Illuminate\Http\Response as HttpResponse;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;
use Maatwebsite\Excel\Facades\Excel;
use Symfony\Component\HttpFoundation\BinaryFileResponse;

class ReportController extends Controller
{
    public function index(Request $request): Response
    {
        $user = $request->user();
        $businessId = $user->business_id;
        $outletId = $request->integer('outlet_id') ?: null;
        $cashierId = $request->integer('user_id') ?: null;
        $dateFrom = $request->string('date_from')->trim()->toString() ?: now()->startOfMonth()->toDateString();
        $dateTo = $request->string('date_to')->trim()->toString() ?: now()->toDateString();

        $salesQuery = Sale::where('business_id', $businessId)
            ->where('status', 'completed')
            ->where('payment_status', 'paid')
            ->when($outletId, fn ($q) => $q->where('outlet_id', $outletId))
            ->when($cashierId, fn ($q) => $q->where('user_id', $cashierId))
            ->whereDate('created_at', '>=', $dateFrom)
            ->whereDate('created_at', '<=', $dateTo);

        $summary = [
            'revenue' => (float) (clone $salesQuery)->sum('grand_total'),
            'transactions' => (int) (clone $salesQuery)->count(),
            'profit' => (float) (clone $salesQuery)->sum('gross_profit'),
            'tax' => (float) (clone $salesQuery)->sum('tax_total'),
            'discounts' => (float) (clone $salesQuery)->sum('item_discount_total') + (float) (clone $salesQuery)->sum('order_discount_amount'),
            'refunds' => (float) Refund::where('business_id', $businessId)
                ->when($outletId, fn ($q) => $q->where('outlet_id', $outletId))
                ->whereDate('created_at', '>=', $dateFrom)
                ->whereDate('created_at', '<=', $dateTo)
                ->sum('amount'),
            'purchases' => (float) Purchase::where('business_id', $businessId)
                ->when($outletId, fn ($q) => $q->where('outlet_id', $outletId))
                ->whereDate('order_date', '>=', $dateFrom)
                ->whereDate('order_date', '<=', $dateTo)
                ->sum('total_amount'),
        ];

        $paymentBreakdown = Payment::select('payment_method', DB::raw('COUNT(*) as count'), DB::raw('SUM(amount) as total'))
            ->where('business_id', $businessId)
            ->where('status', 'paid')
            ->when($outletId, fn ($q) => $q->where('outlet_id', $outletId))
            ->whereDate('paid_at', '>=', $dateFrom)
            ->whereDate('paid_at', '<=', $dateTo)
            ->groupBy('payment_method')
            ->get();

        $topProducts = SaleItem::select('product_name', DB::raw('SUM(qty) as qty_sold'), DB::raw('SUM(total) as revenue'))
            ->whereHas('sale', fn ($q) => $q->where('business_id', $businessId)
                ->where('status', 'completed')
                ->when($outletId, fn ($sq) => $sq->where('outlet_id', $outletId))
                ->whereDate('created_at', '>=', $dateFrom)
                ->whereDate('created_at', '<=', $dateTo))
            ->groupBy('product_name')
            ->orderByDesc('qty_sold')
            ->limit(10)
            ->get();

        $shifts = CashierShift::with(['user:id,name', 'outlet:id,name'])
            ->where('business_id', $businessId)
            ->when($outletId, fn ($q) => $q->where('outlet_id', $outletId))
            ->whereDate('opened_at', '>=', $dateFrom)
            ->whereDate('opened_at', '<=', $dateTo)
            ->latest('opened_at')
            ->limit(15)
            ->get();

        $lowStocks = Inventory::with(['product:id,name,sku', 'outlet:id,name'])
            ->where('business_id', $businessId)
            ->when($outletId, fn ($q) => $q->where('outlet_id', $outletId))
            ->whereColumn('quantity', '<=', 'min_stock')
            ->limit(15)
            ->get();

        return Inertia::render('reports/index', [
            'summary' => $summary,
            'paymentBreakdown' => $paymentBreakdown,
            'topProducts' => $topProducts,
            'shifts' => $shifts,
            'lowStocks' => $lowStocks,
            'outlets' => Outlet::where('business_id', $businessId)->get(['id', 'name']),
            'cashiers' => User::where('business_id', $businessId)->get(['id', 'name']),
            'filters' => compact('outletId', 'cashierId', 'dateFrom', 'dateTo'),
        ]);
    }

    public function exportExcel(Request $request): BinaryFileResponse
    {
        $user = $request->user();
        $dateFrom = $request->string('date_from')->trim()->toString() ?: now()->startOfMonth()->toDateString();
        $dateTo = $request->string('date_to')->trim()->toString() ?: now()->toDateString();
        $outletId = $request->integer('outlet_id') ?: null;

        return Excel::download(
            new SalesReportExport($user->business_id, $outletId, $dateFrom, $dateTo),
            "laporan-penjualan-{$dateFrom}-{$dateTo}.xlsx"
        );
    }

    public function exportPdf(Request $request): HttpResponse
    {
        $user = $request->user();
        $dateFrom = $request->string('date_from')->trim()->toString() ?: now()->startOfMonth()->toDateString();
        $dateTo = $request->string('date_to')->trim()->toString() ?: now()->toDateString();
        $outletId = $request->integer('outlet_id') ?: null;

        $sales = Sale::with(['outlet:id,name', 'user:id,name'])
            ->where('business_id', $user->business_id)
            ->when($outletId, fn ($q) => $q->where('outlet_id', $outletId))
            ->whereDate('created_at', '>=', $dateFrom)
            ->whereDate('created_at', '<=', $dateTo)
            ->latest()
            ->get();

        $pdf = Pdf::loadView('pdf.report', [
            'sales' => $sales,
            'dateFrom' => $dateFrom,
            'dateTo' => $dateTo,
            'totalRevenue' => $sales->sum('grand_total'),
            'totalProfit' => $sales->sum('gross_profit'),
        ]);

        return $pdf->download("laporan-penjualan-{$dateFrom}-{$dateTo}.pdf");
    }
}
