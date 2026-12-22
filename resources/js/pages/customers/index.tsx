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

interface CustomersProps {
    customers: {
        data: Array<{
            id: number;
            customer_code: string;
            name: string;
            phone: string | null;
            email: string | null;
            membership_level: string;
            points_balance: number;
            discount_percent: string | number;
            total_spent: string | number;
            sales_count: number;
        }>;
    };
}

const breadcrumbs: BreadcrumbItem[] = [{ title: 'Pelanggan & Member', href: '/customers' }];

export default function CustomersIndex({ customers }: CustomersProps) {
    const form = useForm({
        name: '',
        phone: '',
        email: '',
        address: '',
        membership_level: 'regular',
        discount_percent: '0',
    });

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        form.post('/customers', {
            onSuccess: () => {
                form.reset();
                toast.success('Pelanggan ditambahkan.');
            },
        });
    };

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Pelanggan & Loyalty" />
            <div className="flex flex-1 flex-col gap-5 p-4 md:p-6">
                <Card>
                    <CardHeader><CardTitle className="text-base">Tambah Pelanggan / Member</CardTitle></CardHeader>
                    <CardContent>
                        <form onSubmit={submit} className="grid grid-cols-1 gap-3 md:grid-cols-5 text-sm">
                            <div>
                                <Label>Nama *</Label>
                                <Input required value={form.data.name} onChange={(e) => form.setData('name', e.target.value)} />
                            </div>
                            <div>
                                <Label>Telepon</Label>
                                <Input value={form.data.phone} onChange={(e) => form.setData('phone', e.target.value)} />
                            </div>
                            <div>
                                <Label>Level Member</Label>
                                <Select value={form.data.membership_level} onValueChange={(v) => form.setData('membership_level', v)}>
                                    <SelectTrigger><SelectValue /></SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="regular">Regular</SelectItem>
                                        <SelectItem value="silver">Silver</SelectItem>
                                        <SelectItem value="gold">Gold</SelectItem>
                                        <SelectItem value="platinum">Platinum</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                            <div>
                                <Label>Diskon Member (%)</Label>
                                <Input type="number" value={form.data.discount_percent} onChange={(e) => form.setData('discount_percent', e.target.value)} />
                            </div>
                            <div className="flex items-end">
                                <Button type="submit" disabled={form.processing} className="bg-indigo-600 text-white w-full">Simpan</Button>
                            </div>
                        </form>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader><CardTitle className="text-base">Daftar Pelanggan</CardTitle></CardHeader>
                    <CardContent>
                        <div className="space-y-2.5 md:hidden">
                            {customers.data.map((c) => (
                                <div key={c.id} className="rounded-xl border p-3 text-xs space-y-1.5">
                                    <div className="flex items-center justify-between gap-2">
                                        <div>
                                            <p className="text-sm font-semibold">{c.name}</p>
                                            <p className="font-mono text-[11px] text-muted-foreground">{c.customer_code} · {c.phone || '-'}</p>
                                        </div>
                                        <Badge variant="outline" className="uppercase text-[10px]">{c.membership_level}</Badge>
                                    </div>
                                    <div className="flex justify-between border-t pt-2">
                                        <span className="font-semibold text-indigo-600">{c.points_balance} pts ({Number(c.discount_percent)}%)</span>
                                        <span className="font-bold">{formatIDR(c.total_spent)}</span>
                                    </div>
                                </div>
                            ))}
                        </div>

                        <div className="hidden md:block overflow-x-auto">
                        <table className="w-full text-sm">
                            <thead>
                                <tr className="border-b text-left text-muted-foreground">
                                    <th className="pb-2">Kode</th>
                                    <th className="pb-2">Nama</th>
                                    <th className="pb-2">Telepon</th>
                                    <th className="pb-2">Level</th>
                                    <th className="pb-2 text-right">Poin</th>
                                    <th className="pb-2 text-right">Diskon</th>
                                    <th className="pb-2 text-right">Total Belanja</th>
                                </tr>
                            </thead>
                            <tbody>
                                {customers.data.map((c) => (
                                    <tr key={c.id} className="border-b last:border-0">
                                        <td className="py-2 font-mono text-xs">{c.customer_code}</td>
                                        <td className="py-2 font-medium">{c.name}</td>
                                        <td className="py-2 text-xs">{c.phone || '-'}</td>
                                        <td className="py-2"><Badge variant="outline" className="uppercase">{c.membership_level}</Badge></td>
                                        <td className="py-2 text-right font-semibold text-indigo-600">{c.points_balance} pts</td>
                                        <td className="py-2 text-right">{Number(c.discount_percent)}%</td>
                                        <td className="py-2 text-right">{formatIDR(c.total_spent)}</td>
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
