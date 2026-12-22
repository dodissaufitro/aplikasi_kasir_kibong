import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import AppLayout from '@/layouts/app-layout';
import { formatIDR } from '@/lib/format';
import { type BreadcrumbItem } from '@/types';
import { Head, router, useForm } from '@inertiajs/react';
import { toast } from 'sonner';

interface PurchasesProps {
    purchases: {
        data: Array<{
            id: number;
            po_number: string;
            order_date: string;
            payment_type: string;
            payment_status: string;
            status: string;
            total_amount: string | number;
            paid_amount: string | number;
            supplier: { name: string };
        }>;
    };
    suppliers: Array<{ id: number; name: string; code: string }>;
    products: Array<{ id: number; name: string; sku: string; cost_price: string | number }>;
}

const breadcrumbs: BreadcrumbItem[] = [{ title: 'Pembelian & Supplier', href: '/purchases' }];

export default function PurchasesIndex({ purchases, suppliers, products }: PurchasesProps) {
    const poForm = useForm({
        supplier_id: '',
        payment_type: 'cash',
        receive_immediately: true,
        notes: '',
        items: [{ product_id: '', qty_ordered: '10', unit_cost: '0' }],
    });

    const submitPO = (e: React.FormEvent) => {
        e.preventDefault();
        poForm.post('/purchases', {
            onSuccess: () => toast.success('Purchase Order berhasil dibuat.'),
            onError: () => toast.error('Gagal membuat Purchase Order.'),
        });
    };

    const receivePO = (id: number) => {
        router.post(`/purchases/${id}/receive`, {}, {
            onSuccess: () => toast.success('Barang diterima & stok bertambah.'),
        });
    };

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Pembelian Barang" />
            <div className="flex flex-1 flex-col gap-5 p-4 md:p-6">
                <Card>
                    <CardHeader><CardTitle className="text-base">Buat Purchase Order (PO)</CardTitle></CardHeader>
                    <CardContent>
                        <form onSubmit={submitPO} className="grid grid-cols-1 gap-3 md:grid-cols-4 text-sm">
                            <div>
                                <Label>Supplier</Label>
                                <Select value={poForm.data.supplier_id} onValueChange={(v) => poForm.setData('supplier_id', v)}>
                                    <SelectTrigger><SelectValue placeholder="Pilih supplier" /></SelectTrigger>
                                    <SelectContent>
                                        {suppliers.map((s) => <SelectItem key={s.id} value={String(s.id)}>{s.name}</SelectItem>)}
                                    </SelectContent>
                                </Select>
                            </div>
                            <div>
                                <Label>Produk</Label>
                                <Select
                                    value={poForm.data.items[0].product_id}
                                    onValueChange={(v) => {
                                        const prod = products.find((p) => String(p.id) === v);
                                        poForm.setData('items', [{
                                            ...poForm.data.items[0],
                                            product_id: v,
                                            unit_cost: prod ? String(prod.cost_price) : '0',
                                        }]);
                                    }}
                                >
                                    <SelectTrigger><SelectValue placeholder="Pilih produk" /></SelectTrigger>
                                    <SelectContent>
                                        {products.map((p) => <SelectItem key={p.id} value={String(p.id)}>{p.name}</SelectItem>)}
                                    </SelectContent>
                                </Select>
                            </div>
                            <div>
                                <Label>Qty</Label>
                                <Input
                                    type="number"
                                    value={poForm.data.items[0].qty_ordered}
                                    onChange={(e) => poForm.setData('items', [{ ...poForm.data.items[0], qty_ordered: e.target.value }])}
                                />
                            </div>
                            <div>
                                <Label>Harga Beli Satuan</Label>
                                <Input
                                    type="number"
                                    value={poForm.data.items[0].unit_cost}
                                    onChange={(e) => poForm.setData('items', [{ ...poForm.data.items[0], unit_cost: e.target.value }])}
                                />
                            </div>
                            <div>
                                <Label>Pembayaran</Label>
                                <Select value={poForm.data.payment_type} onValueChange={(v) => poForm.setData('payment_type', v)}>
                                    <SelectTrigger><SelectValue /></SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="cash">Tunai</SelectItem>
                                        <SelectItem value="credit">Kredit (Hutang)</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                            <div className="md:col-span-3 flex items-end">
                                <Button type="submit" disabled={poForm.processing} className="bg-indigo-600 text-white">Simpan PO</Button>
                            </div>
                        </form>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader><CardTitle className="text-base">Riwayat Pembelian</CardTitle></CardHeader>
                    <CardContent>
                        <div className="space-y-2.5 md:hidden">
                            {purchases.data.map((po) => (
                                <div key={po.id} className="rounded-xl border p-3 text-xs space-y-2">
                                    <div className="flex items-center justify-between gap-2">
                                        <span className="font-mono font-semibold">{po.po_number}</span>
                                        <Badge className="text-[10px]">{po.status}</Badge>
                                    </div>
                                    <div className="flex justify-between text-muted-foreground">
                                        <span>{po.supplier?.name}</span>
                                        <span>{po.order_date}</span>
                                    </div>
                                    <div className="flex items-center justify-between border-t pt-2">
                                        <span className="text-sm font-bold text-indigo-600">{formatIDR(po.total_amount)}</span>
                                        {po.status !== 'received' && (
                                            <Button size="sm" variant="outline" className="h-7 text-xs" onClick={() => receivePO(po.id)}>
                                                Terima Barang
                                            </Button>
                                        )}
                                    </div>
                                </div>
                            ))}
                        </div>

                        <div className="hidden md:block overflow-x-auto">
                        <table className="w-full text-sm">
                            <thead>
                                <tr className="border-b text-left text-muted-foreground">
                                    <th className="pb-2">No. PO</th>
                                    <th className="pb-2">Tanggal</th>
                                    <th className="pb-2">Supplier</th>
                                    <th className="pb-2">Tipe</th>
                                    <th className="pb-2">Status</th>
                                    <th className="pb-2 text-right">Total</th>
                                    <th className="pb-2 text-right">Aksi</th>
                                </tr>
                            </thead>
                            <tbody>
                                {purchases.data.map((po) => (
                                    <tr key={po.id} className="border-b last:border-0">
                                        <td className="py-2.5 font-mono text-xs">{po.po_number}</td>
                                        <td className="py-2.5">{po.order_date}</td>
                                        <td className="py-2.5">{po.supplier?.name}</td>
                                        <td className="py-2.5 uppercase text-xs">{po.payment_type} ({po.payment_status})</td>
                                        <td className="py-2.5"><Badge>{po.status}</Badge></td>
                                        <td className="py-2.5 text-right font-semibold">{formatIDR(po.total_amount)}</td>
                                        <td className="py-2.5 text-right">
                                            {po.status !== 'received' && (
                                                <Button size="sm" variant="outline" onClick={() => receivePO(po.id)}>Terima Barang</Button>
                                            )}
                                        </td>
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
