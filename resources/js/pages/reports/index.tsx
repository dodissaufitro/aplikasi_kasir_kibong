import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import AppLayout from '@/layouts/app-layout';
import { formatDateTime, formatIDR } from '@/lib/format';
import { type BreadcrumbItem } from '@/types';
import { Head, router } from '@inertiajs/react';
import {
    AlertTriangle,
    Clock,
    CreditCard,
    Download,
    FileText,
    Percent,
    Receipt,
    ShoppingBag,
    SlidersHorizontal,
    TrendingUp,
} from 'lucide-react';
import { useState } from 'react';

interface ReportsProps {
    summary: {
        revenue: number;
        transactions: number;
        profit: number;
        tax: number;
        discounts: number;
        refunds: number;
        purchases: number;
    };
    paymentBreakdown: Array<{ payment_method: string; count: number; total: string | number }>;
    topProducts: Array<{ product_name: string; qty_sold: string | number; revenue: string | number }>;
    shifts?: Array<{
        id: number;
        shift_number: string;
        opened_at: string;
        expected_cash: string | number;
        actual_cash: string | number | null;
        status: string;
        user?: { name: string };
    }>;
    lowStocks?: Array<{
        id: number;
        quantity: string | number;
        min_stock: string | number;
        product: { name: string; sku: string };
        outlet: { name: string };
    }>;
    outlets: Array<{ id: number; name: string }>;
    filters: { outletId: number | null; dateFrom: string; dateTo: string };
}

const breadcrumbs: BreadcrumbItem[] = [{ title: 'Laporan', href: '/reports' }];

