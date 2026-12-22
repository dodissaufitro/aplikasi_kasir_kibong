import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import AppLayout from '@/layouts/app-layout';
import { type BreadcrumbItem } from '@/types';
import { Head, router, useForm } from '@inertiajs/react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';

interface CategoryRow {
    id: number;
    name: string;
    slug: string;
    description: string | null;
    is_active: boolean;
    products_count: number;
}

const breadcrumbs: BreadcrumbItem[] = [{ title: 'Kategori Produk', href: '/categories' }];

export default function CategoriesIndex({ categories }: { categories: CategoryRow[] }) {
    const [showCreate, setShowCreate] = useState(false);
    const [editing, setEditing] = useState<CategoryRow | null>(null);

    const createForm = useForm({
        name: '',
        description: '',
        is_active: true,
    });

    const editForm = useForm({
        name: '',
        description: '',
        is_active: true,
    });

    const submitCreate = (e: React.FormEvent) => {
        e.preventDefault();
        createForm.post('/categories', {
            onSuccess: () => {
                setShowCreate(false);
                createForm.reset();
                toast.success('Kategori berhasil ditambahkan.');
            },
            onError: () => toast.error('Gagal menambahkan kategori.'),
        });
    };

    const openEdit = (cat: CategoryRow) => {
        setEditing(cat);
        editForm.setData({
            name: cat.name,
            description: cat.description ?? '',
            is_active: cat.is_active,
        });
    };

    const submitEdit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!editing) return;
        editForm.put(`/categories/${editing.id}`, {
            onSuccess: () => {
                setEditing(null);
                toast.success('Kategori berhasil diperbarui.');
            },
            onError: () => toast.error('Gagal memperbarui kategori.'),
        });
    };

    const handleDelete = (cat: CategoryRow) => {
        if (!window.confirm(`Hapus kategori "${cat.name}"?`)) return;
        router.delete(`/categories/${cat.id}`, {
            onSuccess: () => toast.success('Kategori berhasil dihapus.'),
        });
    };

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Manajemen Kategori" />
            <div className="flex flex-1 flex-col gap-4 p-3 sm:p-4 md:p-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                        <h1 className="text-lg font-bold sm:text-xl">Kategori Produk</h1>
                        <p className="text-xs text-muted-foreground sm:text-sm">Tambah, ubah, atau nonaktifkan kategori menu/produk toko.</p>
                    </div>
                    <Button size="sm" className="bg-indigo-600 text-white hover:bg-indigo-700" onClick={() => setShowCreate(true)}>
                        <Plus className="mr-1.5 h-4 w-4" />
                        Tambah Kategori
                    </Button>
                </div>

                <Card className="rounded-2xl border-slate-200/80 shadow-xs dark:border-slate-800">
                    <CardHeader className="pb-2">
                        <CardTitle className="text-base">Daftar Kategori ({categories.length})</CardTitle>
                    </CardHeader>
                    <CardContent>
                        {/* Android Mobile Card List */}
                        <div className="space-y-2.5 md:hidden">
                            {categories.map((cat) => (
                                <div key={cat.id} className="rounded-xl border p-3 text-xs space-y-2">
                                    <div className="flex items-start justify-between gap-2">
                                        <div>
                                            <p className="text-sm font-semibold">{cat.name}</p>
                                            <p className="text-muted-foreground">{cat.description || 'Tidak ada deskripsi'}</p>
                                        </div>
                                        <Badge variant={cat.is_active ? 'default' : 'secondary'} className="text-[10px]">
                                            {cat.is_active ? 'Aktif' : 'Nonaktif'}
                                        </Badge>
                                    </div>
                                    <div className="flex items-center justify-between border-t pt-2">
                                        <span className="font-medium text-indigo-600 dark:text-indigo-400">
                                            {cat.products_count} produk
                                        </span>
                                        <div className="flex gap-1.5">
                                            <Button size="sm" variant="outline" className="h-7 px-2.5 text-xs" onClick={() => openEdit(cat)}>
                                                <Pencil className="mr-1 h-3 w-3" /> Edit
                                            </Button>
                                            <Button size="sm" variant="outline" className="h-7 px-2 text-destructive" onClick={() => handleDelete(cat)}>
                                                <Trash2 className="h-3.5 w-3.5" />
                                            </Button>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>

                        {/* Desktop Table */}
                        <div className="hidden md:block overflow-x-auto">
                            <table className="w-full text-sm">
                                <thead>
                                    <tr className="border-b text-left text-muted-foreground">
                                        <th className="pb-2 font-medium">Nama Kategori</th>
                                        <th className="pb-2 font-medium">Deskripsi</th>
                                        <th className="pb-2 text-right font-medium">Jumlah Produk</th>
                                        <th className="pb-2 font-medium">Status</th>
                                        <th className="pb-2 text-right font-medium">Aksi</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {categories.map((cat) => (
                                        <tr key={cat.id} className="border-b last:border-0">
                                            <td className="py-2.5 font-semibold">{cat.name}</td>
                                            <td className="py-2.5 text-xs text-muted-foreground">{cat.description || '-'}</td>
                                            <td className="py-2.5 text-right font-medium">{cat.products_count}</td>
                                            <td className="py-2.5">
                                                <Badge variant={cat.is_active ? 'default' : 'secondary'}>
                                                    {cat.is_active ? 'Aktif' : 'Nonaktif'}
                                                </Badge>
                                            </td>
                                            <td className="py-2.5 text-right space-x-1">
                                                <Button size="sm" variant="ghost" onClick={() => openEdit(cat)}>
                                                    <Pencil className="h-4 w-4" />
                                                </Button>
                                                <Button size="sm" variant="ghost" className="text-destructive" onClick={() => handleDelete(cat)}>
                                                    <Trash2 className="h-4 w-4" />
                                                </Button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </CardContent>
                </Card>
            </div>

            {/* Create Modal */}
            <Dialog open={showCreate} onOpenChange={setShowCreate}>
                <DialogContent className="max-w-md">
                    <DialogHeader>
                        <DialogTitle>Tambah Kategori Baru</DialogTitle>
                    </DialogHeader>
                    <form onSubmit={submitCreate} className="space-y-4 text-sm">
                        <div>
                            <Label>Nama Kategori *</Label>
                            <Input
                                required
                                value={createForm.data.name}
                                onChange={(e) => createForm.setData('name', e.target.value)}
                                placeholder="Contoh: Martabak Manis"
                            />
                        </div>
                        <div>
                            <Label>Deskripsi</Label>
                            <Input
                                value={createForm.data.description}
                                onChange={(e) => createForm.setData('description', e.target.value)}
                                placeholder="Opsional"
                            />
                        </div>
                        <div className="flex items-center space-x-2">
                            <Checkbox
                                id="create_active"
                                checked={createForm.data.is_active}
                                onCheckedChange={(v) => createForm.setData('is_active', Boolean(v))}
                            />
                            <Label htmlFor="create_active">Kategori Aktif</Label>
                        </div>
                        <div className="flex justify-end gap-2">
                            <Button type="button" variant="outline" onClick={() => setShowCreate(false)}>Batal</Button>
                            <Button type="submit" disabled={createForm.processing} className="bg-indigo-600 text-white">Simpan</Button>
                        </div>
                    </form>
                </DialogContent>
            </Dialog>

            {/* Edit Modal */}
            <Dialog open={!!editing} onOpenChange={() => setEditing(null)}>
                <DialogContent className="max-w-md">
                    <DialogHeader>
                        <DialogTitle>Update Kategori</DialogTitle>
                    </DialogHeader>
                    <form onSubmit={submitEdit} className="space-y-4 text-sm">
                        <div>
                            <Label>Nama Kategori *</Label>
                            <Input
                                required
                                value={editForm.data.name}
                                onChange={(e) => editForm.setData('name', e.target.value)}
                            />
                        </div>
                        <div>
                            <Label>Deskripsi</Label>
                            <Input
                                value={editForm.data.description}
                                onChange={(e) => editForm.setData('description', e.target.value)}
                            />
                        </div>
                        <div className="flex items-center space-x-2">
                            <Checkbox
                                id="edit_active"
                                checked={editForm.data.is_active}
                                onCheckedChange={(v) => editForm.setData('is_active', Boolean(v))}
                            />
                            <Label htmlFor="edit_active">Kategori Aktif</Label>
                        </div>
                        <div className="flex justify-end gap-2">
                            <Button type="button" variant="outline" onClick={() => setEditing(null)}>Batal</Button>
                            <Button type="submit" disabled={editForm.processing} className="bg-indigo-600 text-white">Simpan Perubahan</Button>
                        </div>
                    </form>
                </DialogContent>
            </Dialog>
        </AppLayout>
    );
}
