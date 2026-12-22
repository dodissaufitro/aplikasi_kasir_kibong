import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import AppLayout from '@/layouts/app-layout';
import { formatDateTime, formatIDR } from '@/lib/format';
import { type BreadcrumbItem } from '@/types';
import { Head, router } from '@inertiajs/react';
import { CheckCircle2, Eye, Printer, Receipt, RotateCcw, Search, XCircle } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';

interface SaleRow {
    id: number;
    invoice_number: string;
    created_at: string;
    status: string;
    payment_status: string;
    subtotal: string | number;
    tax_total: string | number;
    grand_total: string | number;
    notes?: string | null;
    user?: { name: string };
    customer?: { name: string; phone?: string | null } | null;
    items?: Array<{ id: number; product_name: string; unit_name?: string; qty: string | number; unit_price: string | number; total: string | number; notes?: string | null }>;
    payments: Array<{ payment_method: string }>;
}

interface SalesProps {
    sales: {
        data: SaleRow[];
    };
    filters?: { search?: string; status?: string; type?: string };
}

const breadcrumbs: BreadcrumbItem[] = [{ title: 'Riwayat Penjualan', href: '/sales' }];

export default function SalesIndex({ sales, filters }: SalesProps) {
    const [search, setSearch] = useState(filters?.search ?? '');
    const [status, setStatus] = useState(filters?.status ?? 'all');
    const [selectedSale, setSelectedSale] = useState<SaleRow | null>(null);
    const isCustomerOrderTab = filters?.type === 'customer_order';

    const applyFilter = (e?: React.FormEvent, typeOverride?: string) => {
        e?.preventDefault();
        const typeVal = typeOverride ?? filters?.type;
        router.get(
            '/sales',
            {
                search: search || undefined,
                status: status === 'all' ? undefined : status,
                type: typeVal && typeVal !== 'all' ? typeVal : undefined,
            },
            { preserveState: true },
        );
    };

    const handleConfirmPayment = (id: number) => {
        router.post(`/sales/${id}/confirm-payment`, {}, {
            onSuccess: () => toast.success('Pembayaran pesanan pelanggan dikonfirmasi!'),
            onError: () => toast.error('Gagal mengkonfirmasi pembayaran.'),
        });
    };

    const handleVoid = (id: number) => {
        const reason = window.prompt('Masukkan alasan Void transaksi:');
        if (!reason) return;
        router.post(`/sales/${id}/void`, { reason }, {
            onSuccess: () => toast.success('Transaksi di-void.'),
            onError: () => toast.error('Gagal void transaksi.'),
        });
    };

    const handleRefund = (id: number, total: number | string) => {
        const reason = window.prompt('Masukkan alasan Refund:');
        if (!reason) return;
        router.post(`/sales/${id}/refund`, { amount: Number(total), reason, restock_items: true }, {
            onSuccess: () => toast.success('Refund berhasil diproses.'),
            onError: () => toast.error('Gagal memproses refund.'),
        });
    };

    const totalCompleted = sales.data
        .filter((s) => s.payment_status === 'paid')
        .reduce((sum, s) => sum + Number(s.grand_total), 0);

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Manajemen Penjualan" />
            <div className="flex flex-1 flex-col gap-4 p-3 sm:p-4 md:p-6">
                {/* Indigo Hero Header */}
                <div className="rounded-2xl bg-gradient-to-br from-indigo-600 via-indigo-600 to-blue-600 p-4 text-white shadow-md sm:p-5">
                    <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
                        <div>
                            <p className="text-xs text-indigo-100">Total Penjualan Lunas (Halaman Ini)</p>
                            <h1 className="text-2xl font-extrabold tracking-tight">{formatIDR(totalCompleted)}</h1>
                        </div>
                        <Badge className="w-fit bg-white/20 text-white hover:bg-white/20">
                            {sales.data.length} Transaksi
                        </Badge>
                    </div>

                    <div className="mt-3 flex gap-2">
                        <Button
                            type="button"
                            size="sm"
                            variant={!isCustomerOrderTab ? 'secondary' : 'ghost'}
                            className={`h-7 rounded-full px-3 text-xs ${!isCustomerOrderTab ? 'bg-white text-indigo-700 font-bold' : 'text-white/90 hover:bg-white/15'}`}
                            onClick={() => applyFilter(undefined, 'all')}
                        >
                            Semua Penjualan
                        </Button>
                        <Button
                            type="button"
                            size="sm"
                            variant={isCustomerOrderTab ? 'secondary' : 'ghost'}
                            className={`h-7 rounded-full px-3 text-xs ${isCustomerOrderTab ? 'bg-white text-indigo-700 font-bold' : 'text-white/90 hover:bg-white/15'}`}
                            onClick={() => applyFilter(undefined, 'customer_order')}
                        >
                            Pesanan Pelanggan
                        </Button>
                    </div>

                    <form onSubmit={applyFilter} className="mt-3 flex flex-wrap gap-2">
                        <div className="relative flex-1 min-w-[160px]">
                            <Search className="absolute top-2.5 left-3 h-4 w-4 text-slate-400" />
                            <Input
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                placeholder="Cari no. invoice..."
                                className="h-9 rounded-xl border-0 bg-white/95 pl-9 text-xs text-slate-900 placeholder:text-slate-400 sm:text-sm"
                            />
                        </div>
                        <Select value={status} onValueChange={setStatus}>
                            <SelectTrigger className="h-9 w-32 rounded-xl border-0 bg-white/95 text-xs text-slate-900">
                                <SelectValue placeholder="Status" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">Semua</SelectItem>
                                <SelectItem value="completed">Completed</SelectItem>
                                <SelectItem value="pending">Pending</SelectItem>
                                <SelectItem value="voided">Voided</SelectItem>
                                <SelectItem value="refunded">Refunded</SelectItem>
                            </SelectContent>
                        </Select>
                        <Button type="submit" variant="secondary" className="h-9 rounded-xl font-semibold text-indigo-700">
                            Cari
                        </Button>
                    </form>
                </div>

                {/* Android Mobile Card List */}
                {sales.data.length === 0 ? (
                    <Card className="rounded-2xl p-8 text-center text-sm text-muted-foreground md:hidden">
                        <Receipt className="mx-auto mb-2 h-8 w-8 text-muted-foreground" />
                        Belum ada riwayat transaksi.
                    </Card>
                ) : (
                    <div className="space-y-3 md:hidden">
                        {sales.data.map((s) => (
                            <Card key={s.id} className="gap-0 overflow-hidden rounded-2xl border-slate-200/80 p-0 shadow-xs dark:border-slate-800">
                                <CardContent className="space-y-2.5 p-3.5 text-xs">
                                    <div className="flex items-start justify-between gap-2">
                                        <div className="min-w-0">
                                            <p className="truncate font-mono text-xs font-bold text-slate-800 dark:text-slate-100">
                                                {s.invoice_number}
                                            </p>
                                            <p className="text-[11px] text-muted-foreground">
                                                {formatDateTime(s.created_at)}
                                            </p>
                                        </div>
                                        <Badge
                                            variant={s.payment_status === 'paid' ? 'default' : 'secondary'}
                                            className={`shrink-0 whitespace-nowrap text-[10px] ${
                                                s.payment_status === 'paid'
                                                    ? 'bg-emerald-600 text-white'
                                                    : 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
                                            }`}
                                        >
                                            {s.status === 'refunded'
                                                ? 'Refund'
                                                : s.status === 'voided'
                                                  ? 'Void'
                                                  : s.payment_status === 'paid'
                                                    ? 'Lunas'
                                                    : 'Belum Diproses'}
                                        </Badge>
                                    </div>

                                    <div className="flex items-center justify-between gap-2 rounded-xl bg-slate-50 px-2.5 py-2 dark:bg-slate-900">
                                        <div className="min-w-0">
                                            <p className="truncate font-medium">
                                                {s.customer?.name ?? 'Pelanggan Umum'}
                                                {s.customer?.phone && s.customer.phone !== '-' ? ` (${s.customer.phone})` : ''}
                                            </p>
                                            <p className="text-[10px] text-muted-foreground">Kasir: {s.user?.name ?? '-'}</p>
                                        </div>
                                        <Badge variant="outline" className="shrink-0 text-[10px] uppercase">
                                            {s.payments.map((p) => p.payment_method).join(', ') || '-'}
                                        </Badge>
                                    </div>

                                    {s.items && s.items.length > 0 && (
                                        <div className="space-y-1 rounded-xl border border-dashed px-2.5 py-2 text-[11px]">
                                            {s.items.map((item) => (
                                                <div key={item.id} className="flex justify-between gap-2">
                                                    <span className="truncate font-medium">
                                                        {Number(item.qty)}x {item.product_name}
                                                    </span>
                                                    <span className="shrink-0 text-muted-foreground">{formatIDR(item.total)}</span>
                                                </div>
                                            ))}
                                        </div>
                                    )}

                                    <div className="space-y-2 border-t pt-2">
                                        <div className="flex items-center justify-between">
                                            <span className="text-[11px] text-muted-foreground">Total Bayar</span>
                                            <span className="text-base font-extrabold text-indigo-600 dark:text-indigo-400">
                                                {formatIDR(s.grand_total)}
                                            </span>
                                        </div>
                                        <div className="flex flex-wrap items-center gap-1.5">
                                            <Button
                                                size="sm"
                                                variant="outline"
                                                className="h-8 flex-1 rounded-xl px-2 text-xs"
                                                onClick={() => setSelectedSale(s)}
                                            >
                                                <Eye className="mr-1 h-3.5 w-3.5" /> Detail
                                            </Button>
                                            {s.status === 'pending' && (
                                                <Button
                                                    size="sm"
                                                    className="h-8 flex-1 rounded-xl bg-emerald-600 px-2 text-xs text-white hover:bg-emerald-700"
                                                    onClick={() => handleConfirmPayment(s.id)}
                                                >
                                                    <CheckCircle2 className="mr-1 h-3.5 w-3.5" /> Selesaikan
                                                </Button>
                                            )}
                                            <Button asChild size="sm" variant="outline" className="h-8 flex-1 rounded-xl px-2 text-xs">
                                                <a href={`/pos/sales/${s.id}/receipt-pdf`} target="_blank" rel="noreferrer">
                                                    <Printer className="mr-1 h-3.5 w-3.5" /> Struk
                                                </a>
                                            </Button>
                                            {s.status === 'completed' && (
                                                <>
                                                    <Button
                                                        size="sm"
                                                        variant="outline"
                                                        className="h-8 rounded-xl px-2"
                                                        onClick={() => handleRefund(s.id, s.grand_total)}
                                                        title="Refund"
                                                    >
                                                        <RotateCcw className="h-3.5 w-3.5 text-amber-600" />
                                                    </Button>
                                                    <Button
                                                        size="sm"
                                                        variant="outline"
                                                        className="h-8 rounded-xl px-2"
                                                        onClick={() => handleVoid(s.id)}
                                                        title="Void"
                                                    >
                                                        <XCircle className="h-3.5 w-3.5 text-destructive" />
                                                    </Button>
                                                </>
                                            )}
                                        </div>
                                    </div>
                                </CardContent>
                            </Card>
                        ))}
                    </div>
                )}

                {/* Desktop Table */}
                <Card className="hidden md:block rounded-2xl border-slate-200/80 shadow-xs dark:border-slate-800">
                    <CardContent className="p-4 overflow-x-auto">
                        <table className="w-full text-sm">
                            <thead>
                                <tr className="border-b text-left text-muted-foreground">
                                    <th className="pb-2 font-medium">Invoice</th>
                                    <th className="pb-2 font-medium">Tanggal</th>
                                    <th className="pb-2 font-medium">Kasir</th>
                                    <th className="pb-2 font-medium">Pelanggan</th>
                                    <th className="pb-2 font-medium">Metode</th>
                                    <th className="pb-2 font-medium">Status</th>
                                    <th className="pb-2 text-right font-medium">Grand Total</th>
                                    <th className="pb-2 text-right font-medium">Aksi</th>
                                </tr>
                            </thead>
                            <tbody>
                                {sales.data.map((s) => (
                                    <tr key={s.id} className="border-b last:border-0">
                                        <td className="py-2.5 font-mono text-xs">{s.invoice_number}</td>
                                        <td className="py-2.5 text-xs">{formatDateTime(s.created_at)}</td>
                                        <td className="py-2.5">{s.user?.name ?? '-'}</td>
                                        <td className="py-2.5">{s.customer?.name ?? 'Umum'}</td>
                                        <td className="py-2.5 text-xs uppercase">{s.payments.map((p) => p.payment_method).join(', ') || '-'}</td>
                                        <td className="py-2.5">
                                            <Badge variant={s.payment_status === 'paid' ? 'default' : 'secondary'}>
                                                {s.status} / {s.payment_status}
                                            </Badge>
                                        </td>
                                        <td className="py-2.5 text-right font-semibold">{formatIDR(s.grand_total)}</td>
                                        <td className="py-2.5 text-right space-x-1">
                                            <Button size="sm" variant="ghost" onClick={() => setSelectedSale(s)} title="Lihat Detail Pesanan">
                                                <Eye className="h-4 w-4 text-indigo-600" />
                                            </Button>
                                            {s.status === 'pending' && (
                                                <Button
                                                    size="sm"
                                                    variant="ghost"
                                                    className="text-emerald-600"
                                                    onClick={() => handleConfirmPayment(s.id)}
                                                    title="Selesaikan Pesanan"
                                                >
                                                    <CheckCircle2 className="h-4 w-4" />
                                                </Button>
                                            )}
                                            <Button asChild size="sm" variant="ghost" title="Cetak Ulang Struk">
                                                <a href={`/pos/sales/${s.id}/receipt-pdf`} target="_blank" rel="noreferrer">
                                                    <Printer className="h-4 w-4" />
                                                </a>
                                            </Button>
                                            {s.status === 'completed' && (
                                                <>
                                                    <Button size="sm" variant="ghost" onClick={() => handleRefund(s.id, s.grand_total)} title="Refund">
                                                        <RotateCcw className="h-4 w-4 text-amber-600" />
                                                    </Button>
                                                    <Button size="sm" variant="ghost" onClick={() => handleVoid(s.id)} title="Void">
                                                        <XCircle className="h-4 w-4 text-destructive" />
                                                    </Button>
                                                </>
                                            )}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </CardContent>
                </Card>
            </div>

            {/* Detail Pesanan Modal */}
            <Dialog open={!!selectedSale} onOpenChange={() => setSelectedSale(null)}>
                <DialogContent className="max-w-md">
                    <DialogHeader>
                        <DialogTitle>Detail Pesanan</DialogTitle>
                    </DialogHeader>
                    {selectedSale && (
                        <div className="space-y-4 text-sm">
                            <div className="rounded-xl bg-slate-50 p-3 text-xs space-y-1 dark:bg-slate-900">
                                <div className="flex justify-between">
                                    <span className="text-muted-foreground">No. Invoice</span>
                                    <span className="font-mono font-bold">{selectedSale.invoice_number}</span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-muted-foreground">Pelanggan</span>
                                    <span className="font-semibold">
                                        {selectedSale.customer?.name ?? 'Umum'}
                                        {selectedSale.customer?.phone && selectedSale.customer.phone !== '-' ? ` (${selectedSale.customer.phone})` : ''}
                                    </span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-muted-foreground">Waktu</span>
                                    <span>{formatDateTime(selectedSale.created_at)}</span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-muted-foreground">Metode Bayar</span>
                                    <span className="uppercase font-medium">{selectedSale.payments.map((p) => p.payment_method).join(', ')}</span>
                                </div>
                            </div>

                            <div className="space-y-2">
                                <p className="text-xs font-semibold text-muted-foreground">Item Pesanan:</p>
                                <div className="max-h-56 space-y-2 overflow-y-auto rounded-xl border p-3 text-xs">
                                    {selectedSale.items?.map((item) => (
                                        <div key={item.id} className="flex items-start justify-between gap-2 border-b pb-2 last:border-0 last:pb-0">
                                            <div>
                                                <p className="font-semibold">{item.product_name}</p>
                                                <p className="text-muted-foreground">
                                                    {Number(item.qty)} {item.unit_name ?? 'pcs'} x {formatIDR(item.unit_price)}
                                                </p>
                                            </div>
                                            <span className="font-bold">{formatIDR(item.total)}</span>
                                        </div>
                                    ))}
                                </div>
                            </div>

                            <div className="space-y-1 border-t pt-2 text-xs">
                                <div className="flex justify-between">
                                    <span className="text-muted-foreground">Subtotal</span>
                                    <span>{formatIDR(selectedSale.subtotal)}</span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-muted-foreground">Pajak</span>
                                    <span>{formatIDR(selectedSale.tax_total)}</span>
                                </div>
                                <div className="flex justify-between text-sm font-extrabold text-indigo-600">
                                    <span>Grand Total</span>
                                    <span>{formatIDR(selectedSale.grand_total)}</span>
                                </div>
                            </div>

                            <div className="flex gap-2">
                                {selectedSale.status === 'pending' && (
                                    <Button
                                        className="flex-1 bg-emerald-600 text-white hover:bg-emerald-700"
                                        onClick={() => {
                                            handleConfirmPayment(selectedSale.id);
                                            setSelectedSale(null);
                                        }}
                                    >
                                        <CheckCircle2 className="mr-1.5 h-4 w-4" /> Selesaikan
                                    </Button>
                                )}
                                <Button asChild variant="outline" className="flex-1">
                                    <a href={`/pos/sales/${selectedSale.id}/receipt-pdf`} target="_blank" rel="noreferrer">
                                        <Printer className="mr-1.5 h-4 w-4" /> Cetak Struk
                                    </a>
                                </Button>
                            </div>
                        </div>
                    )}
                </DialogContent>
            </Dialog>
        </AppLayout>
    );
}
