<?php

namespace App\Imports;

use App\Models\Category;
use App\Models\Inventory;
use App\Models\Product;
use Illuminate\Support\Collection;
use Illuminate\Support\Str;
use Maatwebsite\Excel\Concerns\ToCollection;
use Maatwebsite\Excel\Concerns\WithHeadingRow;

class ProductsImport implements ToCollection, WithHeadingRow
{
    public function __construct(
        private int $businessId,
        private int $outletId
    ) {}

    public function collection(Collection $rows): void
    {
        foreach ($rows as $row) {
            if (empty($row['sku']) || empty($row['nama_produk'])) {
                continue;
            }

            $category = null;
            if (! empty($row['kategori'])) {
                $category = Category::firstOrCreate(
                    ['business_id' => $this->businessId, 'slug' => Str::slug($row['kategori'])],
                    ['name' => $row['kategori'], 'is_active' => true]
                );
            }

            $product = Product::updateOrCreate(
                ['business_id' => $this->businessId, 'sku' => trim((string) $row['sku'])],
                [
                    'category_id' => $category?->id,
                    'barcode' => $row['barcode'] ?? null,
                    'name' => trim((string) $row['nama_produk']),
                    'slug' => Str::slug($row['nama_produk']).'-'.Str::lower(Str::random(4)),
                    'unit_name' => $row['satuan'] ?? 'pcs',
                    'cost_price' => (float) ($row['harga_modal'] ?? 0),
                    'selling_price' => (float) ($row['harga_jual'] ?? 0),
                    'wholesale_price' => isset($row['harga_grosir']) && $row['harga_grosir'] !== '' ? (float) $row['harga_grosir'] : null,
                    'wholesale_min_qty' => (int) ($row['min_qty_grosir'] ?? 0),
                    'tax_rate' => (float) ($row['pajak'] ?? 0),
                    'min_stock' => (float) ($row['minimum_stok'] ?? 5),
                    'is_active' => true,
                ]
            );

            Inventory::firstOrCreate(
                [
                    'business_id' => $this->businessId,
                    'outlet_id' => $this->outletId,
                    'product_id' => $product->id,
                    'product_variant_id' => null,
                ],
                ['quantity' => (float) ($row['stok_awal'] ?? 0), 'min_stock' => $product->min_stock]
            );
        }
    }
}
