<?php

namespace App\Exports;

use App\Models\Product;
use Illuminate\Support\Collection;
use Maatwebsite\Excel\Concerns\FromCollection;
use Maatwebsite\Excel\Concerns\WithHeadings;
use Maatwebsite\Excel\Concerns\WithMapping;

class ProductsExport implements FromCollection, WithHeadings, WithMapping
{
    public function __construct(private int $businessId) {}

    public function collection(): Collection
    {
        return Product::with(['category:id,name', 'brand:id,name'])
            ->where('business_id', $this->businessId)
            ->orderBy('name')
            ->get();
    }

    public function headings(): array
    {
        return [
            'SKU',
            'Barcode',
            'Nama Produk',
            'Kategori',
            'Brand',
            'Satuan',
            'Harga Modal',
            'Harga Jual',
            'Harga Grosir',
            'Min Qty Grosir',
            'Pajak (%)',
            'Minimum Stok',
            'Status Aktif',
        ];
    }

    public function map($product): array
    {
        return [
            $product->sku,
            $product->barcode,
            $product->name,
            $product->category?->name ?? '-',
            $product->brand?->name ?? '-',
            $product->unit_name,
            $product->cost_price,
            $product->selling_price,
            $product->wholesale_price,
            $product->wholesale_min_qty,
            $product->tax_rate,
            $product->min_stock,
            $product->is_active ? 'Aktif' : 'Nonaktif',
        ];
    }
}
