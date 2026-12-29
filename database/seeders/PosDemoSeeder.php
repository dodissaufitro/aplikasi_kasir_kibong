<?php

namespace Database\Seeders;

use App\Models\Brand;
use App\Models\Business;
use App\Models\Category;
use App\Models\Customer;
use App\Models\Inventory;
use App\Models\Outlet;
use App\Models\Product;
use App\Models\ProductUnit;
use App\Models\ProductVariant;
use App\Models\Promotion;
use App\Models\StockMovement;
use App\Models\Supplier;
use App\Models\User;
use App\Models\Voucher;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class PosDemoSeeder extends Seeder
{
    public function run(): void
    {
        $business = Business::firstOrCreate(
            ['code' => 'KBG-001'],
            [
                'name' => 'Kibong Retail Group',
                'email' => 'admin@kibongpos.id',
                'phone' => '021-5550199',
                'address' => 'Jl. Jenderal Sudirman Kav. 52-53, Jakarta Selatan',
                'tax_id' => '01.234.567.8-012.000',
                'currency' => 'IDR',
                'timezone' => 'Asia/Jakarta',
                'is_active' => true,
            ]
        );

        $outletMain = Outlet::firstOrCreate(
            ['business_id' => $business->id, 'code' => 'OUT-JKT-01'],
            [
                'name' => 'Kibong Mart - Jakarta Pusat',
                'email' => 'jakarta@kibongpos.id',
                'phone' => '021-5550101',
                'address' => 'Jl. MH Thamrin No. 10, Jakarta Pusat',
                'city' => 'Jakarta',
                'tax_rate' => 11.00,
                'service_charge_rate' => 0.00,
                'require_open_shift' => true,
                'allow_negative_stock' => false,
                'receipt_header' => 'Terima Kasih Telah Berbelanja di Kibong Mart',
                'receipt_footer' => 'Barang yang sudah dibeli tidak dapat ditukar kecuali cacat produksi.',
                'printer_width' => '80mm',
                'is_active' => true,
            ]
        );

        $outletBdg = Outlet::firstOrCreate(
            ['business_id' => $business->id, 'code' => 'OUT-BDG-01'],
            [
                'name' => 'Kibong Mart - Bandung',
                'email' => 'bandung@kibongpos.id',
                'phone' => '022-4200102',
                'address' => 'Jl. Braga No. 45, Bandung',
                'city' => 'Bandung',
                'tax_rate' => 11.00,
                'service_charge_rate' => 0.00,
                'require_open_shift' => true,
                'allow_negative_stock' => false,
                'receipt_header' => 'Kibong Mart Braga Bandung',
                'receipt_footer' => 'Follow IG @kibongmart.id untuk promo harian!',
                'printer_width' => '58mm',
                'is_active' => true,
            ]
        );

        $users = [
            ['name' => 'Super Admin', 'email' => 'superadmin@kibongpos.id', 'role' => 'Super Admin', 'outlet' => $outletMain->id],
            ['name' => 'Owner Kibong', 'email' => 'owner@kibongpos.id', 'role' => 'Owner', 'outlet' => $outletMain->id],
            ['name' => 'Admin Toko JKT', 'email' => 'admintoko@kibongpos.id', 'role' => 'Admin Toko', 'outlet' => $outletMain->id],
            ['name' => 'Manager Operasional', 'email' => 'manager@kibongpos.id', 'role' => 'Manager', 'outlet' => $outletMain->id],
            ['name' => 'Kasir Pagi', 'email' => 'kasir@kibongpos.id', 'role' => 'Kasir', 'outlet' => $outletMain->id],
            ['name' => 'Staff Gudang', 'email' => 'gudang@kibongpos.id', 'role' => 'Gudang', 'outlet' => $outletMain->id],
            ['name' => 'Pelanggan Demo', 'email' => 'pelanggan@kibongpos.id', 'phone' => '081234567890', 'role' => 'Pelanggan', 'outlet' => $outletMain->id],
        ];

        foreach ($users as $u) {
            $user = User::firstOrCreate(
                ['email' => $u['email']],
                [
                    'business_id' => $business->id,
                    'default_outlet_id' => $u['outlet'],
                    'name' => $u['name'],
                    'phone' => $u['phone'] ?? null,
                    'password' => Hash::make('password'),
                    'email_verified_at' => now(),
                    'is_active' => true,
                ]
            );
            $user->syncRoles([$u['role']]);
            $user->outlets()->syncWithoutDetaching([
                $outletMain->id => ['is_default' => true],
                $outletBdg->id => ['is_default' => false],
            ]);
        }

        // Categories & Brands
        $catMinuman = Category::firstOrCreate(['business_id' => $business->id, 'slug' => 'minuman'], ['name' => 'Minuman', 'is_active' => true]);
        $catMakanan = Category::firstOrCreate(['business_id' => $business->id, 'slug' => 'makanan-ringan'], ['name' => 'Makanan Ringan', 'is_active' => true]);
        $catSembako = Category::firstOrCreate(['business_id' => $business->id, 'slug' => 'sembako'], ['name' => 'Sembako', 'is_active' => true]);
        $catKopi = Category::firstOrCreate(['business_id' => $business->id, 'slug' => 'kopi-cafe'], ['name' => 'Kopi & Cafe', 'is_active' => true]);

        $brandKibong = Brand::firstOrCreate(['business_id' => $business->id, 'slug' => 'kibong-house'], ['name' => 'Kibong House', 'is_active' => true]);
        $brandNusantara = Brand::firstOrCreate(['business_id' => $business->id, 'slug' => 'nusantara'], ['name' => 'Nusantara', 'is_active' => true]);

        $productsData = [
            [
                'sku' => 'SKU-001', 'barcode' => '8991001000011', 'name' => 'Martabak Manis Cokelat Keju',
                'slug' => 'martabak-manis-cokelat-keju', 'category_id' => $catMakanan->id, 'brand_id' => $brandKibong->id,
                'unit_name' => 'porsi', 'cost_price' => 22000, 'selling_price' => 45000, 'wholesale_price' => 40000,
                'wholesale_min_qty' => 5, 'tax_rate' => 11, 'min_stock' => 15, 'has_variants' => true, 'image_path' => '/images/products/martabak_cokelat_keju.jpg',
            ],
            [
                'sku' => 'SKU-002', 'barcode' => '8991001000028', 'name' => 'Martabak Telur Spesial Daging',
                'slug' => 'martabak-telur-spesial-daging', 'category_id' => $catMakanan->id, 'brand_id' => $brandKibong->id,
                'unit_name' => 'porsi', 'cost_price' => 25000, 'selling_price' => 50000, 'wholesale_price' => 45000,
                'wholesale_min_qty' => 5, 'tax_rate' => 11, 'min_stock' => 15, 'has_variants' => false, 'image_path' => '/images/products/martabak_telur.jpg',
            ],
            [
                'sku' => 'SKU-003', 'barcode' => '8991001000035', 'name' => 'Martabak Red Velvet Oreo',
                'slug' => 'martabak-red-velvet-oreo', 'category_id' => $catMakanan->id, 'brand_id' => $brandKibong->id,
                'unit_name' => 'porsi', 'cost_price' => 28000, 'selling_price' => 55000, 'wholesale_price' => 50000,
                'wholesale_min_qty' => 5, 'tax_rate' => 11, 'min_stock' => 10, 'has_variants' => false, 'image_path' => '/images/products/martabak_red_velvet.jpg',
            ],
            [
                'sku' => 'SKU-004', 'barcode' => '8991001000042', 'name' => 'Martabak Pandan Keju Susu',
                'slug' => 'martabak-pandan-keju-susu', 'category_id' => $catMakanan->id, 'brand_id' => $brandKibong->id,
                'unit_name' => 'porsi', 'cost_price' => 20000, 'selling_price' => 42000, 'wholesale_price' => 38000,
                'wholesale_min_qty' => 5, 'tax_rate' => 11, 'min_stock' => 8, 'has_variants' => false, 'image_path' => '/images/products/martabak_pandan.jpg',
            ],
            [
                'sku' => 'SKU-005', 'barcode' => '8991001000059', 'name' => 'Martabak Matcha Almond',
                'slug' => 'martabak-matcha-almond', 'category_id' => $catMakanan->id, 'brand_id' => $brandKibong->id,
                'unit_name' => 'porsi', 'cost_price' => 26000, 'selling_price' => 52000, 'wholesale_price' => null,
                'wholesale_min_qty' => 0, 'tax_rate' => 11, 'min_stock' => 10, 'has_variants' => false, 'image_path' => '/images/products/martabak_matcha.jpg',
            ],
            [
                'sku' => 'SKU-006', 'barcode' => '8991001000066', 'name' => 'Martabak Mini Aneka Topping',
                'slug' => 'martabak-mini-aneka-topping', 'category_id' => $catMakanan->id, 'brand_id' => $brandKibong->id,
                'unit_name' => 'box', 'cost_price' => 18000, 'selling_price' => 38000, 'wholesale_price' => 34000,
                'wholesale_min_qty' => 6, 'tax_rate' => 11, 'min_stock' => 12, 'has_variants' => false, 'image_path' => '/images/products/martabak_mini.jpg',
            ],
        ];

        $adminUser = User::where('email', 'superadmin@kibongpos.id')->first();

        foreach ($productsData as $item) {
            $product = Product::firstOrCreate(
                ['business_id' => $business->id, 'sku' => $item['sku']],
                array_merge($item, ['business_id' => $business->id, 'is_active' => true])
            );

            if ($product->has_variants && $product->variants()->count() === 0) {
                ProductVariant::create([
                    'product_id' => $product->id, 'name' => 'Regular (Ice)',
                    'sku' => $product->sku.'-REG', 'barcode' => $product->barcode.'1',
                    'cost_price' => $product->cost_price, 'selling_price' => $product->selling_price,
                ]);
                ProductVariant::create([
                    'product_id' => $product->id, 'name' => 'Large (Ice)',
                    'sku' => $product->sku.'-LRG', 'barcode' => $product->barcode.'2',
                    'cost_price' => $product->cost_price + 2000, 'selling_price' => $product->selling_price + 5000,
                ]);
            }

            if ($product->sku === 'SKU-002' && $product->units()->count() === 0) {
                ProductUnit::create([
                    'product_id' => $product->id, 'unit_name' => 'botol', 'conversion_qty' => 1,
                    'selling_price' => 4500, 'wholesale_price' => 3800, 'is_default' => true,
                ]);
                ProductUnit::create([
                    'product_id' => $product->id, 'unit_name' => 'dus (24 botol)', 'conversion_qty' => 24,
                    'barcode' => '8991001000028-DUS', 'selling_price' => 88000, 'wholesale_price' => 82000, 'is_default' => false,
                ]);
            }

            foreach ([$outletMain, $outletBdg] as $outlet) {
                $inv = Inventory::firstOrCreate(
                    [
                        'business_id' => $business->id,
                        'outlet_id' => $outlet->id,
                        'product_id' => $product->id,
                        'product_variant_id' => null,
                    ],
                    ['quantity' => 100, 'min_stock' => $product->min_stock]
                );

                if ($inv->wasRecentlyCreated) {
                    StockMovement::create([
                        'business_id' => $business->id,
                        'outlet_id' => $outlet->id,
                        'product_id' => $product->id,
                        'user_id' => $adminUser?->id,
                        'type' => 'in',
                        'qty_change' => 100,
                        'qty_before' => 0,
                        'qty_after' => 100,
                        'unit_cost' => $product->cost_price,
                        'notes' => 'Initial Demo Stock',
                    ]);
                }
            }
        }

        Supplier::firstOrCreate(
            ['business_id' => $business->id, 'code' => 'SUP-001'],
            [
                'name' => 'PT Sumber Makmur Jaya',
                'contact_person' => 'Budi Santoso',
                'phone' => '081234567890',
                'email' => 'order@sumbermakmur.co.id',
                'address' => 'Kawasan Industri Jababeka Blok C-12',
                'payment_terms_days' => 30,
                'is_active' => true,
            ]
        );

        Customer::firstOrCreate(
            ['business_id' => $business->id, 'customer_code' => 'CUST-0001'],
            [
                'name' => 'Pelanggan Umum',
                'phone' => '-',
                'membership_level' => 'regular',
                'points_balance' => 0,
                'discount_percent' => 0,
                'is_active' => true,
            ]
        );

        Customer::firstOrCreate(
            ['business_id' => $business->id, 'customer_code' => 'MBR-0001'],
            [
                'name' => 'Siti Rahmawati',
                'phone' => '081298765432',
                'email' => 'siti.rahma@example.com',
                'address' => 'Jl. Kemang Raya No. 88',
                'membership_level' => 'gold',
                'points_balance' => 250,
                'discount_percent' => 5.00,
                'is_active' => true,
            ]
        );

        Promotion::firstOrCreate(
            ['business_id' => $business->id, 'code' => 'WEEKEND10'],
            [
                'name' => 'Diskon Akhir Pekan 10%',
                'type' => 'percentage',
                'scope' => 'all',
                'discount_value' => 10,
                'min_purchase' => 50000,
                'max_discount' => 25000,
                'starts_at' => now()->subDays(7),
                'ends_at' => now()->addMonths(6),
                'is_active' => true,
            ]
        );

        Voucher::firstOrCreate(
            ['business_id' => $business->id, 'code' => 'HEMAT15K'],
            [
                'name' => 'Potongan Langsung Rp 15.000',
                'discount_type' => 'fixed',
                'discount_value' => 15000,
                'min_purchase' => 100000,
                'usage_limit' => 500,
                'starts_at' => now()->subDay(),
                'ends_at' => now()->addMonths(6),
                'is_active' => true,
            ]
        );
    }
}
