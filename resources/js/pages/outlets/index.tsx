import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import AppLayout from '@/layouts/app-layout';
import { type BreadcrumbItem } from '@/types';
import { Head, useForm } from '@inertiajs/react';
import { toast } from 'sonner';

interface OutletsProps {
    outlets: Array<{ id: number; name: string; code: string; city: string | null; tax_rate: string | number; printer_width: string; is_active: boolean }>;
}

const breadcrumbs: BreadcrumbItem[] = [{ title: 'Multi-Outlet', href: '/outlets' }];

export default function OutletsIndex({ outlets }: OutletsProps) {
    const form = useForm({
        name: '',
        code: '',
        city: '',
        phone: '',
        address: '',
        tax_rate: '11',
        printer_width: '80mm',
        require_open_shift: true,
        allow_negative_stock: false,
    });

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        form.post('/outlets', {
            onSuccess: () => {
                form.reset();
                toast.success('Cabang baru ditambahkan.');
            },
        });
    };

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Manajemen Cabang" />
            <div className="flex flex-1 flex-col gap-5 p-4 md:p-6">
                <Card>
                    <CardHeader><CardTitle className="text-base">Tambah Cabang / Outlet Baru</CardTitle></CardHeader>
                    <CardContent>
                        <form onSubmit={submit} className="grid grid-cols-1 gap-3 md:grid-cols-5 text-sm">
                            <div><Label>Kode *</Label><Input required value={form.data.code} onChange={(e) => form.setData('code', e.target.value)} placeholder="OUT-SBY-01" /></div>
                            <div><Label>Nama Cabang *</Label><Input required value={form.data.name} onChange={(e) => form.setData('name', e.target.value)} /></div>
                            <div><Label>Kota</Label><Input value={form.data.city} onChange={(e) => form.setData('city', e.target.value)} /></div>
                            <div>
                                <Label>Printer</Label>
                                <Select value={form.data.printer_width} onValueChange={(v) => form.setData('printer_width', v)}>
                                    <SelectTrigger><SelectValue /></SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="80mm">Thermal 80mm</SelectItem>
                                        <SelectItem value="58mm">Thermal 58mm</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                            <div className="flex items-end">
                                <Button type="submit" disabled={form.processing} className="bg-indigo-600 text-white w-full">Simpan</Button>
                            </div>
                        </form>
                    </CardContent>
                </Card>

                <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                    {outlets.map((o) => (
                        <Card key={o.id}>
                            <CardHeader className="flex flex-row items-center justify-between pb-2">
                                <CardTitle className="text-base">{o.name}</CardTitle>
                                <Badge>{o.is_active ? 'Aktif' : 'Nonaktif'}</Badge>
                            </CardHeader>
                            <CardContent className="space-y-1 text-sm text-muted-foreground">
                                <p>Kode: <span className="font-mono text-foreground">{o.code}</span></p>
                                <p>Kota: {o.city || '-'}</p>
                                <p>Pajak: {Number(o.tax_rate)}% · Printer: {o.printer_width}</p>
                            </CardContent>
                        </Card>
                    ))}
                </div>
            </div>
        </AppLayout>
    );
}
