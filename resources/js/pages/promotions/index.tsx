import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import AppLayout from '@/layouts/app-layout';
import { formatIDR } from '@/lib/format';
import { type BreadcrumbItem } from '@/types';
import { Head, useForm } from '@inertiajs/react';
import { toast } from 'sonner';

interface PromotionsProps {
    promotions: Array<{ id: number; name: string; code: string | null; type: string; discount_value: string | number; min_purchase: string | number; is_active: boolean }>;
    vouchers: Array<{ id: number; code: string; name: string; discount_type: string; discount_value: string | number; used_count: number; usage_limit: number | null; is_active: boolean }>;
}

const breadcrumbs: BreadcrumbItem[] = [{ title: 'Promo & Voucher', href: '/promotions' }];

export default function PromotionsIndex({ promotions, vouchers }: PromotionsProps) {
    const voucherForm = useForm({
        code: '',
        name: '',
        discount_type: 'fixed',
        discount_value: '10000',
        min_purchase: '50000',
        usage_limit: '100',
    });

    const submitVoucher = (e: React.FormEvent) => {
        e.preventDefault();
        voucherForm.post('/promotions/vouchers', {
            onSuccess: () => {
                voucherForm.reset();
                toast.success('Voucher dibuat.');
            },
        });
    };

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Promo & Voucher" />
            <div className="flex flex-1 flex-col gap-5 p-4 md:p-6">
                <Card>
                    <CardHeader><CardTitle className="text-base">Buat Voucher Baru</CardTitle></CardHeader>
                    <CardContent>
                        <form onSubmit={submitVoucher} className="grid grid-cols-1 gap-3 md:grid-cols-6 text-sm">
                            <div>
                                <Label>Kode *</Label>
                                <Input required value={voucherForm.data.code} onChange={(e) => voucherForm.setData('code', e.target.value.toUpperCase())} placeholder="PROMO20" />
                            </div>
                            <div>
                                <Label>Nama Voucher *</Label>
                                <Input required value={voucherForm.data.name} onChange={(e) => voucherForm.setData('name', e.target.value)} />
                            </div>
                            <div>
                                <Label>Tipe</Label>
                                <Select value={voucherForm.data.discount_type} onValueChange={(v) => voucherForm.setData('discount_type', v)}>
                                    <SelectTrigger><SelectValue /></SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="fixed">Nominal (Rp)</SelectItem>
                                        <SelectItem value="percentage">Persentase (%)</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                            <div>
                                <Label>Nilai Diskon</Label>
                                <Input type="number" required value={voucherForm.data.discount_value} onChange={(e) => voucherForm.setData('discount_value', e.target.value)} />
                            </div>
                            <div>
                                <Label>Min Belanja</Label>
                                <Input type="number" value={voucherForm.data.min_purchase} onChange={(e) => voucherForm.setData('min_purchase', e.target.value)} />
                            </div>
                            <div className="flex items-end">
                                <Button type="submit" disabled={voucherForm.processing} className="bg-indigo-600 text-white w-full">Simpan</Button>
                            </div>
                        </form>
                    </CardContent>
                </Card>

                <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                    <Card>
                        <CardHeader><CardTitle className="text-base">Daftar Promo Aktif</CardTitle></CardHeader>
                        <CardContent className="space-y-2 text-sm">
                            {promotions.map((p) => (
                                <div key={p.id} className="flex items-center justify-between rounded border p-2.5">
                                    <div>
                                        <p className="font-medium">{p.name}</p>
                                        <p className="text-xs text-muted-foreground">{p.type} · Min {formatIDR(p.min_purchase)}</p>
                                    </div>
                                    <Badge>{p.is_active ? 'Aktif' : 'Nonaktif'}</Badge>
                                </div>
                            ))}
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader><CardTitle className="text-base">Daftar Voucher</CardTitle></CardHeader>
                        <CardContent className="space-y-2 text-sm">
                            {vouchers.map((v) => (
                                <div key={v.id} className="flex items-center justify-between rounded border p-2.5">
                                    <div>
                                        <p className="font-mono font-semibold text-indigo-600">{v.code}</p>
                                        <p className="text-xs text-muted-foreground">{v.name} · Terpakai {v.used_count}/{v.usage_limit ?? '∞'}</p>
                                    </div>
                                    <Badge variant="outline">
                                        {v.discount_type === 'percentage' ? `${Number(v.discount_value)}%` : formatIDR(v.discount_value)}
                                    </Badge>
                                </div>
                            ))}
                        </CardContent>
                    </Card>
                </div>
            </div>
        </AppLayout>
    );
}
