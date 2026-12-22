<?php

namespace Database\Seeders;

use App\Models\Customer;
use App\Models\Outlet;
use App\Models\Payment;
use App\Models\Product;
use App\Models\Sale;
use App\Models\SaleItem;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Str;

class PendingOrderSeeder extends Seeder
{
    public function run(): void
    {
        $user = User::where('email', 'saufitrod@gmail.com')->first() ?? User::firstOrFail();
        $outlet = Outlet::findOrFail(1);
        $customer = Customer::firstOrCreate(
            ['business_id' => $outlet->business_id, 'email' => $user->email],
            [
                'customer_code' => 'MBR-'.strtoupper(Str::random(4)),
                'name' => $user->name,
                'phone' => $user->phone ?? '081234567890',
                'is_active' => true,
            ]
        );

        $product = Product::where('sku', 'SKU-001')->firstOrFail();
        $qty = 2;
        $sub = (float) $product->selling_price * $qty;
        $tax = round($sub * 0.11, 2);
        $grand = $sub + $tax;

        $sale = Sale::create([
            'business_id' => $outlet->business_id,
            'outlet_id' => $outlet->id,
            'user_id' => $user->id,
            'customer_id' => $customer->id,
            'invoice_number' => 'ORD-OUT-JKT-01-'.now()->format('YmdHis').'-'.strtoupper(Str::random(4)),
            'status' => 'pending',
            'payment_status' => 'unpaid',
            'subtotal' => $sub,
            'tax_total' => $tax,
            'grand_total' => $grand,
            'notes' => 'Self-Order Pelanggan',
        ]);

        SaleItem::create([
            'sale_id' => $sale->id,
            'product_id' => $product->id,
            'sku' => $product->sku,
            'product_name' => $product->name,
            'unit_name' => $product->unit_name,
            'qty' => $qty,
            'cost_price' => $product->cost_price,
            'unit_price' => $product->selling_price,
            'tax_rate' => 11,
            'tax_amount' => $tax,
            'subtotal' => $sub,
            'total' => $grand,
        ]);

        Payment::create([
            'business_id' => $outlet->business_id,
            'outlet_id' => $outlet->id,
            'sale_id' => $sale->id,
            'user_id' => $user->id,
            'payment_method' => 'cash',
            'amount' => $grand,
            'tendered_amount' => $grand,
            'status' => 'pending',
        ]);
    }
}
