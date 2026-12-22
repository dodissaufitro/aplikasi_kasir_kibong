<?php

namespace Database\Seeders;

use App\Models\Customer;
use App\Models\Outlet;
use App\Models\Product;
use App\Models\User;
use App\Services\CheckoutService;
use App\Services\ShiftService;
use Illuminate\Database\Seeder;

class SampleSalesSeeder extends Seeder
{
    public function run(CheckoutService $checkout, ShiftService $shiftService): void
    {
        $user = User::where('email', 'kasir@kibongpos.id')->firstOrFail();
        $outlet = Outlet::findOrFail($user->default_outlet_id);
        $customer = Customer::where('business_id', $user->business_id)->latest()->first();

        if (! $shiftService->getActiveShift($outlet->id, $user->id)) {
            $shiftService->openShift($user->business_id, $outlet->id, $user->id, 250000, 'Shift Contoh');
        }

        $products = Product::where('business_id', $user->business_id)
            ->whereHas('inventories', fn ($q) => $q->where('outlet_id', $outlet->id)->where('quantity', '>=', 5))
            ->get();
        if ($products->count() < 5) {
            return;
        }

        $methods = ['cash', 'qris', 'debit_card', 'e_wallet', 'credit_card', 'bank_transfer', 'cash', 'qris', 'e_wallet', 'ipaymu'];

        for ($i = 0; $i < 10; $i++) {
            $p1 = $products[$i % $products->count()];
            $p2 = $products[($i + 1) % $products->count()];
            $method = $methods[$i];

            $checkout->checkout($user, $outlet, [
                'idempotency_key' => 'DEMO-TRX-'.uniqid().'-'.$i,
                'customer_id' => $customer?->id,
                'items' => [
                    ['product_id' => $p1->id, 'qty' => ($i % 2) + 1],
                    ['product_id' => $p2->id, 'qty' => 1],
                ],
                'payments' => [
                    [
                        'payment_method' => $method,
                        'amount' => 300000,
                        'tendered_amount' => 300000,
                    ],
                ],
            ]);
        }
    }
}
