import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import AppLayout from '@/layouts/app-layout';
import { formatDateTime } from '@/lib/format';
import { type BreadcrumbItem } from '@/types';
import { Head, useForm } from '@inertiajs/react';
import { toast } from 'sonner';

interface InventoryProps {
    inventories: {
        data: Array<{
            id: number;
            quantity: string | number;
            min_stock: string | number;
            product: { id: number; sku: string; name: string; unit_name: string };
        }>;
    };
    movements: Array<{
        id: number;
        type: string;
        qty_change: string | number;
        qty_before: string | number;
        qty_after: string | number;
        notes: string | null;
        created_at: string;
        product: { name: string; sku: string };
        user?: { name: string };
    }>;
    products: Array<{ id: number; name: string; sku: string }>;
    outlets: Array<{ id: number; name: string; code: string }>;
}

const breadcrumbs: BreadcrumbItem[] = [{ title: 'Inventory & Kartu Stok', href: '/inventory' }];

export default function InventoryIndex({ inventories, movements, products, outlets }: InventoryProps) {
    const adjustForm = useForm({
        product_id: '',
        type: 'in',
        quantity: '',
        notes: '',
    });

    const transferForm = useForm({
        to_outlet_id: '',
        product_id: '',
        qty: '',
        notes: '',
    });

    const submitAdjust = (e: React.FormEvent) => {
        e.preventDefault();
        adjustForm.post('/inventory/adjust', {
            onSuccess: () => {
                adjustForm.reset('quantity', 'notes');
                toast.success('Stok berhasil diperbarui.');
            },
            onError: () => toast.error('Gagal memperbarui stok.'),
        });
    };

    const submitTransfer = (e: React.FormEvent) => {
        e.preventDefault();
        transferForm.post('/inventory/transfer', {
            onSuccess: () => {
                transferForm.reset('qty', 'notes');
                toast.success('Transfer stok antar cabang berhasil.');
            },
            onError: () => toast.error('Gagal melakukan transfer stok.'),
        });
    };

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Inventory & Stok" />
            <div className="flex flex-1 flex-col gap-5 p-4 md:p-6">
                <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                    <Card>
                        <CardHeader>
                            <CardTitle className="text-base">Stock In / Out / Adjustment / Opname</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <form onSubmit={submitAdjust} className="grid grid-cols-2 gap-3 text-sm">
                                <div className="col-span-2">
                                    <Label>Produk</Label>
                                    <Select value={adjustForm.data.product_id} onValueChange={(v) => adjustForm.setData('product_id', v)}>
                                        <SelectTrigger><SelectValue placeholder="Pilih produk" /></SelectTrigger>
                                        <SelectContent>
                                            {products.map((p) => <SelectItem key={p.id} value={String(p.id)}>{p.name} ({p.sku})</SelectItem>)}
                                        </SelectContent>
                                    </Select>
                                </div>
                                <div>
                                    <Label>Tipe</Label>
                                    <Select value={adjustForm.data.type} onValueChange={(v) => adjustForm.setData('type', v)}>
                                        <SelectTrigger><SelectValue /></SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="in">Stock In</SelectItem>
                                            <SelectItem value="out">Stock Out</SelectItem>
                                            <SelectItem value="adjustment">Adjustment</SelectItem>
                                            <SelectItem value="opname">Stock Opname (Set Aktual)</SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>
                                <div>
                                    <Label>Kuantitas</Label>
                                    <Input type="number" step="0.01" required value={adjustForm.data.quantity} onChange={(e) => adjustForm.setData('quantity', e.target.value)} />
                                </div>
                                <div className="col-span-2">
                                    <Label>Catatan</Label>
                                    <Input value={adjustForm.data.notes} onChange={(e) => adjustForm.setData('notes', e.target.value)} placeholder="Alasan perubahan stok..." />
                                </div>
                                <div className="col-span-2">
                                    <Button type="submit" disabled={adjustForm.processing} className="bg-indigo-600 text-white">Simpan Mutasi</Button>
                                </div>
                            </form>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader>
                            <CardTitle className="text-base">Transfer Stok Antar Cabang</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <form onSubmit={submitTransfer} className="grid grid-cols-2 gap-3 text-sm">
                                <div className="col-span-2">
                                    <Label>Cabang Tujuan</Label>
                                    <Select value={transferForm.data.to_outlet_id} onValueChange={(v) => transferForm.setData('to_outlet_id', v)}>
                                        <SelectTrigger><SelectValue placeholder="Pilih cabang tujuan" /></SelectTrigger>
                                        <SelectContent>
                                            {outlets.map((o) => <SelectItem key={o.id} value={String(o.id)}>{o.name}</SelectItem>)}
                                        </SelectContent>
                                    </Select>
                                </div>
                                <div>
                                    <Label>Produk</Label>
                                    <Select value={transferForm.data.product_id} onValueChange={(v) => transferForm.setData('product_id', v)}>
                                        <SelectTrigger><SelectValue placeholder="Pilih produk" /></SelectTrigger>
                                        <SelectContent>
                                            {products.map((p) => <SelectItem key={p.id} value={String(p.id)}>{p.name}</SelectItem>)}
                                        </SelectContent>
                                    </Select>
                                </div>
                                <div>
                                    <Label>Qty Transfer</Label>
                                    <Input type="number" step="0.01" required value={transferForm.data.qty} onChange={(e) => transferForm.setData('qty', e.target.value)} />
                                </div>
                                <div className="col-span-2">
                                    <Label>Catatan</Label>
                                    <Input value={transferForm.data.notes} onChange={(e) => transferForm.setData('notes', e.target.value)} />
                                </div>
                                <div className="col-span-2">
                                    <Button type="submit" disabled={transferForm.processing} variant="secondary">Kirim Transfer Stok</Button>
                                </div>
                            </form>
                        </CardContent>
                    </Card>
                </div>

                <Card>
                    <CardHeader><CardTitle className="text-base">Stok Saat Ini</CardTitle></CardHeader>
                    <CardContent>
                        <div className="space-y-2.5 md:hidden">
                            {inventories.data.map((inv) => {
                                const isLow = Number(inv.quantity) <= Number(inv.min_stock);
                                return (
                                    <div key={inv.id} className="flex items-center justify-between rounded-xl border p-3 text-xs">
                                        <div>
                                            <p className="text-sm font-semibold">{inv.product.name}</p>
                                            <p className="font-mono text-[11px] text-muted-foreground">
                                                {inv.product.sku} · Min: {Number(inv.min_stock)}
                                            </p>
                                        </div>
                                        <div className="text-right space-y-1">
                                            <p className="font-bold">{Number(inv.quantity)} {inv.product.unit_name}</p>
                                            <Badge variant={isLow ? 'destructive' : 'default'} className="text-[10px]">
                                                {isLow ? 'Menipis' : 'Aman'}
                                            </Badge>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>

                        <div className="hidden md:block overflow-x-auto">
                        <table className="w-full text-sm">
                            <thead>
                                <tr className="border-b text-left text-muted-foreground">
                                    <th className="pb-2">SKU</th>
                                    <th className="pb-2">Produk</th>
                                    <th className="pb-2 text-right">Stok</th>
                                    <th className="pb-2 text-right">Min Stok</th>
                                    <th className="pb-2">Status</th>
                                </tr>
                            </thead>
                            <tbody>
                                {inventories.data.map((inv) => {
                                    const isLow = Number(inv.quantity) <= Number(inv.min_stock);
                                    return (
                                        <tr key={inv.id} className="border-b last:border-0">
                                            <td className="py-2 font-mono text-xs">{inv.product.sku}</td>
                                            <td className="py-2 font-medium">{inv.product.name}</td>
                                            <td className="py-2 text-right font-semibold">{Number(inv.quantity)} {inv.product.unit_name}</td>
                                            <td className="py-2 text-right">{Number(inv.min_stock)}</td>
                                            <td className="py-2">
                                                <Badge variant={isLow ? 'destructive' : 'default'}>{isLow ? 'Menipis' : 'Aman'}</Badge>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                        </div>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader><CardTitle className="text-base">Kartu Stok (Stock Movement Ledger)</CardTitle></CardHeader>
                    <CardContent>
                        <div className="space-y-2.5 md:hidden">
                            {movements.map((m) => (
                                <div key={m.id} className="rounded-xl border p-3 text-xs space-y-1">
                                    <div className="flex items-center justify-between">
                                        <span className="text-sm font-semibold">{m.product.name}</span>
                                        <Badge variant="outline" className="text-[10px]">{m.type}</Badge>
                                    </div>
                                    <div className="flex items-center justify-between text-muted-foreground">
                                        <span>{formatDateTime(m.created_at)}</span>
                                        <span className="font-semibold text-foreground">
                                            {Number(m.qty_before)} → {Number(m.qty_after)} ({Number(m.qty_change) > 0 ? `+${Number(m.qty_change)}` : Number(m.qty_change)})
                                        </span>
                                    </div>
                                    {m.notes && <p className="text-muted-foreground">{m.notes}</p>}
                                </div>
                            ))}
                        </div>

                        <div className="hidden md:block overflow-x-auto">
                        <table className="w-full text-sm">
                            <thead>
                                <tr className="border-b text-left text-muted-foreground">
                                    <th className="pb-2">Waktu</th>
                                    <th className="pb-2">Produk</th>
                                    <th className="pb-2">Tipe</th>
                                    <th className="pb-2 text-right">Sebelum</th>
                                    <th className="pb-2 text-right">Perubahan</th>
                                    <th className="pb-2 text-right">Sesudah</th>
                                    <th className="pb-2">Catatan</th>
                                </tr>
                            </thead>
                            <tbody>
                                {movements.map((m) => (
                                    <tr key={m.id} className="border-b last:border-0">
                                        <td className="py-2 text-xs">{formatDateTime(m.created_at)}</td>
                                        <td className="py-2 font-medium">{m.product.name}</td>
                                        <td className="py-2"><Badge variant="outline">{m.type}</Badge></td>
                                        <td className="py-2 text-right">{Number(m.qty_before)}</td>
                                        <td className="py-2 text-right font-semibold">{Number(m.qty_change) > 0 ? `+${Number(m.qty_change)}` : Number(m.qty_change)}</td>
                                        <td className="py-2 text-right">{Number(m.qty_after)}</td>
                                        <td className="py-2 text-xs text-muted-foreground">{m.notes || '-'}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                        </div>
                    </CardContent>
                </Card>
            </div>
        </AppLayout>
    );
}
