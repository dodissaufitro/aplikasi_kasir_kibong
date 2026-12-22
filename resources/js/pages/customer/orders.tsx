import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { formatDateTime, formatIDR } from '@/lib/format';
import { Head, Link, router } from '@inertiajs/react';
import { ArrowLeft, Receipt, Search, ShoppingCart, Store, User } from 'lucide-react';
import { useState } from 'react';

interface OrderRow {
    id: number;
    invoice_number: string;
    status: string;
    payment_status: string;
    grand_total: string | number;
    created_at: string;
    outlet?: { name: string } | null;
    items: Array<{ id: number; product_name: string; qty: string | number; total: string | number }>;
    payments: Array<{ payment_method: string; payment_url?: string | null }>;
}

interface CustomerOrdersProps {
    orders: { data: OrderRow[] };
    filters?: { search?: string; status?: string };
}

export default function CustomerOrders({ orders, filters }: CustomerOrdersProps) {
    const [search, setSearch] = useState(filters?.search ?? '');
    const [status, setStatus] = useState(filters?.status ?? 'all');

    const handleSearch = (e?: React.FormEvent) => {
        e?.preventDefault();
        router.get(
            '/my-orders',
            {
                search: search || undefined,
                status: status === 'all' ? undefined : status,
            },
            { preserveState: true },
        );
    };

    return (
        <>
            <Head title="Riwayat Transaksi - Kibong POS" />
            <div className="min-h-screen bg-slate-100 pb-24 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
                {/* Indigo Header + Search */}
                <header className="sticky top-0 z-30 bg-gradient-to-r from-indigo-600 via-indigo-600 to-blue-600 px-4 py-3.5 text-white shadow-md">
                    <div className="mx-auto max-w-3xl space-y-3">
                        <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2.5">
                                <Button asChild size="icon" variant="ghost" className="h-8 w-8 rounded-full text-white hover:bg-white/15">
                                    <Link href="/">
                                        <ArrowLeft className="h-4 w-4" />
                                    </Link>
                                </Button>
                                <div>
                                    <h1 className="text-base font-bold">Riwayat Transaksi</h1>
                                    <p className="text-[11px] text-indigo-100">Pesanan khusus akun Anda</p>
                                </div>
                            </div>
                            <Badge className="bg-white/20 text-white hover:bg-white/20">{orders.data.length} Pesanan</Badge>
                        </div>

                        <form onSubmit={handleSearch} className="flex gap-2">
                            <div className="relative flex-1">
                                <Search className="absolute top-2.5 left-3 h-4 w-4 text-slate-400" />
                                <Input
                                    value={search}
                                    onChange={(e) => setSearch(e.target.value)}
                                    placeholder="Cari no. invoice atau martabak..."
                                    className="h-9 rounded-xl border-0 bg-white/95 pl-9 text-xs text-slate-900 placeholder:text-slate-400 sm:text-sm"
                                />
                            </div>
                            <Select value={status} onValueChange={setStatus}>
                                <SelectTrigger className="h-9 w-28 rounded-xl border-0 bg-white/95 text-xs text-slate-900">
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all">Semua</SelectItem>
                                    <SelectItem value="paid">Lunas</SelectItem>
                                    <SelectItem value="pending">Pending</SelectItem>
                                </SelectContent>
                            </Select>
                            <Button type="submit" variant="secondary" className="h-9 rounded-xl px-3 text-xs font-semibold text-indigo-700">
                                Cari
                            </Button>
                        </form>
                    </div>
                </header>

                <main className="mx-auto max-w-3xl space-y-3 px-3.5 py-4">
                    {orders.data.length === 0 ? (
                        <Card className="rounded-2xl p-10 text-center">
                            <Receipt className="mx-auto mb-3 h-10 w-10 text-muted-foreground" />
                            <p className="font-semibold">Tidak ada riwayat transaksi ditemukan</p>
                            <p className="mt-1 text-xs text-muted-foreground">
                                {filters?.search ? 'Coba kata kunci pencarian lain.' : 'Yuk pilih menu Martabak favorit Anda sekarang!'}
                            </p>
                            <Button asChild size="sm" className="mt-4 bg-indigo-600 text-white hover:bg-indigo-700">
                                <Link href="/">Belanja Sekarang</Link>
                            </Button>
                        </Card>
                    ) : (
                        orders.data.map((order) => (
                            <Card key={order.id} className="gap-0 overflow-hidden rounded-2xl border-slate-200/80 p-0 shadow-xs dark:border-slate-800">
                                <CardContent className="space-y-2.5 p-3.5 text-xs">
                                    <div className="flex items-start justify-between gap-2">
                                        <div>
                                            <p className="font-mono font-bold text-slate-800 dark:text-slate-100">
                                                {order.invoice_number}
                                            </p>
                                            <p className="text-[11px] text-muted-foreground">
                                                {formatDateTime(order.created_at)} · {order.outlet?.name ?? 'Kibong Mart'}
                                            </p>
                                        </div>
                                        <Badge
                                            variant={order.payment_status === 'paid' ? 'default' : 'secondary'}
                                            className={order.payment_status === 'paid' ? 'bg-emerald-600 text-white' : ''}
                                        >
                                            {order.payment_status === 'paid' ? 'Lunas' : order.status}
                                        </Badge>
                                    </div>

                                    <div className="space-y-1 rounded-xl bg-slate-50 p-2.5 dark:bg-slate-900">
                                        {order.items.map((item) => (
                                            <div key={item.id} className="flex justify-between">
                                                <span>
                                                    {Number(item.qty)}x {item.product_name}
                                                </span>
                                                <span className="font-medium">{formatIDR(item.total)}</span>
                                            </div>
                                        ))}
                                    </div>

                                    <div className="flex items-center justify-between border-t pt-2">
                                        <Badge variant="outline" className="text-[10px] uppercase">
                                            {order.payments.map((p) => p.payment_method).join(', ') || '-'}
                                        </Badge>
                                        <span className="text-sm font-extrabold text-indigo-600 dark:text-indigo-400">
                                            {formatIDR(order.grand_total)}
                                        </span>
                                    </div>
                                </CardContent>
                            </Card>
                        ))
                    )}
                </main>

                {/* Android Bottom Nav */}
                <nav className="fixed right-0 bottom-0 left-0 z-40 grid grid-cols-4 border-t border-slate-200 bg-white/95 py-2 shadow-lg backdrop-blur md:hidden dark:border-slate-800 dark:bg-slate-950/95">
                    <Link href="/" className="flex flex-col items-center gap-0.5 text-slate-500 hover:text-indigo-600 dark:text-slate-400">
                        <Store className="h-5 w-5" />
                        <span className="text-[10px] font-medium">Produk</span>
                    </Link>
                    <Link href="/" className="flex flex-col items-center gap-0.5 text-slate-500 hover:text-indigo-600 dark:text-slate-400">
                        <ShoppingCart className="h-5 w-5" />
                        <span className="text-[10px] font-medium">Belanja</span>
                    </Link>
                    <Link href="/my-orders" className="flex flex-col items-center gap-0.5 text-indigo-600 dark:text-indigo-400">
                        <Receipt className="h-5 w-5" />
                        <span className="text-[10px] font-semibold">Riwayat</span>
                    </Link>
                    <Link href="/settings/profile" className="flex flex-col items-center gap-0.5 text-slate-500 hover:text-indigo-600 dark:text-slate-400">
                        <User className="h-5 w-5" />
                        <span className="text-[10px] font-medium">Akun</span>
                    </Link>
                </nav>
            </div>
        </>
    );
}
