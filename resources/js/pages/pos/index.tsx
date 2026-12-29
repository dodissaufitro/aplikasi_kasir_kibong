import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import AppLayout from '@/layouts/app-layout';
import { formatIDR } from '@/lib/format';
import { type BreadcrumbItem } from '@/types';
import { Head, Link, router } from '@inertiajs/react';
import {
    CreditCard,
    PauseCircle,
    PlayCircle,
    Plus,
    Printer,
    QrCode,
    Search,
    ShoppingCart,
    Trash2,
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';

interface ProductItem {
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
    variants: Array<{ id: number; name: string; sku: string; barcode: string | null; selling_price: string | number }>;
    units: Array<{ id: number; unit_name: string; conversion_qty: string | number; selling_price: string | number }>;
    inventories: Array<{ quantity: string | number }>;
}

interface CartItem {
    key: string;
    product_id: number;
    product_variant_id?: number;
    product_unit_id?: number;
    name: string;
    unit_name: string;
    unit_price: number;
    qty: number;
    discount_type: 'none' | 'percentage' | 'fixed';
    discount_value: number;
    tax_rate: number;
    notes: string;
}

interface PosProps {
    products: ProductItem[];
    categories: Array<{ id: number; name: string }>;
    customers: Array<{
        id: number;
        customer_code: string;
        name: string;
        phone: string | null;
        membership_level: string;
        discount_percent: string | number;
    }>;
    activeShift: { id: number; shift_number: string; opening_cash: string | number } | null;
    heldSales: Array<{ id: number; invoice_number: string; grand_total: string | number; items: Array<Record<string, unknown>> }>;
    outlet: { id: number; name: string; tax_rate: string | number; require_open_shift: boolean; printer_width: string };
    midtransClientKey?: string;
    midtransIsProduction?: boolean;
}

const breadcrumbs: BreadcrumbItem[] = [{ title: 'Kasir / POS', href: '/pos' }];

export default function PosIndex({
    products,
    categories,
    customers,
    activeShift,
    heldSales,
    outlet,
    midtransClientKey,
    midtransIsProduction,
}: PosProps) {
    const searchInputRef = useRef<HTMLInputElement>(null);
    const [search, setSearch] = useState('');
    const [selectedCategory, setSelectedCategory] = useState<string>('all');
    const [cart, setCart] = useState<CartItem[]>([]);
    const [customerId, setCustomerId] = useState<string>('none');
    const [voucherCode, setVoucherCode] = useState('');
    const [orderDiscountType, setOrderDiscountType] = useState<'none' | 'percentage' | 'fixed'>('none');
    const [orderDiscountValue, setOrderDiscountValue] = useState<number>(0);

    // Payment state (supports multiple / split payments)
    const [paymentMethod, setPaymentMethod] = useState<string>('cash');
    const [tenderedCash, setTenderedCash] = useState<string>('');
    const [splitPayments, setSplitPayments] = useState<Array<{ payment_method: string; amount: number; reference_number?: string }>>([]);
    const [submitting, setSubmitting] = useState(false);

    // Receipt & Gateway Modal
    const [completedSale, setCompletedSale] = useState<Record<string, unknown> | null>(null);
    const [midtransData, setMidtransData] = useState<{ snap_token?: string; payment_url?: string; order_id?: string } | null>(null);
    const [showHeldDialog, setShowHeldDialog] = useState(false);

    // Load Midtrans Snap.js dynamically if client key exists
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

    // Keyboard shortcuts: F2 focus search, F9 checkout
    useEffect(() => {
        const handler = (e: KeyboardEvent) => {
            if (e.key === 'F2') {
                e.preventDefault();
                searchInputRef.current?.focus();
            } else if (e.key === 'F9') {
                e.preventDefault();
                handleCheckout(false);
            } else if (e.key === 'F8') {
                e.preventDefault();
                handleCheckout(true);
            }
        };
        window.addEventListener('keydown', handler);
        return () => window.removeEventListener('keydown', handler);
    });

    const filteredProducts = useMemo(() => {
        const q = search.trim().toLowerCase();
        return products.filter((p) => {
            const matchCat = selectedCategory === 'all' || String(p.category_id) === selectedCategory;
            const matchText =
                !q ||
                p.name.toLowerCase().includes(q) ||
                p.sku.toLowerCase().includes(q) ||
                (p.barcode && p.barcode.toLowerCase().includes(q));
            return matchCat && matchText;
        });
    }, [products, search, selectedCategory]);

    const addToCart = (product: ProductItem, variant?: ProductItem['variants'][0]) => {
        const key = `${product.id}-${variant?.id ?? 0}`;
        const price = variant ? Number(variant.selling_price) : Number(product.selling_price);
        const taxRate = Number(product.tax_rate) > 0 ? Number(product.tax_rate) : Number(outlet.tax_rate);

        setCart((prev) => {
            const existing = prev.find((i) => i.key === key);
            if (existing) {
                return prev.map((i) => (i.key === key ? { ...i, qty: i.qty + 1 } : i));
            }
            return [
                ...prev,
                {
                    key,
                    product_id: product.id,
                    product_variant_id: variant?.id,
                    name: variant ? `${product.name} (${variant.name})` : product.name,
                    unit_name: product.unit_name,
                    unit_price: price,
                    qty: 1,
                    discount_type: 'none',
                    discount_value: 0,
                    tax_rate: taxRate,
                    notes: '',
                },
            ];
        });
    };

    const handleSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
        if (e.key === 'Enter' && search.trim()) {
            const q = search.trim().toLowerCase();
            const exact = products.find(
                (p) => (p.barcode && p.barcode.toLowerCase() === q) || p.sku.toLowerCase() === q,
            );
            if (exact) {
                addToCart(exact);
                setSearch('');
                toast.success(`${exact.name} ditambahkan`);
            }
        }
    };

    const totals = useMemo(() => {
        let subtotal = 0;
        let itemDiscount = 0;
        let tax = 0;

        cart.forEach((item) => {
            const lineSub = item.unit_price * item.qty;
            const disc =
                item.discount_type === 'percentage'
                    ? (lineSub * item.discount_value) / 100
                    : item.discount_type === 'fixed'
                      ? Math.min(lineSub, item.discount_value)
                      : 0;
            const net = Math.max(0, lineSub - disc);
            const lineTax = (net * item.tax_rate) / 100;
            subtotal += lineSub;
            itemDiscount += disc;
            tax += lineTax;
        });

        const netAfterItem = Math.max(0, subtotal - itemDiscount);
        const orderDisc =
            orderDiscountType === 'percentage'
                ? (netAfterItem * orderDiscountValue) / 100
                : orderDiscountType === 'fixed'
                  ? Math.min(netAfterItem, orderDiscountValue)
                  : 0;

        const grandTotal = Math.max(0, netAfterItem - orderDisc + tax);
        return { subtotal, itemDiscount, orderDisc, tax, grandTotal };
    }, [cart, orderDiscountType, orderDiscountValue]);

    const addSplitPayment = () => {
        const remaining = Math.max(0, totals.grandTotal - splitPayments.reduce((s, p) => s + p.amount, 0));
        if (remaining <= 0) return;
        setSplitPayments((prev) => [...prev, { payment_method: paymentMethod, amount: remaining }]);
    };

    const handleCheckout = async (hold: boolean) => {
        if (cart.length === 0) {
            toast.error('Keranjang masih kosong.');
            return;
        }
        if (!hold && outlet.require_open_shift && !activeShift) {
            toast.error('Shift kasir belum dibuka. Buka shift di menu Shift Kasir.');
            return;
        }

        setSubmitting(true);
        try {
            const paymentsPayload = hold
                ? []
                : splitPayments.length > 0
                  ? splitPayments
                  : [
                        {
                            payment_method: paymentMethod,
                            amount: totals.grandTotal,
                            tendered_amount:
                                paymentMethod === 'cash'
                                    ? Number(tenderedCash || totals.grandTotal)
                                    : totals.grandTotal,
                        },
                    ];

            const csrfToken = document.querySelector('meta[name="csrf-token"]')?.getAttribute('content') || '';

            const res = await fetch('/pos/checkout', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Accept: 'application/json',
                    'X-CSRF-TOKEN': csrfToken,
                },
                body: JSON.stringify({
                    idempotency_key: `POS-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
                    customer_id: customerId !== 'none' ? Number(customerId) : null,
                    voucher_code: voucherCode || null,
                    order_discount_type: orderDiscountType,
                    order_discount_value: orderDiscountValue,
                    hold,
                    items: cart.map((i) => ({
                        product_id: i.product_id,
                        product_variant_id: i.product_variant_id,
                        qty: i.qty,
                        discount_type: i.discount_type,
                        discount_value: i.discount_value,
                        notes: i.notes,
                    })),
                    payments: paymentsPayload,
                }),
            });

            const data = await res.json();
            if (!res.ok) {
                throw new Error(data.message || 'Gagal memproses transaksi.');
            }

            toast.success(data.message);
            setCart([]);
            setSplitPayments([]);
            setTenderedCash('');
            setVoucherCode('');
            setCustomerId('none');
            setOrderDiscountType('none');
            setOrderDiscountValue(0);

            if (!hold) {
                setCompletedSale(data.sale);
                setMidtransData(data.ipaymu || data.midtrans || null);
                router.reload({ only: ['products', 'heldSales'] });

                const snap = (window as unknown as { snap?: { pay: (token: string, opts: Record<string, unknown>) => void } }).snap;
                if (data.midtrans?.snap_token && snap) {
                    snap.pay(data.midtrans.snap_token, {
                        onSuccess: () => toast.success('Pembayaran Midtrans berhasil!'),
                        onPending: () => toast.info('Menunggu pembayaran pelanggan...'),
                        onError: () => toast.error('Pembayaran gagal.'),
                    });
                }
            } else {
                setPaymentMethod('cash');
                router.reload({ only: ['heldSales'] });
            }
        } catch (err) {
            toast.error(err instanceof Error ? err.message : 'Terjadi kesalahan');
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Kasir / POS" />
            <div className="flex flex-1 flex-col gap-4 p-4 lg:flex-row">
                {/* Left: Product Catalog & Barcode Scanner */}
                <div className="flex flex-1 flex-col gap-4">
                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border bg-card p-3 shadow-sm">
                        <div className="relative flex-1 min-w-[220px]">
                            <Search className="absolute top-2.5 left-3 h-4 w-4 text-muted-foreground" />
                            <Input
                                ref={searchInputRef}
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                onKeyDown={handleSearchKeyDown}
                                placeholder="Cari nama produk atau scan barcode [F2]..."
                                className="pl-9"
                            />
                        </div>
                        <Select value={selectedCategory} onValueChange={setSelectedCategory}>
                            <SelectTrigger className="w-44">
                                <SelectValue placeholder="Kategori" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">Semua Kategori</SelectItem>
                                {categories.map((c) => (
                                    <SelectItem key={c.id} value={String(c.id)}>
                                        {c.name}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                        <Button variant="outline" size="sm" onClick={() => setShowHeldDialog(true)}>
                            <PlayCircle className="mr-1.5 h-4 w-4" />
                            Hold ({heldSales.length})
                        </Button>
                        {!activeShift && outlet.require_open_shift && (
                            <Button asChild size="sm" variant="destructive">
                                <Link href="/shifts">Buka Shift Dulu</Link>
                            </Button>
                        )}
                    </div>

                    <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 xl:grid-cols-4">
                        {filteredProducts.map((product) => {
                            const stock = Number(product.inventories?.[0]?.quantity ?? 0);
                            return (
                                <Card
                                    key={product.id}
                                    className="cursor-pointer overflow-hidden transition hover:border-indigo-500 hover:shadow-md"
                                    onClick={() => {
                                        if (product.variants.length === 0) addToCart(product);
                                    }}
                                >
                                    {product.image_path && (
                                        <div className="aspect-[4/3] w-full overflow-hidden bg-slate-100">
                                            <img src={product.image_path} alt={product.name} className="h-full w-full object-cover" />
                                        </div>
                                    )}
                                    <CardHeader className="p-3 pb-1">
                                        <div className="flex items-start justify-between gap-1">
                                            <CardTitle className="line-clamp-2 text-sm font-semibold">{product.name}</CardTitle>
                                            <Badge variant={stock > 0 ? 'secondary' : 'destructive'} className="shrink-0 text-[10px]">
                                                {stock}
                                            </Badge>
                                        </div>
                                        <p className="font-mono text-[11px] text-muted-foreground">{product.sku}</p>
                                    </CardHeader>
                                    <CardContent className="p-3 pt-1">
                                        <p className="text-sm font-bold text-indigo-600 dark:text-indigo-400">
                                            {formatIDR(product.selling_price)}
                                        </p>
                                        {product.variants.length > 0 && (
                                            <div className="mt-2 flex flex-wrap gap-1">
                                                {product.variants.map((v) => (
                                                    <Button
                                                        key={v.id}
                                                        size="sm"
                                                        variant="outline"
                                                        className="h-6 px-2 text-[10px]"
                                                        onClick={(e) => {
                                                            e.stopPropagation();
                                                            addToCart(product, v);
                                                        }}
                                                    >
                                                        {v.name}
                                                    </Button>
                                                ))}
                                            </div>
                                        )}
                                    </CardContent>
                                </Card>
                            );
                        })}
                    </div>
                </div>

                {/* Right: Cart & Checkout */}
                <Card className="flex w-full flex-col lg:w-[420px]">
                    <CardHeader className="border-b p-4">
                        <div className="flex items-center justify-between">
                            <CardTitle className="flex items-center gap-2 text-base">
                                <ShoppingCart className="h-4 w-4 text-indigo-600" />
                                Keranjang ({cart.length})
                            </CardTitle>
                            <Badge variant="outline">{outlet.name}</Badge>
                        </div>
                        <div className="mt-2">
                            <Select value={customerId} onValueChange={setCustomerId}>
                                <SelectTrigger className="h-8 text-xs">
                                    <SelectValue placeholder="Pilih Pelanggan / Member" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="none">Pelanggan Umum</SelectItem>
                                    {customers.map((c) => (
                                        <SelectItem key={c.id} value={String(c.id)}>
                                            {c.name} ({c.membership_level})
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                    </CardHeader>

                    <CardContent className="flex-1 space-y-3 overflow-y-auto p-4 max-h-[360px]">
                        {cart.length === 0 ? (
                            <p className="py-10 text-center text-sm text-muted-foreground">
                                Klik produk atau scan barcode untuk menambahkan ke keranjang.
                            </p>
                        ) : (
                            cart.map((item) => (
                                <div key={item.key} className="rounded-lg border p-2.5 text-sm">
                                    <div className="flex items-start justify-between gap-2">
                                        <div>
                                            <p className="font-medium">{item.name}</p>
                                            <p className="text-xs text-muted-foreground">{formatIDR(item.unit_price)} / {item.unit_name}</p>
                                        </div>
                                        <Button
                                            size="icon"
                                            variant="ghost"
                                            className="h-6 w-6 text-destructive"
                                            onClick={() => setCart((prev) => prev.filter((i) => i.key !== item.key))}
                                        >
                                            <Trash2 className="h-3.5 w-3.5" />
                                        </Button>
                                    </div>
                                    <div className="mt-2 flex items-center justify-between gap-2">
                                        <div className="flex items-center gap-1">
                                            <Button
                                                size="sm"
                                                variant="outline"
                                                className="h-7 w-7 p-0"
                                                onClick={() =>
                                                    setCart((prev) =>
                                                        prev.map((i) =>
                                                            i.key === item.key ? { ...i, qty: Math.max(1, i.qty - 1) } : i,
                                                        ),
                                                    )
                                                }
                                            >
                                                -
                                            </Button>
                                            <Input
                                                type="number"
                                                min={1}
                                                value={item.qty}
                                                onChange={(e) =>
                                                    setCart((prev) =>
                                                        prev.map((i) =>
                                                            i.key === item.key ? { ...i, qty: Math.max(1, Number(e.target.value)) } : i,
                                                        ),
                                                    )
                                                }
                                                className="h-7 w-14 text-center text-xs"
                                            />
                                            <Button
                                                size="sm"
                                                variant="outline"
                                                className="h-7 w-7 p-0"
                                                onClick={() =>
                                                    setCart((prev) =>
                                                        prev.map((i) => (i.key === item.key ? { ...i, qty: i.qty + 1 } : i)),
                                                    )
                                                }
                                            >
                                                +
                                            </Button>
                                        </div>
                                        <span className="font-semibold">{formatIDR(item.unit_price * item.qty)}</span>
                                    </div>
                                </div>
                            ))
                        )}
                    </CardContent>

                    {/* Summary & Payment */}
                    <div className="space-y-3 border-t p-4">
                        <div className="flex gap-2">
                            <Input
                                value={voucherCode}
                                onChange={(e) => setVoucherCode(e.target.value.toUpperCase())}
                                placeholder="Kode Voucher (cth: HEMAT15K)"
                                className="h-8 text-xs"
                            />
                            <Select value={orderDiscountType} onValueChange={(v) => setOrderDiscountType(v as 'none' | 'percentage' | 'fixed')}>
                                <SelectTrigger className="h-8 w-28 text-xs">
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="none">No Diskon</SelectItem>
                                    <SelectItem value="percentage">Diskon %</SelectItem>
                                    <SelectItem value="fixed">Diskon Rp</SelectItem>
                                </SelectContent>
                            </Select>
                            {orderDiscountType !== 'none' && (
                                <Input
                                    type="number"
                                    value={orderDiscountValue}
                                    onChange={(e) => setOrderDiscountValue(Number(e.target.value))}
                                    className="h-8 w-20 text-xs"
                                />
                            )}
                        </div>

                        <div className="space-y-1 text-xs">
                            <div className="flex justify-between">
                                <span className="text-muted-foreground">Subtotal</span>
                                <span>{formatIDR(totals.subtotal)}</span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-muted-foreground">Diskon</span>
                                <span className="text-emerald-600">-{formatIDR(totals.itemDiscount + totals.orderDisc)}</span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-muted-foreground">Pajak</span>
                                <span>{formatIDR(totals.tax)}</span>
                            </div>
                            <div className="flex justify-between border-t pt-1.5 text-base font-bold">
                                <span>Grand Total</span>
                                <span className="text-indigo-600 dark:text-indigo-400">{formatIDR(totals.grandTotal)}</span>
                            </div>
                        </div>

                        <div className="space-y-2">
                            <Label className="text-xs">Metode Pembayaran</Label>
                            <div className="flex gap-2">
                                <Select value={paymentMethod} onValueChange={setPaymentMethod}>
                                    <SelectTrigger className="h-9 text-xs">
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="cash">Cash (Tunai)</SelectItem>
                                        <SelectItem value="qris">QRIS</SelectItem>
                                        <SelectItem value="debit_card">Debit Card</SelectItem>
                                        <SelectItem value="credit_card">Credit Card</SelectItem>
                                        <SelectItem value="e_wallet">E-Wallet</SelectItem>
                                        <SelectItem value="virtual_account">Virtual Account</SelectItem>
                                        <SelectItem value="bank_transfer">Transfer Bank</SelectItem>
                                        <SelectItem value="ipaymu">iPaymu (QRIS / VA / E-Wallet)</SelectItem>
                                        <SelectItem value="midtrans">Midtrans Snap (Online)</SelectItem>
                                    </SelectContent>
                                </Select>
                                <Button type="button" variant="outline" size="sm" onClick={addSplitPayment} title="Tambah Split Payment">
                                    <Plus className="h-4 w-4" />
                                </Button>
                            </div>

                            {paymentMethod === 'cash' && splitPayments.length === 0 && (
                                <Input
                                    type="number"
                                    placeholder={`Uang diterima (min ${Math.ceil(totals.grandTotal)})`}
                                    value={tenderedCash}
                                    onChange={(e) => setTenderedCash(e.target.value)}
                                    className="h-9 text-xs"
                                />
                            )}

                            {splitPayments.length > 0 && (
                                <div className="space-y-1 rounded border p-2 text-xs">
                                    {splitPayments.map((sp, i) => (
                                        <div key={i} className="flex items-center justify-between">
                                            <span className="uppercase">{sp.payment_method}</span>
                                            <span>{formatIDR(sp.amount)}</span>
                                        </div>
                                    ))}
                                    <Button
                                        size="sm"
                                        variant="ghost"
                                        className="h-6 w-full text-xs text-destructive"
                                        onClick={() => setSplitPayments([])}
                                    >
                                        Reset Split Payment
                                    </Button>
                                </div>
                            )}
                        </div>

                        <div className="grid grid-cols-2 gap-2 pt-1">
                            <Button variant="outline" disabled={submitting} onClick={() => handleCheckout(true)}>
                                <PauseCircle className="mr-1.5 h-4 w-4" />
                                Hold [F8]
                            </Button>
                            <Button
                                className="bg-indigo-600 text-white hover:bg-indigo-700"
                                disabled={submitting}
                                onClick={() => handleCheckout(false)}
                            >
                                <CreditCard className="mr-1.5 h-4 w-4" />
                                Bayar [F9]
                            </Button>
                        </div>
                    </div>
                </Card>
            </div>

            {/* Receipt & Midtrans Payment Modal */}
            <Dialog
                open={!!completedSale}
                onOpenChange={(open) => {
                    if (!open) {
                        setCompletedSale(null);
                        setPaymentMethod('cash');
                    }
                }}
            >
                <DialogContent className="max-w-md">
                    <DialogHeader>
                        <DialogTitle>Transaksi Berhasil</DialogTitle>
                    </DialogHeader>
                    {completedSale && (
                        <div className="space-y-4 text-sm">
                            <div className="rounded-lg border p-3 space-y-1">
                                <div className="flex justify-between">
                                    <span className="text-muted-foreground">No. Invoice</span>
                                    <span className="font-mono font-semibold">{String(completedSale.invoice_number)}</span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-muted-foreground">Grand Total</span>
                                    <span className="font-bold text-indigo-600">{formatIDR(Number(completedSale.grand_total))}</span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-muted-foreground">Kembalian</span>
                                    <span>{formatIDR(Number(completedSale.change_amount ?? 0))}</span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-muted-foreground">Status</span>
                                    <Badge>{String(completedSale.payment_status)}</Badge>
                                </div>
                            </div>

                            {midtransData?.payment_url ? (
                                <div className="flex flex-col items-center gap-2 rounded-lg border p-3">
                                    <p className="flex items-center gap-1 text-xs font-medium">
                                        <QrCode className="h-4 w-4" /> Scan / Buka Link Pembayaran Midtrans
                                    </p>
                                    <QRCodeSVG value={midtransData.payment_url} size={140} />
                                    <a
                                        href={midtransData.payment_url}
                                        target="_blank"
                                        rel="noreferrer"
                                        className="text-xs text-indigo-600 underline"
                                    >
                                        Buka Halaman Pembayaran Midtrans
                                    </a>
                                </div>
                            ) : paymentMethod === 'qris' ? (
                                <div className="flex flex-col items-center gap-2 rounded-lg border p-3">
                                    <p className="flex items-center gap-1 text-xs font-medium">
                                        <QrCode className="h-4 w-4" /> Scan QRIS Pembayaran
                                    </p>
                                    <img
                                        src="/images/qris-dana.jpg"
                                        alt="QRIS DANA Kibong POS"
                                        className="w-56 rounded-lg border bg-white object-contain"
                                    />
                                </div>
                            ) : null}

                            <div className="flex gap-2">
                                <Button asChild className="flex-1" variant="outline">
                                    <a href={`/pos/sales/${completedSale.id}/receipt-pdf?width=80mm`} target="_blank" rel="noreferrer">
                                        <Printer className="mr-1.5 h-4 w-4" />
                                        Cetak 80mm
                                    </a>
                                </Button>
                                <Button asChild className="flex-1" variant="outline">
                                    <a href={`/pos/sales/${completedSale.id}/receipt-pdf?width=58mm`} target="_blank" rel="noreferrer">
                                        <Printer className="mr-1.5 h-4 w-4" />
                                        Cetak 58mm
                                    </a>
                                </Button>
                            </div>
                        </div>
                    )}
                </DialogContent>
            </Dialog>

            {/* Held Transactions Modal */}
            <Dialog open={showHeldDialog} onOpenChange={setShowHeldDialog}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Transaksi Ditahan (Hold)</DialogTitle>
                    </DialogHeader>
                    <div className="space-y-2 max-h-80 overflow-y-auto">
                        {heldSales.length === 0 ? (
                            <p className="text-sm text-muted-foreground">Tidak ada transaksi yang ditahan.</p>
                        ) : (
                            heldSales.map((h) => (
                                <div key={h.id} className="flex items-center justify-between rounded border p-2.5 text-sm">
                                    <div>
                                        <p className="font-mono text-xs font-semibold">{h.invoice_number}</p>
                                        <p className="text-xs text-muted-foreground">{h.items.length} item</p>
                                    </div>
                                    <span className="font-semibold">{formatIDR(h.grand_total)}</span>
                                </div>
                            ))
                        )}
                    </div>
                </DialogContent>
            </Dialog>
        </AppLayout>
    );
}
