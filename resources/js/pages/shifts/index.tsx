import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import AppLayout from '@/layouts/app-layout';
import { formatDateTime, formatIDR } from '@/lib/format';
import { type BreadcrumbItem } from '@/types';
import { Head, useForm } from '@inertiajs/react';
import { toast } from 'sonner';

interface ShiftRow {
    id: number;
    shift_number: string;
    opened_at: string;
    closed_at: string | null;
    opening_cash: string | number;
    cash_sales_total: string | number;
    non_cash_sales_total: string | number;
    expected_cash: string | number;
    actual_cash: string | number | null;
    cash_difference: string | number | null;
    status: string;
    user?: { name: string };
}

interface ShiftsProps {
    shifts: { data: ShiftRow[] };
    activeShift: ShiftRow | null;
}

const breadcrumbs: BreadcrumbItem[] = [{ title: 'Shift Kasir', href: '/shifts' }];

export default function ShiftsIndex({ shifts, activeShift }: ShiftsProps) {
    const openForm = useForm({ opening_cash: '200000', notes: '' });
    const closeForm = useForm({ actual_cash: '', notes: '' });
    const cashForm = useForm({ type: 'cash_in', amount: '', reason: '' });

    const submitOpen = (e: React.FormEvent) => {
        e.preventDefault();
        openForm.post('/shifts/open', {
            onSuccess: () => toast.success('Shift kasir dibuka.'),
            onError: () => toast.error('Gagal membuka shift.'),
        });
    };

    const submitClose = (e: React.FormEvent) => {
        e.preventDefault();
        if (!activeShift) return;
        closeForm.post(`/shifts/${activeShift.id}/close`, {
            onSuccess: () => toast.success('Shift kasir ditutup.'),
            onError: () => toast.error('Gagal menutup shift.'),
        });
    };

    const submitCashMovement = (e: React.FormEvent) => {
        e.preventDefault();
        if (!activeShift) return;
        cashForm.post(`/shifts/${activeShift.id}/cash-movement`, {
            onSuccess: () => {
                cashForm.reset('amount', 'reason');
                toast.success('Mutasi kas dicatat.');
            },
        });
    };

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Shift Kasir" />
            <div className="flex flex-1 flex-col gap-5 p-4 md:p-6">
                {!activeShift ? (
                    <Card className="max-w-md">
                        <CardHeader><CardTitle className="text-base">Buka Shift Kasir</CardTitle></CardHeader>
                        <CardContent>
                            <form onSubmit={submitOpen} className="space-y-3 text-sm">
                                <div>
                                    <Label>Modal Awal Kas (Rp)</Label>
                                    <Input type="number" required value={openForm.data.opening_cash} onChange={(e) => openForm.setData('opening_cash', e.target.value)} />
                                </div>
                                <div>
                                    <Label>Catatan</Label>
                                    <Input value={openForm.data.notes} onChange={(e) => openForm.setData('notes', e.target.value)} />
                                </div>
                                <Button type="submit" disabled={openForm.processing} className="bg-indigo-600 text-white">Buka Shift</Button>
                            </form>
                        </CardContent>
                    </Card>
                ) : (
                    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                        <Card>
                            <CardHeader><CardTitle className="text-base">Shift Aktif: {activeShift.shift_number}</CardTitle></CardHeader>
                            <CardContent className="space-y-4 text-sm">
                                <div className="grid grid-cols-2 gap-2 rounded border p-3">
                                    <div>Modal Awal: <strong>{formatIDR(activeShift.opening_cash)}</strong></div>
                                    <div>Penjualan Tunai: <strong>{formatIDR(activeShift.cash_sales_total)}</strong></div>
                                    <div>Penjualan Digital: <strong>{formatIDR(activeShift.non_cash_sales_total)}</strong></div>
                                    <div>Kas Seharusnya: <strong className="text-indigo-600">{formatIDR(activeShift.expected_cash)}</strong></div>
                                </div>
                                <form onSubmit={submitClose} className="space-y-2">
                                    <Label>Kas Aktual di Laci (Rp)</Label>
                                    <Input type="number" required value={closeForm.data.actual_cash} onChange={(e) => closeForm.setData('actual_cash', e.target.value)} />
                                    <Button type="submit" variant="destructive" disabled={closeForm.processing}>Tutup Shift</Button>
                                </form>
                            </CardContent>
                        </Card>

                        <Card>
                            <CardHeader><CardTitle className="text-base">Kas Masuk / Kas Keluar</CardTitle></CardHeader>
                            <CardContent>
                                <form onSubmit={submitCashMovement} className="space-y-3 text-sm">
                                    <div className="flex gap-2">
                                        <Button type="button" variant={cashForm.data.type === 'cash_in' ? 'default' : 'outline'} onClick={() => cashForm.setData('type', 'cash_in')}>Cash In</Button>
                                        <Button type="button" variant={cashForm.data.type === 'cash_out' ? 'default' : 'outline'} onClick={() => cashForm.setData('type', 'cash_out')}>Cash Out</Button>
                                    </div>
                                    <div>
                                        <Label>Nominal (Rp)</Label>
                                        <Input type="number" required value={cashForm.data.amount} onChange={(e) => cashForm.setData('amount', e.target.value)} />
                                    </div>
                                    <div>
                                        <Label>Keterangan</Label>
                                        <Input required value={cashForm.data.reason} onChange={(e) => cashForm.setData('reason', e.target.value)} />
                                    </div>
                                    <Button type="submit" disabled={cashForm.processing}>Catat Kas</Button>
                                </form>
                            </CardContent>
                        </Card>
                    </div>
                )}

                <Card>
                    <CardHeader><CardTitle className="text-base">Riwayat Shift Kasir</CardTitle></CardHeader>
                    <CardContent>
                        <div className="space-y-2.5 md:hidden">
                            {shifts.data.map((sh) => (
                                <div key={sh.id} className="rounded-xl border p-3 text-xs space-y-1.5">
                                    <div className="flex items-center justify-between gap-2">
                                        <span className="font-mono font-semibold">{sh.shift_number}</span>
                                        <Badge variant={sh.status === 'open' ? 'default' : 'secondary'} className="text-[10px]">
                                            {sh.status}
                                        </Badge>
                                    </div>
                                    <div className="flex justify-between text-muted-foreground">
                                        <span>{sh.user?.name}</span>
                                        <span>{formatDateTime(sh.opened_at)}</span>
                                    </div>
                                    <div className="grid grid-cols-2 gap-1 border-t pt-2">
                                        <div>Modal: <strong>{formatIDR(sh.opening_cash)}</strong></div>
                                        <div className="text-right">Seharusnya: <strong>{formatIDR(sh.expected_cash)}</strong></div>
                                        <div>Aktual: <strong>{sh.actual_cash !== null ? formatIDR(sh.actual_cash) : '-'}</strong></div>
                                        <div className="text-right">Selisih: <strong>{sh.cash_difference !== null ? formatIDR(sh.cash_difference) : '-'}</strong></div>
                                    </div>
                                </div>
                            ))}
                        </div>

                        <div className="hidden md:block overflow-x-auto">
                        <table className="w-full text-sm">
                            <thead>
                                <tr className="border-b text-left text-muted-foreground">
                                    <th className="pb-2">No. Shift</th>
                                    <th className="pb-2">Kasir</th>
                                    <th className="pb-2">Buka</th>
                                    <th className="pb-2 text-right">Modal</th>
                                    <th className="pb-2 text-right">Kas Seharusnya</th>
                                    <th className="pb-2 text-right">Kas Aktual</th>
                                    <th className="pb-2 text-right">Selisih</th>
                                    <th className="pb-2">Status</th>
                                </tr>
                            </thead>
                            <tbody>
                                {shifts.data.map((sh) => (
                                    <tr key={sh.id} className="border-b last:border-0">
                                        <td className="py-2 font-mono text-xs">{sh.shift_number}</td>
                                        <td className="py-2">{sh.user?.name}</td>
                                        <td className="py-2 text-xs">{formatDateTime(sh.opened_at)}</td>
                                        <td className="py-2 text-right">{formatIDR(sh.opening_cash)}</td>
                                        <td className="py-2 text-right">{formatIDR(sh.expected_cash)}</td>
                                        <td className="py-2 text-right">{sh.actual_cash !== null ? formatIDR(sh.actual_cash) : '-'}</td>
                                        <td className="py-2 text-right">{sh.cash_difference !== null ? formatIDR(sh.cash_difference) : '-'}</td>
                                        <td className="py-2"><Badge variant={sh.status === 'open' ? 'default' : 'secondary'}>{sh.status}</Badge></td>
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
