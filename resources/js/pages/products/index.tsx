import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import AppLayout from '@/layouts/app-layout';
import { formatIDR } from '@/lib/format';
import { type BreadcrumbItem } from '@/types';
import { Head, router, useForm } from '@inertiajs/react';
import { ImagePlus, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';

interface ProductRow {
    id: number;
    sku: string;
    name: string;
    unit_name: string;
    cost_price: string | number;
    selling_price: string | number;
    wholesale_price: string | number | null;
    min_stock: string | number;
    image_path: string | null;
    category_id: number | null;
    brand_id: number | null;
    is_active: boolean;
    category?: { id: number; name: string } | null;
    brand?: { id: number; name: string } | null;
    inventories?: Array<{ quantity: string | number }>;
}

interface ProductsProps {
    products: { data: ProductRow[] };
    categories: Array<{ id: number; name: string }>;
    brands: Array<{ id: number; name: string }>;
    filters: { search?: string; category_id?: string };
}

const breadcrumbs: BreadcrumbItem[] = [{ title: 'Produk', href: '/products' }];

export default function ProductsIndex({ products, categories, brands, filters }: ProductsProps) {
    const [search, setSearch] = useState(filters.search ?? '');
    const [showCreate, setShowCreate] = useState(false);
    const [editing, setEditing] = useState<ProductRow | null>(null);
    const [previewUrl, setPreviewUrl] = useState<string | null>(null);
    const [editPreviewUrl, setEditPreviewUrl] = useState<string | null>(null);

    const form = useForm({
        name: '',
        category_id: '',
        brand_id: '',
        unit_name: 'porsi',
        cost_price: '0',
        selling_price: '0',
        wholesale_price: '',
        wholesale_min_qty: '0',
        discount_type: 'none',
        discount_value: '0',
        tax_rate: '11',
        min_stock: '5',
        initial_stock: '0',
        is_active: true,
        image: null as File | null,
    });

    const editForm = useForm({
        _method: 'PUT',
        name: '',
        category_id: '',
        brand_id: '',
        unit_name: 'porsi',
        cost_price: '0',
        selling_price: '0',
        discount_type: 'none',
        discount_value: '0',
        tax_rate: '11',
        min_stock: '5',
        is_active: true,
        image: null as File | null,
    });

    const handleSearch = (e: React.FormEvent) => {
        e.preventDefault();
        router.get('/products', { search }, { preserveState: true });
    };

    const submitProduct = (e: React.FormEvent) => {
        e.preventDefault();
        form.post('/products', {
            forceFormData: true,
            onSuccess: () => {
                setShowCreate(false);
                setPreviewUrl(null);
                form.reset();
                toast.success('Produk berhasil ditambahkan.');
            },
            onError: () => toast.error('Periksa kembali data produk.'),
        });
    };

    const openEdit = (p: ProductRow) => {
        setEditing(p);
        setEditPreviewUrl(p.image_path);
        editForm.setData({
            _method: 'PUT',
            name: p.name,
            category_id: p.category_id ? String(p.category_id) : '',
            brand_id: p.brand_id ? String(p.brand_id) : '',
            unit_name: p.unit_name,
            cost_price: String(p.cost_price),
            selling_price: String(p.selling_price),
            discount_type: 'none',
            discount_value: '0',
            tax_rate: '11',
            min_stock: String(p.min_stock),
            is_active: p.is_active,
            image: null,
        });
    };

    const submitEdit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!editing) return;
        editForm.post(`/products/${editing.id}`, {
            forceFormData: true,
            onSuccess: () => {
                setEditing(null);
                setEditPreviewUrl(null);
                toast.success('Produk berhasil diperbarui.');
            },
            onError: () => toast.error('Gagal memperbarui produk.'),
        });
    };

    const handleDelete = (p: ProductRow) => {
        if (!window.confirm(`Hapus produk "${p.name}"?`)) return;
        router.delete(`/products/${p.id}`, {
            onSuccess: () => toast.success('Produk berhasil dihapus.'),
        });
    };

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Master Produk" />
            <div className="flex flex-1 flex-col gap-4 p-3 sm:p-4 md:p-6">
                {/* Indigo Header Card */}
                <div className="rounded-2xl bg-gradient-to-br from-indigo-600 via-indigo-600 to-blue-600 p-4 text-white shadow-md sm:p-5">
                    <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                        <div>
                            <h1 className="text-lg font-extrabold sm:text-xl">Master Data Produk</h1>
                            <p className="text-xs text-indigo-100">
                                {products.data.length} produk terdaftar · Kelola foto, harga, dan stok.
                            </p>
                        </div>
                        <div className="flex items-center">
                            <Button
                                size="sm"
                                variant="secondary"
                                className="h-9 rounded-xl text-xs font-bold text-indigo-700 shadow-xs"
                                onClick={() => setShowCreate(true)}
                            >
                                <Plus className="mr-1.5 h-4 w-4" />
                                Tambah Produk
                            </Button>
                        </div>
                    </div>

                    {/* Search Bar inside Header */}
                    <form onSubmit={handleSearch} className="mt-3 flex gap-2">
                        <div className="relative flex-1">
                            <Search className="absolute top-2.5 left-3 h-4 w-4 text-slate-400" />
                            <Input
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                placeholder="Cari nama produk..."
                                className="h-9 rounded-xl border-0 bg-white/95 pl-9 text-sm text-slate-900 placeholder:text-slate-400"
                            />
                        </div>
                        <Button type="submit" variant="secondary" className="h-9 rounded-xl font-semibold text-indigo-700">
                            Cari
                        </Button>
                    </form>
                </div>

                {/* Android 2-Column Card Grid */}
                <div className="grid grid-cols-2 gap-2.5 md:hidden">
                    {products.data.map((p) => {
                        const stock = Number(p.inventories?.[0]?.quantity ?? 0);
                        return (
                            <Card key={p.id} className="flex flex-col gap-0 overflow-hidden rounded-2xl border-slate-200/80 p-0 shadow-xs dark:border-slate-800">
                                <div className="relative h-28 w-full shrink-0 overflow-hidden bg-slate-100 dark:bg-slate-800">
                                    {p.image_path ? (
                                        <img src={p.image_path} alt={p.name} className="h-full w-full object-cover" />
                                    ) : (
                                        <div className="flex h-full w-full items-center justify-center text-slate-400">
                                            <ImagePlus className="h-8 w-8" />
                                        </div>
                                    )}
                                    <Badge
                                        variant={p.is_active ? 'default' : 'secondary'}
                                        className="absolute top-1.5 left-1.5 bg-indigo-600/90 px-1.5 py-0 text-[9px] text-white"
                                    >
                                        {p.is_active ? 'Aktif' : 'Nonaktif'}
                                    </Badge>
                                    <Badge className="absolute right-1.5 bottom-1.5 bg-slate-900/75 px-1.5 py-0 text-[9px] text-white">
                                        Stok {stock}
                                    </Badge>
                                </div>

                                <CardContent className="flex flex-1 flex-col justify-between gap-2 p-2.5">
                                    <div>
                                        <p className="line-clamp-2 min-h-[2rem] text-xs font-semibold leading-snug">{p.name}</p>
                                        <p className="truncate text-[10px] text-muted-foreground">{p.category?.name ?? 'Umum'}</p>
                                    </div>

                                    <div className="space-y-1.5">
                                        <div>
                                            <p className="text-[10px] text-muted-foreground">Modal: {formatIDR(p.cost_price)}</p>
                                            <p className="text-sm font-extrabold text-indigo-600 dark:text-indigo-400">
                                                {formatIDR(p.selling_price)}
                                            </p>
                                        </div>

                                        <div className="flex gap-1.5 border-t pt-1.5">
                                            <Button size="sm" variant="outline" className="h-7 flex-1 rounded-lg px-1.5 text-[11px]" onClick={() => openEdit(p)}>
                                                <Pencil className="mr-1 h-3 w-3" /> Edit
                                            </Button>
                                            <Button size="sm" variant="outline" className="h-7 rounded-lg px-2 text-destructive" onClick={() => handleDelete(p)}>
                                                <Trash2 className="h-3 w-3" />
                                            </Button>
                                        </div>
                                    </div>
                                </CardContent>
                            </Card>
                        );
                    })}
                </div>

                {/* Desktop Table */}
                <Card className="hidden md:block rounded-2xl border-slate-200/80 shadow-xs dark:border-slate-800">
                    <CardContent className="p-4 overflow-x-auto">
                        <table className="w-full text-sm">
                            <thead>
                                <tr className="border-b text-left text-muted-foreground">
                                    <th className="pb-2 font-medium">Nama Produk</th>
                                    <th className="pb-2 font-medium">Kategori</th>
                                    <th className="pb-2 text-right font-medium">Modal</th>
                                    <th className="pb-2 text-right font-medium">Harga Jual</th>
                                    <th className="pb-2 text-right font-medium">Stok</th>
                                    <th className="pb-2 font-medium">Status</th>
                                    <th className="pb-2 text-right font-medium">Aksi</th>
                                </tr>
                            </thead>
                            <tbody>
                                {products.data.map((p) => (
                                    <tr key={p.id} className="border-b last:border-0">
                                        <td className="py-2.5 font-medium">
                                            <div className="flex items-center gap-2.5">
                                                {p.image_path ? (
                                                    <img src={p.image_path} alt={p.name} className="h-10 w-10 rounded-lg border object-cover" />
                                                ) : (
                                                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-slate-100 text-slate-400">
                                                        <ImagePlus className="h-4 w-4" />
                                                    </div>
                                                )}
                                                <span>{p.name}</span>
                                            </div>
                                        </td>
                                        <td className="py-2.5 text-xs">{p.category?.name ?? '-'}</td>
                                        <td className="py-2.5 text-right">{formatIDR(p.cost_price)}</td>
                                        <td className="py-2.5 text-right font-semibold">{formatIDR(p.selling_price)}</td>
                                        <td className="py-2.5 text-right">
                                            {Number(p.inventories?.[0]?.quantity ?? 0)} {p.unit_name}
                                        </td>
                                        <td className="py-2.5">
                                            <Badge variant={p.is_active ? 'default' : 'secondary'}>
                                                {p.is_active ? 'Aktif' : 'Nonaktif'}
                                            </Badge>
                                        </td>
                                        <td className="py-2.5 text-right space-x-1">
                                            <Button size="sm" variant="ghost" onClick={() => openEdit(p)}>
                                                <Pencil className="h-4 w-4" />
                                            </Button>
                                            <Button size="sm" variant="ghost" className="text-destructive" onClick={() => handleDelete(p)}>
                                                <Trash2 className="h-4 w-4" />
                                            </Button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </CardContent>
                </Card>
            </div>

            {/* Create Product Modal */}
            <Dialog open={showCreate} onOpenChange={setShowCreate}>
                <DialogContent className="max-w-lg">
                    <DialogHeader>
                        <DialogTitle>Tambah Produk Baru</DialogTitle>
                    </DialogHeader>
                    <form onSubmit={submitProduct} className="grid grid-cols-2 gap-3 text-sm">
                        <div className="col-span-2">
                            <Label>Nama Produk *</Label>
                            <Input required value={form.data.name} onChange={(e) => form.setData('name', e.target.value)} />
                        </div>
                        <div className="col-span-2">
                            <Label>Foto Produk (JPG/PNG/WEBP, maks 2MB)</Label>
                            <div className="mt-1 flex items-center gap-3">
                                {previewUrl && (
                                    <img src={previewUrl} alt="Preview" className="h-14 w-14 rounded-lg border object-cover" />
                                )}
                                <Input
                                    type="file"
                                    accept="image/jpeg,image/png,image/webp"
                                    onChange={(e) => {
                                        const file = e.target.files?.[0] ?? null;
                                        form.setData('image', file);
                                        setPreviewUrl(file ? URL.createObjectURL(file) : null);
                                    }}
                                />
                            </div>
                        </div>
                        <div>
                            <Label>Kategori</Label>
                            <Select value={form.data.category_id} onValueChange={(v) => form.setData('category_id', v)}>
                                <SelectTrigger><SelectValue placeholder="Pilih" /></SelectTrigger>
                                <SelectContent>
                                    {categories.map((c) => <SelectItem key={c.id} value={String(c.id)}>{c.name}</SelectItem>)}
                                </SelectContent>
                            </Select>
                        </div>
                        <div>
                            <Label>Brand</Label>
                            <Select value={form.data.brand_id} onValueChange={(v) => form.setData('brand_id', v)}>
                                <SelectTrigger><SelectValue placeholder="Pilih" /></SelectTrigger>
                                <SelectContent>
                                    {brands.map((b) => <SelectItem key={b.id} value={String(b.id)}>{b.name}</SelectItem>)}
                                </SelectContent>
                            </Select>
                        </div>
                        <div>
                            <Label>Harga Modal *</Label>
                            <Input type="number" required value={form.data.cost_price} onChange={(e) => form.setData('cost_price', e.target.value)} />
                        </div>
                        <div>
                            <Label>Harga Jual *</Label>
                            <Input type="number" required value={form.data.selling_price} onChange={(e) => form.setData('selling_price', e.target.value)} />
                        </div>
                        <div>
                            <Label>Satuan</Label>
                            <Input value={form.data.unit_name} onChange={(e) => form.setData('unit_name', e.target.value)} />
                        </div>
                        <div>
                            <Label>Stok Awal</Label>
                            <Input type="number" value={form.data.initial_stock} onChange={(e) => form.setData('initial_stock', e.target.value)} />
                        </div>
                        <div className="col-span-2 flex justify-end gap-2 pt-2">
                            <Button type="button" variant="outline" onClick={() => setShowCreate(false)}>Batal</Button>
                            <Button type="submit" disabled={form.processing} className="bg-indigo-600 text-white">Simpan</Button>
                        </div>
                    </form>
                </DialogContent>
            </Dialog>

            {/* Edit Product Modal */}
            <Dialog open={!!editing} onOpenChange={() => setEditing(null)}>
                <DialogContent className="max-w-lg">
                    <DialogHeader>
                        <DialogTitle>Edit Produk</DialogTitle>
                    </DialogHeader>
                    <form onSubmit={submitEdit} className="grid grid-cols-2 gap-3 text-sm">
                        <div className="col-span-2">
                            <Label>Nama Produk *</Label>
                            <Input required value={editForm.data.name} onChange={(e) => editForm.setData('name', e.target.value)} />
                        </div>
                        <div className="col-span-2">
                            <Label>Ganti Foto Produk</Label>
                            <div className="mt-1 flex items-center gap-3">
                                {editPreviewUrl && (
                                    <img src={editPreviewUrl} alt="Preview" className="h-14 w-14 rounded-lg border object-cover" />
                                )}
                                <Input
                                    type="file"
                                    accept="image/jpeg,image/png,image/webp"
                                    onChange={(e) => {
                                        const file = e.target.files?.[0] ?? null;
                                        editForm.setData('image', file);
                                        if (file) setEditPreviewUrl(URL.createObjectURL(file));
                                    }}
                                />
                            </div>
                        </div>
                        <div>
                            <Label>Kategori</Label>
                            <Select value={editForm.data.category_id} onValueChange={(v) => editForm.setData('category_id', v)}>
                                <SelectTrigger><SelectValue placeholder="Pilih" /></SelectTrigger>
                                <SelectContent>
                                    {categories.map((c) => <SelectItem key={c.id} value={String(c.id)}>{c.name}</SelectItem>)}
                                </SelectContent>
                            </Select>
                        </div>
                        <div>
                            <Label>Satuan</Label>
                            <Input value={editForm.data.unit_name} onChange={(e) => editForm.setData('unit_name', e.target.value)} />
                        </div>
                        <div>
                            <Label>Harga Modal *</Label>
                            <Input type="number" required value={editForm.data.cost_price} onChange={(e) => editForm.setData('cost_price', e.target.value)} />
                        </div>
                        <div>
                            <Label>Harga Jual *</Label>
                            <Input type="number" required value={editForm.data.selling_price} onChange={(e) => editForm.setData('selling_price', e.target.value)} />
                        </div>
                        <div className="col-span-2 flex items-center space-x-2 pt-1">
                            <Checkbox
                                id="edit_prod_active"
                                checked={editForm.data.is_active}
                                onCheckedChange={(v) => editForm.setData('is_active', Boolean(v))}
                            />
                            <Label htmlFor="edit_prod_active">Produk Aktif</Label>
                        </div>
                        <div className="col-span-2 flex justify-end gap-2 pt-2">
                            <Button type="button" variant="outline" onClick={() => setEditing(null)}>Batal</Button>
                            <Button type="submit" disabled={editForm.processing} className="bg-indigo-600 text-white">Simpan Perubahan</Button>
                        </div>
                    </form>
                </DialogContent>
            </Dialog>
        </AppLayout>
    );
}
