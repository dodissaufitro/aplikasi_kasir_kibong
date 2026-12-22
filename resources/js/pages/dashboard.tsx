import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import AppLayout from '@/layouts/app-layout';
import { formatDateTime, formatIDR } from '@/lib/format';
import { type BreadcrumbItem, type SharedData } from '@/types';
import { Head, Link, router, usePage } from '@inertiajs/react';
import { AlertTriangle, Banknote, CreditCard, Package, Receipt, ShoppingCart, SlidersHorizontal, TrendingUp } from 'lucide-react';
import { useState } from 'react';
import { Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';

interface DashboardProps {
    metrics: {
        today_revenue: number;
        today_transactions: number;
        today_items_sold: number;
        today_profit: number;
        cash_payments: number;
        digital_payments: number;
    };
    topProducts: Array<{ product_name: string; total_qty: number; total_revenue: number }>;
    dailyChart: Array<{ date: string; revenue: number }>;
    monthlyChart: Array<{ month: string; revenue: number }>;
    recentSales: Array<{
        id: number;
        invoice_number: string;
        grand_total: string | number;
        status: string;
        payment_status: string;
        created_at: string;
        user?: { name: string };
        customer?: { name: string } | null;
    }>;
    customerOrders?: Array<{
        id: number;
        invoice_number: string;
        grand_total: string | number;
        status: string;
        payment_status: string;
        created_at: string;
        customer?: { name: string; phone?: string | null } | null;
        items?: Array<{ id: number; product_name: string; qty: string | number }>;
    }>;
    lowStocks: Array<{
        id: number;
        quantity: string | number;
        min_stock: string | number;
        product: { name: string; sku: string; unit_name: string };
        outlet: { name: string };
    }>;
    outletSummary: Array<{
        id: number;
        name: string;
        code: string;
        city: string | null;
        sales_count: number;
        sales_sum_grand_total: string | number | null;
    }>;
    cashiers: Array<{ id: number; name: string }>;
    filters: { date: string; outlet_id: number | null; user_id: number | null };
}

const breadcrumbs: BreadcrumbItem[] = [{ title: 'Dashboard', href: '/dashboard' }];

export default function Dashboard({
    metrics,
    topProducts,
    dailyChart,
    monthlyChart,
    recentSales,
    customerOrders = [],
    lowStocks,
    outletSummary,
    cashiers,
    filters,
}: DashboardProps) {
    const { auth } = usePage<SharedData>().props;
    const [date, setDate] = useState(filters.date);
    const [outletId, setOutletId] = useState<string>(filters.outlet_id ? String(filters.outlet_id) : 'all');
    const [userId, setUserId] = useState<string>(filters.user_id ? String(filters.user_id) : 'all');
    const [showFilters, setShowFilters] = useState(false);
    const [chartMode, setChartMode] = useState<'daily' | 'monthly'>('daily');

    const applyFilter = () => {
        router.get(
            '/dashboard',
            {
                date,
                outlet_id: outletId === 'all' ? undefined : outletId,
                user_id: userId === 'all' ? undefined : userId,
            },
            { preserveState: true, preserveScroll: true },
        );
        setShowFilters(false);
    };

    const compactStats = [
        {
            label: 'Transaksi',
            value: String(metrics.today_transactions),
            icon: Receipt,
            bg: 'bg-blue-50 text-blue-600 dark:bg-blue-950/60 dark:text-blue-400',
        },
        {
            label: 'Terjual',
            value: `${metrics.today_items_sold} item`,
            icon: Package,
            bg: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400',
        },
        {
            label: 'Tunai',
            value: formatIDR(metrics.cash_payments),
            icon: Banknote,
            bg: 'bg-amber-50 text-amber-600 dark:bg-amber-950/60 dark:text-amber-400',
        },
        {
            label: 'Digital / QRIS',
            value: formatIDR(metrics.digital_payments),
            icon: CreditCard,
            bg: 'bg-cyan-50 text-cyan-600 dark:bg-cyan-950/60 dark:text-cyan-400',
        },
    ];

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Dashboard - Kibong POS" />
            <div className="flex flex-1 flex-col gap-4 p-3 sm:p-4 md:p-6">
                {/* Hero Omzet Card + Quick Actions */}
                <div className="rounded-2xl bg-gradient-to-br from-indigo-600 via-indigo-600 to-blue-600 p-4 text-white shadow-md sm:p-5">
                    <div className="flex items-start justify-between gap-2">
                        <div>
                            <p className="text-xs font-medium text-indigo-100">Omzet ({date})</p>
                            <h1 className="mt-0.5 text-2xl font-extrabold tracking-tight sm:text-3xl">
                                {formatIDR(metrics.today_revenue)}
                            </h1>
                            <div className="mt-1.5 inline-flex items-center gap-1.5 rounded-full bg-white/15 px-2.5 py-0.5 text-xs font-medium backdrop-blur">
                                <TrendingUp className="h-3.5 w-3.5 text-emerald-300" />
                                <span>Laba Kotor: {formatIDR(metrics.today_profit)}</span>
                            </div>
                        </div>

                        <div className="flex items-center gap-1.5">
                            <Button
                                size="sm"
                                variant="secondary"
                                className="h-8 rounded-xl bg-white/20 px-2.5 text-xs text-white hover:bg-white/30 border-0"
                                onClick={() => setShowFilters((v) => !v)}
                                title="Filter"
                            >
                                <SlidersHorizontal className="h-3.5 w-3.5 sm:mr-1" />
                                <span className="hidden sm:inline">Filter</span>
                            </Button>
                            <Button asChild size="sm" variant="secondary" className="h-8 rounded-xl font-semibold text-indigo-700 shadow-xs">
                                <Link href="/pos">
                                    <ShoppingCart className="mr-1.5 h-3.5 w-3.5" />
                                    Kasir
                                </Link>
                            </Button>
                        </div>
                    </div>

                    {/* Collapsible Filter Drawer */}
                    {showFilters && (
                        <div className="mt-4 grid grid-cols-2 gap-2 rounded-xl bg-white/10 p-3 backdrop-blur sm:flex sm:flex-wrap sm:items-center">
                            <Input
                                type="date"
                                value={date}
                                onChange={(e) => setDate(e.target.value)}
                                className="h-8 border-0 bg-white text-xs text-slate-900 sm:w-36"
                            />
                            <Select value={outletId} onValueChange={setOutletId}>
                                <SelectTrigger className="h-8 border-0 bg-white text-xs text-slate-900 sm:w-44">
                                    <SelectValue placeholder="Semua Cabang" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all">Semua Cabang</SelectItem>
                                    {auth.outlets?.map((o) => (
                                        <SelectItem key={o.id} value={String(o.id)}>
                                            {o.name}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                            <Select value={userId} onValueChange={setUserId}>
                                <SelectTrigger className="h-8 border-0 bg-white text-xs text-slate-900 sm:w-36">
                                    <SelectValue placeholder="Semua Kasir" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all">Semua Kasir</SelectItem>
                                    {cashiers.map((c) => (
                                        <SelectItem key={c.id} value={String(c.id)}>
                                            {c.name}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                            <Button onClick={applyFilter} size="sm" variant="secondary" className="h-8 text-xs font-bold text-indigo-700">
                                Terapkan
                            </Button>
                        </div>
                    )}
                </div>

                {/* Clean 2x2 Compact Stat Cards */}
                <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                    {compactStats.map((stat) => (
                        <Card key={stat.label} className="rounded-2xl border-slate-200/80 shadow-xs dark:border-slate-800">
                            <CardContent className="flex items-center gap-3 p-3.5">
                                <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${stat.bg}`}>
                                    <stat.icon className="h-5 w-5" />
                                </div>
                                <div className="min-w-0">
                                    <p className="text-[11px] font-medium text-muted-foreground">{stat.label}</p>
                                    <p className="truncate text-sm font-bold sm:text-base">{stat.value}</p>
                                </div>
                            </CardContent>
                        </Card>
                    ))}
                </div>

                {/* Single Clean Chart Card with Harian / Bulanan Toggle */}
                <Card className="rounded-2xl border-slate-200/80 shadow-xs dark:border-slate-800">
                    <CardHeader className="flex flex-row items-center justify-between pb-2">
                        <CardTitle className="text-sm font-bold sm:text-base">
                            Grafik Penjualan {chartMode === 'daily' ? '(14 Hari)' : '(6 Bulan)'}
                        </CardTitle>
                        <div className="flex gap-1 rounded-lg bg-slate-100 p-0.5 dark:bg-slate-800">
                            <Button
                                size="sm"
                                variant={chartMode === 'daily' ? 'default' : 'ghost'}
                                className={`h-7 rounded-md px-2.5 text-xs ${chartMode === 'daily' ? 'bg-indigo-600 text-white' : ''}`}
                                onClick={() => setChartMode('daily')}
                            >
                                Harian
                            </Button>
                            <Button
                                size="sm"
                                variant={chartMode === 'monthly' ? 'default' : 'ghost'}
                                className={`h-7 rounded-md px-2.5 text-xs ${chartMode === 'monthly' ? 'bg-indigo-600 text-white' : ''}`}
                                onClick={() => setChartMode('monthly')}
                            >
                                Bulanan
                            </Button>
                        </div>
                    </CardHeader>
                    <CardContent className="h-56 sm:h-64">
                        <ResponsiveContainer width="100%" height="100%">
                            {chartMode === 'daily' ? (
                                <LineChart data={dailyChart}>
                                    <CartesianGrid strokeDasharray="3 3" className="stroke-slate-200 dark:stroke-slate-800" />
                                    <XAxis dataKey="date" tick={{ fontSize: 10 }} />
                                    <YAxis tick={{ fontSize: 10 }} width={45} />
                                    <Tooltip formatter={(v: number) => formatIDR(v)} />
                                    <Line type="monotone" dataKey="revenue" stroke="#4F46E5" strokeWidth={2.5} dot={{ r: 2.5 }} />
                                </LineChart>
                            ) : (
                                <BarChart data={monthlyChart}>
                                    <CartesianGrid strokeDasharray="3 3" className="stroke-slate-200 dark:stroke-slate-800" />
                                    <XAxis dataKey="month" tick={{ fontSize: 10 }} />
                                    <YAxis tick={{ fontSize: 10 }} width={45} />
                                    <Tooltip formatter={(v: number) => formatIDR(v)} />
                                    <Bar dataKey="revenue" fill="#4F46E5" radius={[6, 6, 0, 0]} />
                                </BarChart>
                            )}
                        </ResponsiveContainer>
                    </CardContent>
                </Card>

                {/* Pesanan Pelanggan Masuk (Belum Diproses) */}
                <Card className="rounded-2xl border-slate-200/80 shadow-xs dark:border-slate-800">
                    <CardHeader className="flex flex-row items-center justify-between pb-2">
                        <CardTitle className="text-sm font-bold sm:text-base">Pesanan Pelanggan (Belum Diproses)</CardTitle>
                        <Button asChild variant="ghost" size="sm" className="h-7 text-xs">
                            <Link href="/sales?type=customer_order">Proses Sekarang</Link>
                        </Button>
                    </CardHeader>
                    <CardContent className="space-y-2.5">
                        {customerOrders.length === 0 ? (
                            <p className="py-3 text-center text-xs text-muted-foreground">Semua pesanan pelanggan sudah diproses.</p>
                        ) : (
                            customerOrders.map((ord) => (
                                <div key={ord.id} className="flex items-center justify-between gap-2 rounded-xl border p-3 text-xs">
                                    <div className="min-w-0">
                                        <p className="truncate font-semibold">
                                            {ord.customer?.name ?? 'Pelanggan'} · <span className="font-mono text-[11px]">{ord.invoice_number}</span>
                                        </p>
                                        <p className="truncate text-[11px] text-muted-foreground">
                                            {ord.items?.map((i) => `${Number(i.qty)}x ${i.product_name}`).join(', ')}
                                        </p>
                                    </div>
                                    <div className="shrink-0 text-right space-y-1">
                                        <p className="font-bold text-indigo-600 dark:text-indigo-400">{formatIDR(ord.grand_total)}</p>
                                        <Button
                                            size="sm"
                                            className="h-6 rounded-lg bg-emerald-600 px-2 text-[10px] text-white hover:bg-emerald-700"
                                            onClick={() => router.post(`/sales/${ord.id}/confirm-payment`)}
                                        >
                                            Selesaikan
                                        </Button>
                                    </div>
                                </div>
                            ))
                        )}
                    </CardContent>
                </Card>

                {/* Insights Grid */}
                <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
                    <Card className="rounded-2xl border-slate-200/80 shadow-xs dark:border-slate-800">
                        <CardHeader className="pb-2">
                            <CardTitle className="text-sm font-bold sm:text-base">Produk Terlaris</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-2.5">
                            {topProducts.length === 0 ? (
                                <p className="text-xs text-muted-foreground">Belum ada data penjualan.</p>
                            ) : (
                                topProducts.map((item, idx) => (
                                    <div key={idx} className="flex items-center justify-between text-xs sm:text-sm">
                                        <div className="min-w-0 pr-2">
                                            <p className="truncate font-medium">{item.product_name}</p>
                                            <p className="text-[11px] text-muted-foreground">{Number(item.total_qty)} terjual</p>
                                        </div>
                                        <span className="shrink-0 font-semibold text-indigo-600 dark:text-indigo-400">
                                            {formatIDR(item.total_revenue)}
                                        </span>
                                    </div>
                                ))
                            )}
                        </CardContent>
                    </Card>

                    <Card className="rounded-2xl border-slate-200/80 shadow-xs dark:border-slate-800">
                        <CardHeader className="flex flex-row items-center justify-between pb-2">
                            <CardTitle className="text-sm font-bold sm:text-base">Stok Menipis</CardTitle>
                            <AlertTriangle className="h-4 w-4 text-amber-500" />
                        </CardHeader>
                        <CardContent className="space-y-2.5">
                            {lowStocks.length === 0 ? (
                                <p className="text-xs text-muted-foreground">Semua stok aman di atas batas minimum.</p>
                            ) : (
                                lowStocks.map((inv) => (
                                    <div key={inv.id} className="flex items-center justify-between text-xs sm:text-sm">
                                        <div className="min-w-0 pr-2">
                                            <p className="truncate font-medium">{inv.product.name}</p>
                                            <p className="text-[11px] text-muted-foreground">{inv.outlet.name}</p>
                                        </div>
                                        <Badge variant="destructive" className="shrink-0 text-[10px]">
                                            {Number(inv.quantity)} {inv.product.unit_name}
                                        </Badge>
                                    </div>
                                ))
                            )}
                        </CardContent>
                    </Card>

                    <Card className="rounded-2xl border-slate-200/80 shadow-xs dark:border-slate-800">
                        <CardHeader className="pb-2">
                            <CardTitle className="text-sm font-bold sm:text-base">Performa Cabang</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-2">
                            {outletSummary.map((o) => (
                                <div key={o.id} className="flex items-center justify-between rounded-xl border p-2.5 text-xs sm:text-sm">
                                    <div className="min-w-0 pr-2">
                                        <p className="truncate font-medium">{o.name}</p>
                                        <p className="text-[11px] text-muted-foreground">{o.sales_count} transaksi</p>
                                    </div>
                                    <span className="shrink-0 font-semibold">{formatIDR(o.sales_sum_grand_total ?? 0)}</span>
                                </div>
                            ))}
                        </CardContent>
                    </Card>
                </div>

                {/* Recent Transactions */}
                <Card className="rounded-2xl border-slate-200/80 shadow-xs dark:border-slate-800">
                    <CardHeader className="flex flex-row items-center justify-between pb-2">
                        <CardTitle className="text-sm font-bold sm:text-base">Transaksi Terbaru</CardTitle>
                        <Button asChild variant="ghost" size="sm" className="h-7 text-xs">
                            <Link href="/sales">Lihat Semua</Link>
                        </Button>
                    </CardHeader>
                    <CardContent>
                        <div className="space-y-2 md:hidden">
                            {recentSales.length === 0 ? (
                                <p className="py-4 text-center text-xs text-muted-foreground">Belum ada transaksi.</p>
                            ) : (
                                recentSales.map((s) => {
                                    const badgeLabel =
                                        s.status === 'refunded'
                                            ? 'Refund'
                                            : s.status === 'voided'
                                              ? 'Void'
                                              : s.payment_status === 'paid'
                                                ? 'Lunas'
                                                : 'Pending';
                                    const badgeClass =
                                        s.status === 'refunded' || s.status === 'voided'
                                            ? 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/50 dark:text-rose-300'
                                            : s.payment_status === 'paid'
                                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300'
                                              : 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/50 dark:text-amber-300';

                                    return (
                                        <div key={s.id} className="rounded-xl border border-slate-200/80 p-3 text-xs space-y-1.5 dark:border-slate-800">
                                            <div className="flex items-center justify-between gap-2">
                                                <span className="min-w-0 truncate font-mono text-[11px] font-semibold text-slate-700 dark:text-slate-200">
                                                    {s.invoice_number}
                                                </span>
                                                <span className={`shrink-0 whitespace-nowrap rounded-full border px-2 py-0.5 text-[10px] font-semibold ${badgeClass}`}>
                                                    {badgeLabel}
                                                </span>
                                            </div>
                                            <div className="flex items-end justify-between gap-2">
                                                <div className="min-w-0 text-[11px] text-muted-foreground">
                                                    <p className="truncate">{s.customer?.name ?? 'Umum'} · {s.user?.name ?? '-'}</p>
                                                    <p>{formatDateTime(s.created_at)}</p>
                                                </div>
                                                <span className="shrink-0 text-sm font-extrabold text-indigo-600 dark:text-indigo-400">
                                                    {formatIDR(s.grand_total)}
                                                </span>
                                            </div>
                                        </div>
                                    );
                                })
                            )}
                        </div>

                        <div className="hidden md:block overflow-x-auto">
                            <table className="w-full text-sm">
                                <thead>
                                    <tr className="border-b text-left text-muted-foreground">
                                        <th className="pb-2 font-medium">Invoice</th>
                                        <th className="pb-2 font-medium">Waktu</th>
                                        <th className="pb-2 font-medium">Kasir</th>
                                        <th className="pb-2 font-medium">Pelanggan</th>
                                        <th className="pb-2 font-medium">Status</th>
                                        <th className="pb-2 text-right font-medium">Total</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {recentSales.length === 0 ? (
                                        <tr>
                                            <td colSpan={6} className="py-6 text-center text-muted-foreground">
                                                Belum ada transaksi.
                                            </td>
                                        </tr>
                                    ) : (
                                        recentSales.map((s) => (
                                            <tr key={s.id} className="border-b last:border-0">
                                                <td className="py-2.5 font-mono text-xs font-medium">{s.invoice_number}</td>
                                                <td className="py-2.5 text-xs">{formatDateTime(s.created_at)}</td>
                                                <td className="py-2.5">{s.user?.name ?? '-'}</td>
                                                <td className="py-2.5">{s.customer?.name ?? 'Umum'}</td>
                                                <td className="py-2.5">
                                                    <Badge variant={s.payment_status === 'paid' ? 'default' : 'secondary'}>
                                                        {s.status} / {s.payment_status}
                                                    </Badge>
                                                </td>
                                                <td className="py-2.5 text-right font-semibold">{formatIDR(s.grand_total)}</td>
                                            </tr>
                                        ))
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </CardContent>
                </Card>
            </div>
        </AppLayout>
    );
}
