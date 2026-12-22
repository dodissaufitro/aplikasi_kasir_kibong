<?php

namespace App\Http\Controllers;

use App\Models\Inventory;
use App\Models\Outlet;
use App\Models\Payment;
use App\Models\Sale;
use App\Models\SaleItem;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

class DashboardController extends Controller
{
    public function index(Request $request): Response
    {
        $user = $request->user();
        $businessId = $user->business_id;
        $outletId = $request->integer('outlet_id') ?: ($request->attributes->get('active_outlet')?->id ?? $user->default_outlet_id);
        $date = $request->string('date')->trim()->toString() ?: now()->toDateString();
        $cashierId = $request->integer('user_id');

        $salesBase = Sale::where('business_id', $businessId)
            ->where('status', 'completed')
            ->where('payment_status', 'paid')
            ->when($outletId, fn ($q) => $q->where('outlet_id', $outletId))
            ->when($cashierId, fn ($q) => $q->where('user_id', $cashierId));

        $todaySales = (clone $salesBase)->whereDate('created_at', $date);

        $todayRevenue = (float) (clone $todaySales)->sum('grand_total');
        $todayTransactions = (int) (clone $todaySales)->count();
        $todayProfit = (float) (clone $todaySales)->sum('gross_profit');

        $todayItemsSold = (float) SaleItem::whereHas('sale', function ($q) use ($businessId, $outletId, $cashierId, $date) {
            $q->where('business_id', $businessId)
                ->where('status', 'completed')
                ->where('payment_status', 'paid')
                ->whereDate('created_at', $date)
                ->when($outletId, fn ($sq) => $sq->where('outlet_id', $outletId))
                ->when($cashierId, fn ($sq) => $sq->where('user_id', $cashierId));
        })->sum('qty');

        $cashPayments = (float) Payment::where('business_id', $businessId)
            ->where('status', 'paid')
            ->where('payment_method', 'cash')
            ->whereDate('paid_at', $date)
            ->when($outletId, fn ($q) => $q->where('outlet_id', $outletId))
            ->sum('amount');

        $digitalPayments = (float) Payment::where('business_id', $businessId)
            ->where('status', 'paid')
            ->where('payment_method', '!=', 'cash')
            ->whereDate('paid_at', $date)
            ->when($outletId, fn ($q) => $q->where('outlet_id', $outletId))
            ->sum('amount');

        $topProducts = SaleItem::select('product_name', DB::raw('SUM(qty) as total_qty'), DB::raw('SUM(total) as total_revenue'))
            ->whereHas('sale', function ($q) use ($businessId, $outletId) {
                $q->where('business_id', $businessId)
                    ->where('status', 'completed')
                    ->where('payment_status', 'paid')
                    ->when($outletId, fn ($sq) => $sq->where('outlet_id', $outletId));
            })
            ->groupBy('product_name')
            ->orderByDesc('total_qty')
            ->limit(5)
            ->get();

        // Daily chart (last 14 days)
        $dailyChart = [];
        for ($i = 13; $i >= 0; $i--) {
            $d = now()->subDays($i)->toDateString();
            $rev = (float) (clone $salesBase)->whereDate('created_at', $d)->sum('grand_total');
            $dailyChart[] = ['date' => now()->subDays($i)->format('d M'), 'revenue' => $rev];
        }

        // Monthly chart (last 6 months)
        $monthlyChart = [];
        for ($i = 5; $i >= 0; $i--) {
            $start = now()->subMonths($i)->startOfMonth();
            $end = now()->subMonths($i)->endOfMonth();
            $rev = (float) (clone $salesBase)->whereBetween('created_at', [$start, $end])->sum('grand_total');
            $monthlyChart[] = ['month' => $start->format('M Y'), 'revenue' => $rev];
        }

        $recentSales = Sale::with(['user:id,name', 'customer:id,name', 'payments'])
            ->where('business_id', $businessId)
            ->when($outletId, fn ($q) => $q->where('outlet_id', $outletId))
            ->latest()
            ->limit(8)
            ->get();

        $customerOrders = Sale::with(['customer:id,name,phone', 'items', 'payments'])
            ->where('business_id', $businessId)
            ->when($outletId, fn ($q) => $q->where('outlet_id', $outletId))
            ->where('status', 'pending')
            ->where(function ($q) {
                $q->where('invoice_number', 'like', 'ORD-%')
                    ->orWhere('notes', 'like', '%Self-Order%');
            })
            ->latest()
            ->limit(6)
            ->get();

        $lowStocks = Inventory::with(['product:id,name,sku,unit_name', 'outlet:id,name'])
            ->where('business_id', $businessId)
            ->when($outletId, fn ($q) => $q->where('outlet_id', $outletId))
            ->whereColumn('quantity', '<=', 'min_stock')
            ->orderBy('quantity')
            ->limit(8)
            ->get();

        $outletSummary = Outlet::where('business_id', $businessId)
            ->where('is_active', true)
            ->withCount(['sales' => fn ($q) => $q->whereDate('created_at', $date)->where('status', 'completed')])
            ->withSum(['sales' => fn ($q) => $q->whereDate('created_at', $date)->where('status', 'completed')], 'grand_total')
            ->get(['id', 'name', 'code', 'city']);

        return Inertia::render('dashboard', [
            'metrics' => [
                'today_revenue' => $todayRevenue,
                'today_transactions' => $todayTransactions,
                'today_items_sold' => $todayItemsSold,
                'today_profit' => $todayProfit,
                'cash_payments' => $cashPayments,
                'digital_payments' => $digitalPayments,
            ],
            'topProducts' => $topProducts,
            'dailyChart' => $dailyChart,
            'monthlyChart' => $monthlyChart,
            'recentSales' => $recentSales,
            'customerOrders' => $customerOrders,
            'lowStocks' => $lowStocks,
            'outletSummary' => $outletSummary,
            'cashiers' => User::where('business_id', $businessId)->orderBy('name')->get(['id', 'name']),
            'filters' => [
                'date' => $date,
                'outlet_id' => $outletId,
                'user_id' => $cashierId,
            ],
        ]);
    }
}
