import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { formatIDR, hasPermission } from '@/lib/format';
import { type SharedData } from '@/types';
import { Head, Link, router, usePage } from '@inertiajs/react';
import {
    Banknote,
    CreditCard,
    LayoutGrid,
    LogOut,
    Minus,
    Package,
    Plus,
    QrCode,
    Receipt,
    Search,
    ShoppingCart,
    Sparkles,
    Store,
    Trash2,
    User,
    UserPlus,
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';

interface ProductCatalogItem {
    id: number;
    sku: string;
    barcode: string | null;
    name: string;
    unit_name: string;
    selling_price: string | number;
    wholesale_price: string | number | null;
    wholesale_min_qty: number;
    tax_rate: string | number;
    image_path: string | null;
    category_id: number | null;
    category?: { id: number; name: string } | null;
    brand?: { id: number; name: string } | null;
    inventories?: Array<{ quantity: string | number }>;
}

interface CartItem {
    product: ProductCatalogItem;
    qty: number;
}

interface WelcomeProps {
    products: ProductCatalogItem[];
    categories: Array<{ id: number; name: string }>;
    outlet?: { id: number; name: string; tax_rate: string | number } | null;
    midtransClientKey?: string;
    midtransIsProduction?: boolean;
}

export default function Welcome({
    products = [],
    categories = [],
    outlet,
    midtransClientKey,
    midtransIsProduction,
}: WelcomeProps) {
    const { auth } = usePage<SharedData>().props;
    const [search, setSearch] = useState('');
    const [selectedCategory, setSelectedCategory] = useState<number | 'all'>('all');
    const [cart, setCart] = useState<CartItem[]>([]);
    const [showCheckout, setShowCheckout] = useState(false);

    const [customerName, setCustomerName] = useState(auth.user?.name ?? '');
    const [customerPhone, setCustomerPhone] = useState(auth.user?.phone ?? '');
    const canViewDashboard = hasPermission(auth.permissions, 'dashboard.view');
    const [paymentMethod, setPaymentMethod] = useState<'ipaymu' | 'cash'>('ipaymu');
    const [submitting, setSubmitting] = useState(false);

    const [orderResult, setOrderResult] = useState<{
        payment_method?: 'ipaymu' | 'cash';
        sale: { invoice_number: string; grand_total: string | number; payment_status: string; status: string };
        ipaymu?: { payment_url?: string; qr_string?: string; qr_image?: string; session_id?: string; reference_id?: string } | null;
        ipaymu_configured?: boolean;
        message: string;
    } | null>(null);

    useEffect(() => {
        if (!midtransClientKey) return;
        const scriptId = 'midtrans-snap-script';
        if (document.getElementById(scriptId)) return;
        const script = document.createElement('script');
        script.id = scriptId;
        script.src = midtransIsProduction
            ? 'https://app.midtrans.com/snap/snap.js'
            : 'https://app.sandbox.midtrans.com/snap/snap.js';
        script.setAttribute('data-client-key', midtransClientKey);
        document.body.appendChild(script);
    }, [midtransClientKey, midtransIsProduction]);

    const filteredProducts = useMemo(() => {
        const q = search.trim().toLowerCase();
        return products.filter((p) => {
            const matchCat = selectedCategory === 'all' || p.category_id === selectedCategory;
            const matchSearch =
                !q ||
                p.name.toLowerCase().includes(q) ||
                p.sku.toLowerCase().includes(q) ||
                (p.barcode && p.barcode.toLowerCase().includes(q));
            return matchCat && matchSearch;
        });
    }, [products, search, selectedCategory]);

    const addToCart = (product: ProductCatalogItem) => {
        if (!auth.user) {
            toast.info('Silakan daftar atau masuk akun terlebih dahulu untuk memesan.');
            router.visit('/login');
            return;
        }
        setCart((prev) => {
            const existing = prev.find((i) => i.product.id === product.id);
            if (existing) {
                return prev.map((i) => (i.product.id === product.id ? { ...i, qty: i.qty + 1 } : i));
            }
            return [...prev, { product, qty: 1 }];
        });
        toast.success(`${product.name} masuk keranjang`);
    };

    const updateQty = (productId: number, delta: number) => {
        setCart((prev) =>
            prev
                .map((i) => (i.product.id === productId ? { ...i, qty: i.qty + delta } : i))
                .filter((i) => i.qty > 0),
        );
    };

    const cartTotals = useMemo(() => {
        const defaultTax = Number(outlet?.tax_rate ?? 11);
        let subtotal = 0;
        let tax = 0;
        let count = 0;

        cart.forEach(({ product, qty }) => {
            const unitPrice =
                product.wholesale_price && product.wholesale_min_qty > 0 && qty >= product.wholesale_min_qty
                    ? Number(product.wholesale_price)
                    : Number(product.selling_price);
            const lineSub = unitPrice * qty;
            const taxRate = Number(product.tax_rate) > 0 ? Number(product.tax_rate) : defaultTax;
            subtotal += lineSub;
            tax += (lineSub * taxRate) / 100;
            count += qty;
        });

        return { subtotal, tax, grandTotal: subtotal + tax, count };
    }, [cart, outlet]);

    const handleCustomerPay = async (e: React.FormEvent) => {
        e.preventDefault();
        if (cart.length === 0) return;

        setSubmitting(true);
        try {
            const csrfToken = document.querySelector('meta[name="csrf-token"]')?.getAttribute('content') || '';
            const res = await fetch('/customer-checkout', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Accept: 'application/json',
                    'X-CSRF-TOKEN': csrfToken,
                },
                body: JSON.stringify({
                    idempotency_key: `CUST-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
                    customer_name: customerName || 'Pelanggan',
                    customer_phone: customerPhone || '-',
                    payment_method: paymentMethod,
                    items: cart.map((c) => ({ product_id: c.product.id, qty: c.qty })),
                }),
            });

            const data = await res.json();
            if (!res.ok) {
                throw new Error(data.message || 'Gagal memproses pesanan.');
            }

            setCart([]);
            setShowCheckout(false);
            setOrderResult(data);
            toast.success('Pesanan berhasil dibuat!');
            router.reload({ only: ['products'] });

            if (data.ipaymu?.payment_url) {
                window.open(data.ipaymu.payment_url, '_blank', 'noopener,noreferrer');
            }
        } catch (err) {
            toast.error(err instanceof Error ? err.message : 'Terjadi kesalahan');
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <>
            <Head title="Katalog Produk - Kibong POS" />
            <div className="min-h-screen bg-slate-100 pb-36 text-slate-900 md:pb-12 dark:bg-slate-950 dark:text-slate-100">
                {/* Android / Desktop Sticky Top Bar */}
                <header className="sticky top-0 z-30 border-b border-indigo-500/20 bg-gradient-to-r from-indigo-600 via-indigo-600 to-blue-600 text-white shadow-md md:border-slate-200/80 md:bg-white/95 md:bg-none md:text-slate-900 dark:border-slate-800 dark:md:bg-slate-950/95 dark:md:text-slate-100">
                    <div className="mx-auto flex max-w-6xl flex-col gap-3 px-3.5 py-3 md:flex-row md:items-center md:justify-between md:px-6">
                        <div className="flex items-center justify-between">
                            <Link href="/" className="flex items-center gap-2.5">
                                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/20 text-white shadow-inner backdrop-blur md:bg-indigo-600">
                                    <Store className="h-5 w-5" />
                                </div>
                                <div>
                                    <span className="text-base font-bold tracking-tight">Kibong POS</span>
                                    <p className="text-[10px] opacity-85">{outlet?.name ?? 'Self-Order Pelanggan'}</p>
                                </div>
                            </Link>

                            <div className="flex items-center gap-1.5 md:hidden">
                                {auth.user ? (
                                    <Button
                                        size="sm"
                                        variant="secondary"
                                        className="h-8 rounded-full px-3 text-xs font-semibold shadow-xs"
                                        onClick={() => setShowCheckout(true)}
                                    >
                                        <ShoppingCart className="mr-1 h-3.5 w-3.5 text-indigo-600" />
                                        {cartTotals.count}
                                    </Button>
                                ) : (
                                    <>
                                        <Button asChild size="sm" variant="secondary" className="h-8 rounded-full px-3 text-xs font-semibold">
                                            <Link href="/login">Masuk</Link>
                                        </Button>
                                        <Button asChild size="sm" variant="secondary" className="h-8 rounded-full px-3 text-xs font-semibold">
                                            <Link href="/register">Daftar</Link>
                                        </Button>
                                    </>
                                )}
                            </div>
                        </div>

                        <div className="relative flex-1 md:max-w-md">
                            <Search className="absolute top-2.5 left-3 h-4 w-4 text-slate-400" />
                            <Input
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                placeholder="Cari menu martabak..."
                                className="h-9 rounded-full border-0 bg-white/95 pl-9 text-sm text-slate-900 shadow-xs placeholder:text-slate-400 md:border md:border-slate-200 dark:bg-slate-900 dark:text-slate-100"
                            />
                        </div>

                        <div className="hidden items-center gap-2 md:flex">
                            {auth.user ? (
                                <>
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        className="relative"
                                        onClick={() => setShowCheckout(true)}
                                    >
                                        <ShoppingCart className="mr-1.5 h-4 w-4 text-indigo-600" />
                                        Keranjang ({cartTotals.count})
                                    </Button>
                                    {canViewDashboard && (
                                        <Button asChild size="sm" className="bg-indigo-600 text-white hover:bg-indigo-700">
                                            <Link href="/dashboard">
                                                <LayoutGrid className="mr-1.5 h-4 w-4" />
                                                Dashboard
                                            </Link>
                                        </Button>
                                    )}
                                    <Button asChild variant="ghost" size="sm" title="Keluar">
                                        <Link href="/logout" method="post" as="button">
                                            <LogOut className="mr-1 h-4 w-4" />
                                            Keluar ({auth.user.name})
                                        </Link>
                                    </Button>
                                </>
                            ) : (
                                <>
                                    <Button asChild variant="ghost" size="sm">
                                        <Link href="/login">Masuk</Link>
                                    </Button>
                                    <Button asChild size="sm" className="bg-indigo-600 text-white hover:bg-indigo-700">
                                        <Link href="/register">
                                            <UserPlus className="mr-1.5 h-4 w-4" />
                                            Daftar Akun
                                        </Link>
                                    </Button>
                                </>
                            )}
                        </div>
                    </div>

                    {/* Category Filter Chips */}
                    <div className="mx-auto flex max-w-6xl gap-2 overflow-x-auto px-3.5 pb-3 md:px-6 no-scrollbar">
                        <Button
                            size="sm"
                            variant={selectedCategory === 'all' ? 'secondary' : 'ghost'}
                            className={`h-7 shrink-0 rounded-full px-3.5 text-xs font-medium ${
                                selectedCategory === 'all'
                                    ? 'bg-white text-indigo-700 shadow-xs md:bg-indigo-600 md:text-white'
                                    : 'text-white/90 hover:bg-white/15 md:text-slate-600 md:hover:bg-slate-100 dark:md:text-slate-300'
                            }`}
                            onClick={() => setSelectedCategory('all')}
                        >
                            Semua ({products.length})
                        </Button>
                        {categories.map((cat) => (
                            <Button
                                key={cat.id}
                                size="sm"
                                variant={selectedCategory === cat.id ? 'secondary' : 'ghost'}
                                className={`h-7 shrink-0 rounded-full px-3.5 text-xs font-medium ${
                                    selectedCategory === cat.id
                                        ? 'bg-white text-indigo-700 shadow-xs md:bg-indigo-600 md:text-white'
                                        : 'text-white/90 hover:bg-white/15 md:text-slate-600 md:hover:bg-slate-100 dark:md:text-slate-300'
                                }`}
                                onClick={() => setSelectedCategory(cat.id)}
                            >
                                {cat.name}
                            </Button>
                        ))}
                    </div>
                </header>

                <main className="mx-auto max-w-6xl px-3 py-4 md:px-6 md:py-6">
                    {/* Promo Banner */}
                    <div className="mb-4 flex items-center justify-between rounded-2xl bg-gradient-to-r from-indigo-600 to-violet-600 px-4 py-3 text-white shadow-sm">
                        <div className="flex items-center gap-2.5">
                            <Sparkles className="h-5 w-5 shrink-0 text-amber-300" />
                            <div>
                                <p className="text-xs font-bold sm:text-sm">Pesan Langsung & Bayar Instan!</p>
                                <p className="text-[11px] text-indigo-100">Pilih produk lalu langsung bayar via QRIS / Transfer / Kasir.</p>
                            </div>
                        </div>
                    </div>

                    {/* 2-Column Product Grid */}
                    {filteredProducts.length === 0 ? (
                        <div className="flex flex-col items-center justify-center rounded-2xl border bg-card py-16 text-center shadow-xs">
                            <Package className="mb-3 h-10 w-10 text-muted-foreground" />
                            <p className="font-medium">Produk tidak ditemukan</p>
                        </div>
                    ) : (
                        <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4">
                            {filteredProducts.map((product) => {
                                const totalStock = (product.inventories ?? []).reduce(
                                    (sum, inv) => sum + Number(inv.quantity ?? 0),
                                    0,
                                );
                                const inCart = cart.find((c) => c.product.id === product.id);

                                return (
                                    <Card
                                        key={product.id}
                                        className="group flex flex-col gap-0 overflow-hidden rounded-2xl border-slate-200/80 bg-white p-0 shadow-sm transition duration-200 hover:-translate-y-0.5 hover:border-indigo-400 hover:shadow-md dark:border-slate-800 dark:bg-slate-900"
                                    >
                                        <div className="relative h-28 w-full shrink-0 overflow-hidden bg-slate-100 sm:h-36 dark:bg-slate-800">
                                            {product.image_path ? (
                                                <img
                                                    src={product.image_path}
                                                    alt={product.name}
                                                    className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                                                />
                                            ) : (
                                                <div className="flex h-full w-full items-center justify-center bg-indigo-50 dark:bg-indigo-950/40">
                                                    <Package className="h-10 w-10 text-indigo-400" />
                                                </div>
                                            )}

                                            <Badge className="absolute top-2 left-2 bg-white/90 text-[10px] font-medium text-slate-700 shadow-xs backdrop-blur hover:bg-white dark:bg-slate-900/90 dark:text-slate-200">
                                                {product.category?.name ?? 'Umum'}
                                            </Badge>

                                            <Badge
                                                variant={totalStock > 0 ? 'secondary' : 'destructive'}
                                                className="absolute right-2 bottom-2 bg-slate-900/75 text-[10px] text-white backdrop-blur hover:bg-slate-900/75"
                                            >
                                                Stok {totalStock}
                                            </Badge>
                                        </div>

                                        <CardContent className="flex flex-1 flex-col justify-between gap-2.5 p-3 sm:p-3.5">
                                            <h3 className="line-clamp-2 text-xs font-semibold leading-snug text-slate-800 sm:text-sm dark:text-slate-100">
                                                {product.name}
                                            </h3>

                                            <div className="space-y-2">
                                                <div className="flex items-baseline justify-between gap-1">
                                                    <span className="text-sm font-extrabold text-indigo-600 sm:text-base dark:text-indigo-400">
                                                        {formatIDR(product.selling_price)}
                                                    </span>
                                                    <span className="text-[10px] text-muted-foreground">/{product.unit_name}</span>
                                                </div>

                                                {inCart ? (
                                                    <div className="flex items-center justify-between gap-1 rounded-xl border border-indigo-200 bg-indigo-50/70 p-1 dark:border-indigo-900 dark:bg-indigo-950/40">
                                                        <Button
                                                            size="icon"
                                                            variant="ghost"
                                                            className="h-6 w-6 rounded-lg"
                                                            onClick={() => updateQty(product.id, -1)}
                                                        >
                                                            <Minus className="h-3.5 w-3.5" />
                                                        </Button>
                                                        <span className="text-xs font-bold text-indigo-700 dark:text-indigo-300">
                                                            {inCart.qty}
                                                        </span>
                                                        <Button
                                                            size="icon"
                                                            variant="ghost"
                                                            className="h-6 w-6 rounded-lg"
                                                            onClick={() => updateQty(product.id, 1)}
                                                        >
                                                            <Plus className="h-3.5 w-3.5" />
                                                        </Button>
                                                    </div>
                                                ) : (
                                                    <Button
                                                        size="sm"
                                                        className="h-8 w-full rounded-xl bg-indigo-600 text-xs font-semibold text-white shadow-xs hover:bg-indigo-700"
                                                        onClick={() => addToCart(product)}
                                                    >
                                                        <Plus className="mr-1 h-3.5 w-3.5" />
                                                        Tambah
                                                    </Button>
                                                )}
                                            </div>
                                        </CardContent>
                                    </Card>
                                );
                            })}
                        </div>
                    )}
                </main>

                {/* Legal & Merchant Info Footer (Syarat Verifikasi iPaymu) */}
                <footer className="mx-auto mt-8 max-w-6xl border-t border-slate-200 px-4 py-6 text-xs text-slate-500 md:px-6 dark:border-slate-800 dark:text-slate-400">
                    <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                        <div>
                            <p className="font-semibold text-slate-700 dark:text-slate-200">Kibong Retail Group (Kibong Mart)</p>
                            <p>Jl. MH Thamrin No. 10, Jakarta Pusat · admin@kibongpos.id · 021-5550101</p>
                        </div>
                        <div className="flex flex-wrap gap-4">
                            <Link href="/syarat-ketentuan" className="hover:text-indigo-600 underline">
                                Syarat & Ketentuan
                            </Link>
                            <Link href="/kebijakan-privasi" className="hover:text-indigo-600 underline">
                                Kebijakan Privasi
                            </Link>
                            <Link href="/kebijakan-refund" className="hover:text-indigo-600 underline">
                                Kebijakan Refund
                            </Link>
                        </div>
                    </div>
                </footer>

                {/* Floating Cart Bar (Direct to Payment) */}
                {cart.length > 0 && (
                    <div className="fixed right-3 bottom-16 left-3 z-40 mx-auto max-w-2xl md:bottom-5">
                        <div className="flex items-center justify-between rounded-2xl bg-indigo-600 px-4 py-3 text-white shadow-xl">
                            <div>
                                <p className="text-xs text-indigo-100">{cartTotals.count} item dipilih</p>
                                <p className="text-base font-extrabold">{formatIDR(cartTotals.grandTotal)}</p>
                            </div>
                            <Button
                                size="sm"
                                variant="secondary"
                                className="rounded-xl font-bold text-indigo-700 shadow-sm"
                                onClick={() => setShowCheckout(true)}
                            >
                                <CreditCard className="mr-1.5 h-4 w-4" />
                                Lanjut Bayar
                            </Button>
                        </div>
                    </div>
                )}

                {/* Android Bottom Navigation Bar (Mobile Only) */}
                <nav className="fixed right-0 bottom-0 left-0 z-40 grid grid-cols-4 border-t border-slate-200 bg-white/95 py-2 shadow-lg backdrop-blur md:hidden dark:border-slate-800 dark:bg-slate-950/95">
                    <Link href="/" className="flex flex-col items-center gap-0.5 text-indigo-600 dark:text-indigo-400">
                        <Store className="h-5 w-5" />
                        <span className="text-[10px] font-semibold">Produk</span>
                    </Link>
                    <button
                        type="button"
                        onClick={() => (auth.user ? setShowCheckout(true) : router.visit('/login'))}
                        className="flex flex-col items-center gap-0.5 text-slate-500 hover:text-indigo-600 dark:text-slate-400"
                    >
                        <ShoppingCart className="h-5 w-5" />
                        <span className="text-[10px] font-medium">Bayar ({cartTotals.count})</span>
                    </button>
                    <Link href={auth.user ? (canViewDashboard ? '/sales' : '/my-orders') : '/register'} className="flex flex-col items-center gap-0.5 text-slate-500 hover:text-indigo-600 dark:text-slate-400">
                        <Receipt className="h-5 w-5" />
                        <span className="text-[10px] font-medium">{auth.user ? 'Riwayat' : 'Daftar'}</span>
                    </Link>
                    <Link href={auth.user ? (canViewDashboard ? '/dashboard' : '/settings/profile') : '/login'} className="flex flex-col items-center gap-0.5 text-slate-500 hover:text-indigo-600 dark:text-slate-400">
                        <User className="h-5 w-5" />
                        <span className="text-[10px] font-medium">{auth.user ? (canViewDashboard ? 'Dashboard' : 'Akun') : 'Masuk'}</span>
                    </Link>
                </nav>
            </div>

            {/* Direct Customer Checkout & Payment Modal */}
            <Dialog open={showCheckout} onOpenChange={setShowCheckout}>
                <DialogContent className="max-w-md">
                    <DialogHeader>
                        <DialogTitle>Pembayaran Pelanggan</DialogTitle>
                    </DialogHeader>
                    {cart.length === 0 ? (
                        <p className="py-8 text-center text-sm text-muted-foreground">Keranjang belanja masih kosong.</p>
                    ) : (
                        <form onSubmit={handleCustomerPay} className="space-y-4 text-sm">
                            <div className="max-h-44 space-y-2 overflow-y-auto rounded-lg border p-2.5">
                                {cart.map(({ product, qty }) => (
                                    <div key={product.id} className="flex items-center justify-between gap-2 text-xs">
                                        <div className="flex-1">
                                            <p className="font-medium">{product.name}</p>
                                            <p className="text-muted-foreground">
                                                {qty} x {formatIDR(product.selling_price)}
                                            </p>
                                        </div>
                                        <div className="flex items-center gap-1">
                                            <Button type="button" size="icon" variant="outline" className="h-6 w-6" onClick={() => updateQty(product.id, -1)}>
                                                <Minus className="h-3 w-3" />
                                            </Button>
                                            <Button type="button" size="icon" variant="outline" className="h-6 w-6" onClick={() => updateQty(product.id, 1)}>
                                                <Plus className="h-3 w-3" />
                                            </Button>
                                            <Button
                                                type="button"
                                                size="icon"
                                                variant="ghost"
                                                className="h-6 w-6 text-destructive"
                                                onClick={() => setCart((prev) => prev.filter((c) => c.product.id !== product.id))}
                                            >
                                                <Trash2 className="h-3 w-3" />
                                            </Button>
                                        </div>
                                    </div>
                                ))}
                            </div>

                            <div className="grid grid-cols-2 gap-2">
                                <div>
                                    <Label className="text-xs">Nama (Opsional)</Label>
                                    <Input
                                        value={customerName}
                                        onChange={(e) => setCustomerName(e.target.value)}
                                        placeholder="Pelanggan"
                                        className="h-8 text-xs"
                                    />
                                </div>
                                <div>
                                    <Label className="text-xs">No. HP / WA (Opsional)</Label>
                                    <Input
                                        value={customerPhone}
                                        onChange={(e) => setCustomerPhone(e.target.value)}
                                        placeholder="0812..."
                                        className="h-8 text-xs"
                                    />
                                </div>
                            </div>

                            <div className="space-y-1.5">
                                <Label className="text-xs">Pilih Metode Pembayaran</Label>
                                <div className="grid grid-cols-2 gap-2">
                                    <Button
                                        type="button"
                                        variant={paymentMethod === 'ipaymu' ? 'default' : 'outline'}
                                        className={`h-10 text-xs ${paymentMethod === 'ipaymu' ? 'bg-indigo-600 text-white' : ''}`}
                                        onClick={() => setPaymentMethod('ipaymu')}
                                    >
                                        <QrCode className="mr-1.5 h-4 w-4" />
                                        Pembayaran QRIS
                                    </Button>
                                    <Button
                                        type="button"
                                        variant={paymentMethod === 'cash' ? 'default' : 'outline'}
                                        className={`h-10 text-xs ${paymentMethod === 'cash' ? 'bg-indigo-600 text-white' : ''}`}
                                        onClick={() => setPaymentMethod('cash')}
                                    >
                                        <Banknote className="mr-1.5 h-4 w-4" />
                                        Bayar di Kasir
                                    </Button>
                                </div>
                            </div>

                            <div className="space-y-1 rounded-lg bg-slate-50 p-3 text-xs dark:bg-slate-900">
                                <div className="flex justify-between">
                                    <span className="text-muted-foreground">Subtotal</span>
                                    <span>{formatIDR(cartTotals.subtotal)}</span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-muted-foreground">Pajak</span>
                                    <span>{formatIDR(cartTotals.tax)}</span>
                                </div>
                                <div className="flex justify-between border-t pt-1.5 text-sm font-bold">
                                    <span>Total Bayar</span>
                                    <span className="text-indigo-600 dark:text-indigo-400">{formatIDR(cartTotals.grandTotal)}</span>
                                </div>
                            </div>

                            <Button type="submit" disabled={submitting} className="w-full bg-indigo-600 text-white hover:bg-indigo-700">
                                {submitting ? 'Memproses...' : `Bayar Sekarang (${formatIDR(cartTotals.grandTotal)})`}
                            </Button>
                        </form>
                    )}
                </DialogContent>
            </Dialog>

            {/* Order Confirmation / Payment Modal */}
            <Dialog
                open={!!orderResult}
                onOpenChange={(open) => {
                    if (!open) {
                        setOrderResult(null);
                        setCart([]);
                    }
                }}
            >
                <DialogContent className="max-w-sm text-center">
                    <DialogHeader>
                        <DialogTitle>Pesanan Berhasil Dibuat</DialogTitle>
                    </DialogHeader>
                    {orderResult && (
                        <div className="space-y-4 text-sm">
                            <p className="text-xs text-muted-foreground">{orderResult.message}</p>
                            <div className="flex flex-col items-center gap-2 rounded-xl border p-4">
                                {orderResult.ipaymu?.qr_string ? (
                                    <>
                                        <Badge className="bg-indigo-600 text-white">Scan QRIS Pembayaran</Badge>
                                        <QRCodeSVG value={orderResult.ipaymu.qr_string} size={180} />
                                    </>
                                ) : orderResult.ipaymu?.qr_image ? (
                                    <>
                                        <Badge className="bg-indigo-600 text-white">Scan QRIS Pembayaran</Badge>
                                        <img src={orderResult.ipaymu.qr_image} alt="QRIS Pembayaran" className="h-44 w-44" />
                                    </>
                                ) : orderResult.payment_method === 'ipaymu' ? (
                                    <>
                                        <Badge className="bg-indigo-600 text-white">Scan QRIS Pembayaran</Badge>
                                        <img
                                            src="/images/qris-dana.jpg"
                                            alt="QRIS DANA Kibong POS"
                                            className="w-60 rounded-xl border bg-white object-contain shadow-xs"
                                        />
                                    </>
                                ) : (
                                    <QRCodeSVG value={orderResult.sale.invoice_number} size={130} />
                                )}
                                <p className="font-mono text-sm font-bold">{orderResult.sale.invoice_number}</p>
                                <p className="text-lg font-extrabold text-indigo-600">
                                    {formatIDR(orderResult.sale.grand_total)}
                                </p>
                            </div>
                            {orderResult.ipaymu?.payment_url && (
                                <Button asChild className="w-full bg-indigo-600 text-white">
                                    <a href={orderResult.ipaymu.payment_url} target="_blank" rel="noreferrer">
                                        Buka Halaman Pembayaran iPaymu
                                    </a>
                                </Button>
                            )}
                            <Button variant="outline" className="w-full" onClick={() => setOrderResult(null)}>
                                Tutup
                            </Button>
                        </div>
                    )}
                </DialogContent>
            </Dialog>
        </>
    );
}
