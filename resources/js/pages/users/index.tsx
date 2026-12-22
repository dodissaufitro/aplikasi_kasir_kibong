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

interface UsersProps {
    users: Array<{
        id: number;
        name: string;
        email: string;
        is_active: boolean;
        roles: Array<{ name: string }>;
        default_outlet?: { name: string } | null;
    }>;
    roles: Array<{ id: number; name: string }>;
    outlets: Array<{ id: number; name: string; code: string }>;
}

const breadcrumbs: BreadcrumbItem[] = [{ title: 'Pengguna & RBAC', href: '/users' }];

export default function UsersIndex({ users, roles, outlets }: UsersProps) {
    const form = useForm({
        name: '',
        email: '',
        password: '',
        role: 'Kasir',
        default_outlet_id: outlets[0] ? String(outlets[0].id) : '',
        is_active: true,
    });

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        form.post('/users', {
            onSuccess: () => {
                form.reset('name', 'email', 'password');
                toast.success('Pengguna berhasil ditambahkan.');
            },
        });
    };

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Manajemen Pengguna & Role" />
            <div className="flex flex-1 flex-col gap-5 p-4 md:p-6">
                <Card>
                    <CardHeader><CardTitle className="text-base">Tambah Pengguna Baru</CardTitle></CardHeader>
                    <CardContent>
                        <form onSubmit={submit} className="grid grid-cols-1 gap-3 md:grid-cols-6 text-sm">
                            <div><Label>Nama *</Label><Input required value={form.data.name} onChange={(e) => form.setData('name', e.target.value)} /></div>
                            <div><Label>Email *</Label><Input type="email" required value={form.data.email} onChange={(e) => form.setData('email', e.target.value)} /></div>
                            <div><Label>Password *</Label><Input type="password" required value={form.data.password} onChange={(e) => form.setData('password', e.target.value)} /></div>
                            <div>
                                <Label>Role *</Label>
                                <Select value={form.data.role} onValueChange={(v) => form.setData('role', v)}>
                                    <SelectTrigger><SelectValue /></SelectTrigger>
                                    <SelectContent>
                                        {roles.map((r) => <SelectItem key={r.id} value={r.name}>{r.name}</SelectItem>)}
                                    </SelectContent>
                                </Select>
                            </div>
                            <div>
                                <Label>Cabang Utama *</Label>
                                <Select value={form.data.default_outlet_id} onValueChange={(v) => form.setData('default_outlet_id', v)}>
                                    <SelectTrigger><SelectValue /></SelectTrigger>
                                    <SelectContent>
                                        {outlets.map((o) => <SelectItem key={o.id} value={String(o.id)}>{o.name}</SelectItem>)}
                                    </SelectContent>
                                </Select>
                            </div>
                            <div className="flex items-end">
                                <Button type="submit" disabled={form.processing} className="bg-indigo-600 text-white w-full">Simpan</Button>
                            </div>
                        </form>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader><CardTitle className="text-base">Daftar Pengguna</CardTitle></CardHeader>
                    <CardContent>
                        <div className="space-y-2.5 md:hidden">
                            {users.map((u) => (
                                <div key={u.id} className="rounded-xl border p-3 text-xs space-y-1.5">
                                    <div className="flex items-start justify-between gap-2">
                                        <div>
                                            <p className="text-sm font-semibold">{u.name}</p>
                                            <p className="text-muted-foreground">{u.email}</p>
                                        </div>
                                        <Badge variant={u.is_active ? 'default' : 'secondary'} className="text-[10px]">
                                            {u.is_active ? 'Aktif' : 'Nonaktif'}
                                        </Badge>
                                    </div>
                                    <div className="flex items-center justify-between border-t pt-2">
                                        <Badge variant="outline" className="text-[10px]">{u.roles.map((r) => r.name).join(', ')}</Badge>
                                        <span className="text-muted-foreground">{u.default_outlet?.name ?? '-'}</span>
                                    </div>
                                </div>
                            ))}
                        </div>

                        <div className="hidden md:block overflow-x-auto">
                        <table className="w-full text-sm">
                            <thead>
                                <tr className="border-b text-left text-muted-foreground">
                                    <th className="pb-2">Nama</th>
                                    <th className="pb-2">Email</th>
                                    <th className="pb-2">Role</th>
                                    <th className="pb-2">Cabang Utama</th>
                                    <th className="pb-2">Status</th>
                                </tr>
                            </thead>
                            <tbody>
                                {users.map((u) => (
                                    <tr key={u.id} className="border-b last:border-0">
                                        <td className="py-2 font-medium">{u.name}</td>
                                        <td className="py-2 text-xs">{u.email}</td>
                                        <td className="py-2"><Badge variant="outline">{u.roles.map((r) => r.name).join(', ')}</Badge></td>
                                        <td className="py-2 text-xs">{u.default_outlet?.name ?? '-'}</td>
                                        <td className="py-2"><Badge variant={u.is_active ? 'default' : 'secondary'}>{u.is_active ? 'Aktif' : 'Nonaktif'}</Badge></td>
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