export default function ReportsIndex({
    summary,
    paymentBreakdown,
    topProducts,
    shifts = [],
    lowStocks = [],
    outlets,
    filters,
}: ReportsProps) {
    const [dateFrom, setDateFrom] = useState(filters.dateFrom);
    const [dateTo, setDateTo] = useState(filters.dateTo);
    const [outletId, setOutletId] = useState<string>(filters.outletId ? String(filters.outletId) : 'all');
    const [showFilters, setShowFilters] = useState(false);

    const applyFilter = () => {
        router.get(
            '/reports',
            {
                date_from: dateFrom,
                date_to: dateTo,
                outlet_id: outletId === 'all' ? undefined : outletId,
            },
            { preserveState: true },
        );
        setShowFilters(false);
    };

    const queryParams = `date_from=${dateFrom}&date_to=${dateTo}${outletId !== 'all' ? `&outlet_id=${outletId}` : ''}`;

    const compactStats = [
        {
            label: 'Total Transaksi',
            value: `${summary.transactions}x`,
            icon: Receipt,
            bg: 'bg-blue-50 text-blue-600 dark:bg-blue-950/60 dark:text-blue-400',
        },
        {
            label: 'Total Pajak',
            value: formatIDR(summary.tax),
            icon: Percent,
            bg: 'bg-amber-50 text-amber-600 dark:bg-amber-950/60 dark:text-amber-400',
        },
        {
            label: 'Total Pembelian',
            value: formatIDR(summary.purchases),
            icon: ShoppingBag,
            bg: 'bg-violet-50 text-violet-600 dark:bg-violet-950/60 dark:text-violet-400',
        },
        {
            label: 'Total Refund',
            value: formatIDR(summary.refunds),
            icon: CreditCard,
            bg: 'bg-rose-50 text-rose-600 dark:bg-rose-950/60 dark:text-rose-400',
        },
    ];

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Laporan Keuangan & Operasional" />
            <div className="flex flex-1 flex-col gap-4 p-3 sm:p-4 md:p-6">
                {/* Hero Revenue & Export Card */}
                <div className="rounded-2xl bg-gradient-to-br from-indigo-600 via-indigo-600 to-blue-600 p-4 text-white shadow-md sm:p-5">
                    <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                        <div>
                            <p className="text-xs font-medium text-indigo-100">
                                Periode {dateFrom} s/d {dateTo}
                            </p>
                            <h1 className="mt-0.5 text-2xl font-extrabold tracking-tight sm:text-3xl">
                                {formatIDR(summary.revenue)}
                            </h1>
                            <div className="mt-1.5 inline-flex items-center gap-1.5 rounded-full bg-white/15 px-2.5 py-0.5 text-xs font-medium backdrop-blur">
                                <TrendingUp className="h-3.5 w-3.5 text-emerald-300" />
                                <span>Laba Kotor: {formatIDR(summary.profit)}</span>
                            </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                            <Button
                                size="sm"
                                variant="secondary"
                                className="h-8 rounded-xl border-0 bg-white/20 px-3 text-xs text-white hover:bg-white/30"
                                onClick={() => setShowFilters((v) => !v)}
                            >
                                <SlidersHorizontal className="mr-1.5 h-3.5 w-3.5" />
                                Filter
                            </Button>
                            <Button asChild size="sm" variant="secondary" className="h-8 rounded-xl text-xs font-semibold text-indigo-700">
                                <a href={`/reports/export/excel?${queryParams}`}>
                                    <Download className="mr-1 h-3.5 w-3.5" />
                                    Excel
                                </a>
                            </Button>
                            <Button asChild size="sm" variant="secondary" className="h-8 rounded-xl text-xs font-semibold text-indigo-700">
                                <a href={`/reports/export/pdf?${queryParams}`}>
                                    <FileText className="mr-1 h-3.5 w-3.5" />
                                    PDF
                                </a>
                            </Button>
                        </div>
                    </div>

                    {showFilters && (
                        <div className="mt-4 grid grid-cols-2 gap-2 rounded-xl bg-white/10 p-3 backdrop-blur sm:flex sm:flex-wrap sm:items-center">
                            <Input
                                type="date"
                                value={dateFrom}
                                onChange={(e) => setDateFrom(e.target.value)}
                                className="h-8 border-0 bg-white text-xs text-slate-900 sm:w-36"
                            />
                            <Input
                                type="date"
                                value={dateTo}
                                onChange={(e) => setDateTo(e.target.value)}
                                className="h-8 border-0 bg-white text-xs text-slate-900 sm:w-36"
                            />
                            <Select value={outletId} onValueChange={setOutletId}>
                                <SelectTrigger className="h-8 border-0 bg-white text-xs text-slate-900 sm:w-44">
                                    <SelectValue placeholder="Semua Cabang" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all">Semua Cabang</SelectItem>
                                    {outlets.map((o) => (
                                        <SelectItem key={o.id} value={String(o.id)}>
                                            {o.name}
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

                {/* 2x2 Compact Stat Cards */}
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

                {/* Breakdown Cards */}
                <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                    <Card className="rounded-2xl border-slate-200/80 shadow-xs dark:border-slate-800">
                        <CardHeader className="pb-2">
                            <CardTitle className="text-sm font-bold sm:text-base">Rincian Metode Pembayaran</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-2 text-xs sm:text-sm">
                            {paymentBreakdown.length === 0 ? (
                                <p className="py-4 text-center text-muted-foreground">Belum ada pembayaran pada periode ini.</p>
                            ) : (
                                paymentBreakdown.map((p) => (
                                    <div key={p.payment_method} className="flex items-center justify-between rounded-xl border p-2.5">
                                        <span className="font-semibold uppercase">
                                            {p.payment_method} <Badge variant="secondary" className="ml-1 text-[10px]">{p.count}x</Badge>
                                        </span>
                                        <span className="font-bold text-indigo-600 dark:text-indigo-400">{formatIDR(p.total)}</span>
                                    </div>
                                ))
                            )}
                        </CardContent>
                    </Card>

                    <Card className="rounded-2xl border-slate-200/80 shadow-xs dark:border-slate-800">
                        <CardHeader className="pb-2">
                            <CardTitle className="text-sm font-bold sm:text-base">Produk Terlaris</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-2 text-xs sm:text-sm">
                            {topProducts.length === 0 ? (
                                <p className="py-4 text-center text-muted-foreground">Belum ada penjualan produk pada periode ini.</p>
                            ) : (
                                topProducts.map((tp, i) => (
                                    <div key={i} className="flex items-center justify-between rounded-xl border p-2.5">
                                        <span className="truncate pr-2 font-medium">
                                            {tp.product_name} <span className="text-muted-foreground">({Number(tp.qty_sold)})</span>
                                        </span>
                                        <span className="shrink-0 font-bold text-indigo-600 dark:text-indigo-400">{formatIDR(tp.revenue)}</span>
                                    </div>
                                ))
                            )}
                        </CardContent>
                    </Card>
                </div>

                {/* Shift & Low Stock Reports */}
                <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                    <Card className="rounded-2xl border-slate-200/80 shadow-xs dark:border-slate-800">
                        <CardHeader className="flex flex-row items-center justify-between pb-2">
                            <CardTitle className="text-sm font-bold sm:text-base">Laporan Shift Kasir</CardTitle>
                            <Clock className="h-4 w-4 text-muted-foreground" />
                        </CardHeader>
                        <CardContent className="space-y-2 text-xs">
                            {shifts.length === 0 ? (
                                <p className="py-4 text-center text-muted-foreground">Belum ada data shift.</p>
                            ) : (
                                shifts.map((sh) => (
                                    <div key={sh.id} className="flex items-center justify-between rounded-xl border p-2.5">
                                        <div>
                                            <p className="font-mono font-semibold">{sh.shift_number}</p>
                                            <p className="text-muted-foreground">
                                                {sh.user?.name ?? '-'} · {formatDateTime(sh.opened_at)}
                                            </p>
                                        </div>
                                        <div className="text-right">
                                            <p className="font-bold">{formatIDR(sh.expected_cash)}</p>
                                            <Badge variant={sh.status === 'open' ? 'default' : 'secondary'} className="text-[10px]">
                                                {sh.status}
                                            </Badge>
                                        </div>
                                    </div>
                                ))
                            )}
                        </CardContent>
                    </Card>

                    <Card className="rounded-2xl border-slate-200/80 shadow-xs dark:border-slate-800">
                        <CardHeader className="flex flex-row items-center justify-between pb-2">
                            <CardTitle className="text-sm font-bold sm:text-base">Laporan Stok Menipis</CardTitle>
                            <AlertTriangle className="h-4 w-4 text-amber-500" />
                        </CardHeader>
                        <CardContent className="space-y-2 text-xs">
                            {lowStocks.length === 0 ? (
                                <p className="py-4 text-center text-muted-foreground">Semua stok aman di atas batas minimum.</p>
                            ) : (
                                lowStocks.map((inv) => (
                                    <div key={inv.id} className="flex items-center justify-between rounded-xl border p-2.5">
                                        <div>
                                            <p className="font-semibold">{inv.product.name}</p>
                                            <p className="text-muted-foreground">{inv.outlet.name}</p>
                                        </div>
                                        <Badge variant="destructive" className="text-[10px]">
                                            Sisa {Number(inv.quantity)} (Min {Number(inv.min_stock)})
                                        </Badge>
                                    </div>
                                ))
                            )}
                        </CardContent>
                    </Card>
                </div>
            </div>
        </AppLayout>
    );
}
